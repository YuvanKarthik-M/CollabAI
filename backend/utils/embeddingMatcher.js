const SkillEmbedding = require('../models/SkillEmbedding');

const DEFAULT_MODEL = 'gemini-embedding-001';
const DEFAULT_DIMENSIONS = 768;
const REQUEST_TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 600;

const normalizeSkillKey = (skill) =>
  typeof skill === 'string' ? skill.trim().toLowerCase() : '';

const normalizeList = (items = []) =>
  [...new Set(
    (Array.isArray(items) ? items : [])
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)
  )];

const normalizeKeyList = (items = []) =>
  [...new Set(
    (Array.isArray(items) ? items : [])
      .map(normalizeSkillKey)
      .filter(Boolean)
  )];

const buildUserProfileText = ({ skills = [] } = {}) => normalizeKeyList(skills).join(', ');
const buildTeamText = ({ requiredSkills = [] } = {}) => normalizeKeyList(requiredSkills).join(', ');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeVector = (vec) => {
  if (!Array.isArray(vec) || vec.length === 0) return [];
  let normSq = 0;
  for (let i = 0; i < vec.length; i++) normSq += vec[i] * vec[i];
  const norm = Math.sqrt(normSq);
  return norm === 0 ? vec : vec.map((v) => v / norm);
};

/**
 * Call Gemini Embedding REST API to generate a normalized vector.
 * Returns null gracefully if GEMINI_API_KEY is unset, input is empty, or the API fails.
 */
