const MID_AUSPICIOUS_LEVEL_NAME = 'ÖÐ¼ª';
const RECENT_DRAW_LIMIT = 7;

const randomPick = (items) => {
  if (!Array.isArray(items) || !items.length) return null;
  const index = Math.floor(Math.random() * items.length);
  return items[index] || null;
};

const weightedPick = (items, key = 'weight') => {
  if (!Array.isArray(items) || !items.length) return null;

  const total = items.reduce((sum, item) => sum + Number(item[key] || 0), 0);
  if (total <= 0) {
    return randomPick(items);
  }

  let pointer = Math.random() * total;
  for (const item of items) {
    pointer -= Number(item[key] || 0);
    if (pointer <= 0) return item;
  }

  return items[items.length - 1] || null;
};

const normalizeNumberSet = (items) => {
  const normalized = Array.isArray(items) ? items : [];
  return new Set(normalized.map((item) => Number(item)));
};

const defaultAdapters = Object.freeze({
  getLevelsBySystem: async () => [],
  getLevelByName: async () => null,
  getSignsBySystemAndLevel: async () => [],
  getSignsBySystem: async () => [],
  getRecentDrawSignIds: async () => [],
  getCollectedSignIds: async () => [],
  isFirstLogin: async () => false
});

const drawSign = async (user_id, system_id, adapters = {}) => {
  const userId = Number(user_id);
  const systemId = Number(system_id);

  if (!Number.isInteger(userId) || userId <= 0) {
    const error = new Error('user_id is invalid');
    error.status = 400;
    throw error;
  }

  if (!Number.isInteger(systemId) || systemId <= 0) {
    const error = new Error('system_id is invalid');
    error.status = 400;
    throw error;
  }

  const io = { ...defaultAdapters, ...adapters };
  const levels = await io.getLevelsBySystem(systemId);
  if (!levels.length) return null;

  const firstLogin = await io.isFirstLogin(userId, systemId);
  let selectedLevel = null;

  if (firstLogin) {
    selectedLevel = await io.getLevelByName(systemId, MID_AUSPICIOUS_LEVEL_NAME);
  }

  if (!selectedLevel) {
    selectedLevel = weightedPick(levels, 'weight');
  }

  let candidates = selectedLevel
    ? await io.getSignsBySystemAndLevel(systemId, selectedLevel.id)
    : [];

  if (!candidates.length) {
    candidates = await io.getSignsBySystem(systemId);
  }
  if (!candidates.length) return null;

  const recentIds = normalizeNumberSet(await io.getRecentDrawSignIds(userId, systemId, RECENT_DRAW_LIMIT));
  const withoutRecent = candidates.filter((item) => !recentIds.has(Number(item.id)));
  const basePool = withoutRecent.length ? withoutRecent : candidates;

  const collectedIds = normalizeNumberSet(await io.getCollectedSignIds(userId, systemId));
  const uncollected = basePool.filter((item) => !collectedIds.has(Number(item.id)));
  const finalPool = uncollected.length ? uncollected : basePool;

  return randomPick(finalPool);
};

module.exports = {
  MID_AUSPICIOUS_LEVEL_NAME,
  RECENT_DRAW_LIMIT,
  drawSign
};