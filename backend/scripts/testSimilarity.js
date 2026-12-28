const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');
const Team = require('../models/Team');
const { getSkillEmbeddingsMap, calculatePerSkillMatchScore } = require('../utils/embeddingMatcher');

dotenv.config();

const run = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/collabAI';
  await mongoose.connect(mongoUri);

  const users = await User.find({ role: 'student' }).select('name skills').lean();
  const teams = await Team.find({}).select('name requiredSkills').lean();

  const allSkills = [
    ...users.flatMap((u) => u.skills || []),
    ...teams.flatMap((t) => t.requiredSkills || [])
  ];
  const skillEmbeddingsMap = await getSkillEmbeddingsMap(allSkills);
  console.log(`Loaded ${skillEmbeddingsMap.size} cached skill embeddings.`);

  for (const u of users) {
    if (!u.skills?.length) continue;
    console.log(`\n=== User: ${u.name} [${u.skills.join(', ')}] ===`);
    for (const t of teams) {
      if (!t.requiredSkills?.length) continue;
      const { matchScore, skillMatches } = calculatePerSkillMatchScore({
        userSkills: u.skills,
        teamSkills: t.requiredSkills,
        skillEmbeddingsMap
      });
      const details = skillMatches
        .map((m) =>
          m.exact
            ? `${m.requiredSkill}=100%(exact)`
            : m.matchedSkill
            ? `${m.requiredSkill}<-${m.matchedSkill}(${m.rawSimilarity}->${m.score}%)`
            : `${m.requiredSkill}=0%(raw:${m.rawSimilarity})`
        )
        .join(', ');
      console.log(`  vs "${t.name}" [${t.requiredSkills.join(', ')}] -> score=${matchScore}% | ${details}`);
    }
  }

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