const generateEmbedding = async (text) => {
  const cleanText = typeof text === 'string' ? text.trim() : '';
  const apiKey = process.env.GEMINI_API_KEY;
  if (!cleanText || !apiKey) return null;

  const model = process.env.GEMINI_EMBEDDING_MODEL || DEFAULT_MODEL;
  const outputDimensionality = Number(process.env.GEMINI_EMBEDDING_DIMENSIONS) || DEFAULT_DIMENSIONS;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:embedContent`;

  const body = {
    model: `models/${model}`,
    content: { parts: [{ text: cleanText }] },
    outputDimensionality
  };

  if (model.startsWith('gemini-embedding-001')) {
    body.taskType = 'SEMANTIC_SIMILARITY';
  }

  const maxAttempts = 2;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      });

      if ((response.status === 429 || response.status === 503) && attempt < maxAttempts) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }

      if (!response.ok) {
        console.warn(`Gemini embedding request failed with status ${response.status}`);
        return null;
      }

      const data = await response.json();
      const values = data?.embedding?.values;
      if (!Array.isArray(values) || values.length === 0) {
        console.warn('Gemini embedding response did not contain embedding values');
        return null;
      }

      return normalizeVector(values);
    } catch (err) {
      if (attempt < maxAttempts) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }
      console.warn('Gemini embedding request error:', err.message);
      return null;
    }
  }

  return null;
};

/**
 * Compute cosine similarity between two numeric vectors.
 */
const cosineSimilarity = (vecA, vecB) => {
  if (!Array.isArray(vecA) || !Array.isArray(vecB)) return 0;
  if (vecA.length === 0 || vecA.length !== vecB.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
};

/**
 * Fast read-only lookup of cached per-skill embeddings from MongoDB.
 * Returns Map<lowercaseSkill, number[]>.
 */
const getSkillEmbeddingsMap = async (skills = []) => {
  const keys = normalizeKeyList(skills);
  const map = new Map();
  if (keys.length === 0) return map;

  const docs = await SkillEmbedding.find({ skill: { $in: keys } }).lean();
  for (const doc of docs) {
    if (Array.isArray(doc.embedding) && doc.embedding.length > 0) {
      map.set(doc.skill, doc.embedding);
    }
  }
  return map;
};

/**
 * Ensure every skill in the list has a cached embedding in MongoDB.
 * Only calls the Gemini API for skills not already cached (unless force=true).
 */
const ensureSkillEmbeddings = async (skills = [], { force = false, delayMs = 120 } = {}) => {
  const keys = normalizeKeyList(skills);
  if (keys.length === 0) return new Map();

  const map = force ? new Map() : await getSkillEmbeddingsMap(keys);
  const missing = keys.filter((k) => !map.has(k));

  for (const skill of missing) {
    const embedding = await generateEmbedding(skill);
    if (embedding) {
      await SkillEmbedding.findOneAndUpdate(
        { skill },
        { $set: { skill, embedding } },
        { upsert: true }
      );
      map.set(skill, embedding);
    }
    if (delayMs > 0) await sleep(delayMs);
  }

  return map;
};

/**
 * Compute per-skill best-match average score (skills-only).
 * For each required team skill, finds the best-matching student skill:
 *   - exact match -> 1.0
 *   - otherwise   -> calibrated cosine similarity between individual skill embeddings
 */
const calculatePerSkillMatchScore = ({
  userSkills = [],
  userInterests = [],
  teamSkills = [],
  teamInterests = [],
  skillEmbeddingsMap = new Map()
} = {}) => {
  const cleanUserSkills = normalizeKeyList(userSkills);
  const cleanTeamSkills = normalizeKeyList(teamSkills);
  const cleanUserInterests = normalizeKeyList(userInterests);
  const cleanTeamInterests = normalizeKeyList(teamInterests);

  const matchedSkills = cleanTeamSkills.filter((s) => cleanUserSkills.includes(s));
  const matchedInterests = cleanTeamInterests.filter((i) => cleanUserInterests.includes(i));

  if (cleanTeamSkills.length === 0 || cleanUserSkills.length === 0) {
    return {
      matchScore: 0,
      matchedSkills,
      matchedInterests,
      skillMatches: [],
      matchMethod: 'exact'
    };
  }

  const floor = process.env.SKILL_SIM_FLOOR !== undefined
    ? Number(process.env.SKILL_SIM_FLOOR)
    : 0.78;
  const ceiling = process.env.SKILL_SIM_CEILING !== undefined
    ? Number(process.env.SKILL_SIM_CEILING)
    : 0.94;

  let totalScore = 0;
  let usedEmbeddings = false;
  const skillMatches = [];

  for (const reqSkill of cleanTeamSkills) {
    if (cleanUserSkills.includes(reqSkill)) {
      totalScore += 1;
      skillMatches.push({
        requiredSkill: reqSkill,
        matchedSkill: reqSkill,
        rawSimilarity: 1,
        score: 100,
        exact: true
      });
      continue;
    }

    const reqVec = skillEmbeddingsMap.get(reqSkill);
    let bestScore = 0;
    let bestRaw = 0;
    let bestUserSkill = null;

    if (reqVec) {
      for (const userSkill of cleanUserSkills) {
        const userVec = skillEmbeddingsMap.get(userSkill);
        if (!userVec) continue;
        usedEmbeddings = true;
        const rawSim = cosineSimilarity(reqVec, userVec);
        const calibrated = Math.max(0, Math.min(1, (rawSim - floor) / (ceiling - floor)));
        if (calibrated > bestScore || (calibrated === bestScore && rawSim > bestRaw)) {
          bestScore = calibrated;
          bestRaw = rawSim;
          bestUserSkill = userSkill;
        }
      }
    }

    totalScore += bestScore;
    skillMatches.push({
      requiredSkill: reqSkill,
      matchedSkill: bestScore > 0 ? bestUserSkill : null,
      rawSimilarity: Number(bestRaw.toFixed(4)),
      score: Math.round(bestScore * 100),
      exact: false
    });
  }

  return {
    matchScore: Math.round((totalScore / cleanTeamSkills.length) * 100),
    matchedSkills,
    matchedInterests,
    skillMatches,
    matchMethod: usedEmbeddings ? 'per-skill' : 'exact'
  };
};

// Backwards-compatible alias
const calculateMatchScore = calculatePerSkillMatchScore;

module.exports = {
  normalizeSkillKey,
  normalizeList,
  normalizeKeyList,
  buildUserProfileText,
  buildTeamText,
  generateEmbedding,
  cosineSimilarity,
  getSkillEmbeddingsMap,
  ensureSkillEmbeddings,
  calculatePerSkillMatchScore,
  calculateMatchScore
};
