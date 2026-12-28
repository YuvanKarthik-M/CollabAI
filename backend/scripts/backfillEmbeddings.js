/**
 * One-time script to generate and cache per-skill Gemini embeddings in SkillEmbedding.
 *
 * Usage:
 *   node scripts/backfillEmbeddings.js
 *   node scripts/backfillEmbeddings.js --force   # re-embed all unique skills
 */
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');
const Team = require('../models/Team');
const SkillEmbedding = require('../models/SkillEmbedding');
const { normalizeKeyList, ensureSkillEmbeddings } = require('../utils/embeddingMatcher');

dotenv.config();

const FORCE = process.argv.includes('--force');

const run = async () => {
  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set. Add it to backend/.env before running this script.');
    process.exit(1);
  }

  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/collabAI';
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');

  const users = await User.find({}).select('skills').lean();
  const teams = await Team.find({}).select('requiredSkills').lean();

  const allSkills = normalizeKeyList([
    ...users.flatMap((u) => u.skills || []),
    ...teams.flatMap((t) => t.requiredSkills || [])
  ]);

  console.log(`Found ${allSkills.length} unique skills across ${users.length} users and ${teams.length} teams.`);

  const beforeCount = FORCE ? 0 : await SkillEmbedding.countDocuments({ skill: { $in: allSkills } });
  const map = await ensureSkillEmbeddings(allSkills, { force: FORCE, delayMs: 120 });

  console.log(`Backfill complete. Cached ${map.size}/${allSkills.length} skills (newly embedded: ${map.size - beforeCount}).`);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Backfill failed:', err.message);
  process.exit(1);
});
