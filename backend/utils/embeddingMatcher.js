const DEFAULT_MODEL = 'gemini-embedding-001';
const DEFAULT_DIMENSIONS = 768;
const REQUEST_TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 600;

const normalizeList = (items = []) =>
  (Array.isArray(items) ? items : [])
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);

/**
 * Build canonical text describing a student's skills and interests.
 */
const buildUserProfileText = ({ skills = [], interests = [] } = {}) => {
  const cleanSkills = normalizeList(skills);
  const cleanInterests = normalizeList(interests);
  const parts = [];
  if (cleanSkills.length > 0) parts.push(`Skills: ${cleanSkills.join(', ')}`);
  if (cleanInterests.length > 0) parts.push(`Interests: ${cleanInterests.join(', ')}`);
  return parts.join('\n');
};

/**
 * Build canonical text describing a team's needs and project focus.
 */
const buildTeamText = ({ requiredSkills = [], requiredInterests = [], description = '' } = {}) => {
  const cleanSkills = normalizeList(requiredSkills);
  const cleanInterests = normalizeList(requiredInterests);
  const cleanDesc = typeof description === 'string' ? description.trim() : '';
  const parts = [];
  if (cleanSkills.length > 0) parts.push(`Required skills: ${cleanSkills.join(', ')}`);
  if (cleanInterests.length > 0) parts.push(`Required interests: ${cleanInterests.join(', ')}`);
  if (cleanDesc) parts.push(`Project description: ${cleanDesc}`);
  return parts.join('\n');
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeVector = (vec) => {
  if (!Array.isArray(vec) || vec.length === 0) return [];
  let normSq = 0;
  for (let i = 0; i < vec.length; i++) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq);
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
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
    content: {
      parts: [{ text: cleanText }]
    },
    outputDimensionality
  };

  // gemini-embedding-001 supports taskType; newer models like gemini-embedding-2 omit it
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
  if (denom === 0) return 0;
  return dot / denom;
};

/**
 * Compute hybrid match score (semantic embedding + exact skill + exact interest overlap).
 * Falls back cleanly to exact skill matching when either embedding is missing.
 */
const calculateMatchScore = ({
  userSkills = [],
  userInterests = [],
  userEmbedding = [],
  teamSkills = [],
  teamInterests = [],
  teamEmbedding = []
} = {}) => {
  const cleanUserSkills = normalizeList(userSkills).map((s) => s.toLowerCase());
  const cleanUserInterests = normalizeList(userInterests).map((i) => i.toLowerCase());
  const cleanTeamSkills = normalizeList(teamSkills).map((s) => s.toLowerCase());
  const cleanTeamInterests = normalizeList(teamInterests).map((i) => i.toLowerCase());

  const matchedSkills = cleanTeamSkills.filter((s) => cleanUserSkills.includes(s));
  const matchedInterests = cleanTeamInterests.filter((i) => cleanUserInterests.includes(i));

  const skillScore = cleanTeamSkills.length > 0 ? matchedSkills.length / cleanTeamSkills.length : 0;
  const interestScore = cleanTeamInterests.length > 0 ? matchedInterests.length / cleanTeamInterests.length : 0;

  const hasValidEmbeddings =
    Array.isArray(userEmbedding) &&
    Array.isArray(teamEmbedding) &&
    userEmbedding.length > 0 &&
    userEmbedding.length === teamEmbedding.length;

  if (hasValidEmbeddings) {
    const rawSimilarity = cosineSimilarity(userEmbedding, teamEmbedding);
    const semanticScore = Math.max(0, Math.min(1, rawSimilarity));
    const weighted = 0.6 * semanticScore + 0.25 * skillScore + 0.15 * interestScore;
    return {
      matchScore: Math.round(weighted * 100),
      matchedSkills,
      matchedInterests,
      matchMethod: 'hybrid'
    };
  }

  return {
    matchScore: Math.round(skillScore * 100),
    matchedSkills,
    matchedInterests,
    matchMethod: 'exact'
  };
};

module.exports = {
  buildUserProfileText,
  buildTeamText,
  generateEmbedding,
  cosineSimilarity,
  calculateMatchScore
};
