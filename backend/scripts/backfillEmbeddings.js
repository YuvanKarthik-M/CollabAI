/**
 * One-time script to generate and store Gemini embeddings for existing
 * users and teams that do not yet have cached vectors.
 *
 * Usage:
 *   node scripts/backfillEmbeddings.js
 *   node scripts/backfillEmbeddings.js --force   # re-embed all records
 */
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');
const Team = require('../models/Team');
const {
  buildUserProfileText,
  buildTeamText,
  generateEmbedding
} = require('../utils/embeddingMatcher');

dotenv.config();

const FORCE = process.argv.includes('--force');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const run = async () => {
  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set. Add it to backend/.env before running this script.');
    process.exit(1);
  }

  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/collabAI';
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');

  const userQuery = FORCE ? {} : { $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }] };
  const users = await User.find(userQuery).select('name skills interests embedding');
  let usersUpdated = 0;

  for (const user of users) {
    const text = buildUserProfileText({ skills: user.skills, interests: user.interests });
    if (!text) continue;
    const embedding = await generateEmbedding(text);
    if (embedding) {
      await User.updateOne({ _id: user._id }, { $set: { embedding } });
      usersUpdated++;
    }
    await sleep(150);
  }

  const teamQuery = FORCE ? {} : { $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }] };
  const teams = await Team.find(teamQuery).select('name description requiredSkills requiredInterests embedding');
  let teamsUpdated = 0;

  for (const team of teams) {
    const text = buildTeamText({
      requiredSkills: team.requiredSkills,
      requiredInterests: team.requiredInterests,
      description: team.description
    });
    if (!text) continue;
    const embedding = await generateEmbedding(text);
    if (embedding) {
      await Team.updateOne({ _id: team._id }, { $set: { embedding } });
      teamsUpdated++;
    }
    await sleep(150);
  }

  console.log(`Backfill complete. Updated ${usersUpdated}/${users.length} users and ${teamsUpdated}/${teams.length} teams.`);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Backfill failed:', err.message);
  process.exit(1);
});
