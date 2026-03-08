const { env } = require('../../config');
const redisClient = require('./redis.client');
const logger = require('../utils/logger');

const DEFAULT_PREFIX = 'daily_fortune';

const keyPrefix = String(env.redisPrefix || DEFAULT_PREFIX).trim() || DEFAULT_PREFIX;

const CACHE_TTL = Object.freeze({
  AI_EXPLAIN: Number(env.cacheAiExplainTtlSeconds) || 86400,
  SIGN_DATA: Number(env.cacheSignDataTtlSeconds) || 21600,
  SYSTEM_CONFIG: Number(env.cacheSystemConfigTtlSeconds) || 21600
});

const CACHE_KEYS = Object.freeze({
  aiExplain: (signId, type) => `${keyPrefix}:ai_explain:${signId}:${type}`,
  signById: (signId) => `${keyPrefix}:sign_data:sign:${signId}`,
  signSystemsSummary: () => `${keyPrefix}:system_config:sign_systems_summary`,
  signSystemsFull: () => `${keyPrefix}:system_config:sign_systems_full`,
  signsBySystem: (systemId) => `${keyPrefix}:sign_data:system:${systemId}:signs`
});

const safeParseJson = (text) => {
  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
};

const getJson = async (key) => {
  const client = await redisClient.getClient();
  if (!client) return null;

  try {
    const payload = await client.get(key);
    if (!payload) return null;

    return safeParseJson(payload);
  } catch (error) {
    logger.error('Redis get failed:', key, error && error.message ? error.message : error);
    return null;
  }
};

const setJson = async (key, value, ttlSeconds) => {
  const client = await redisClient.getClient();
  if (!client) return false;

  const seconds = Number(ttlSeconds) > 0 ? Number(ttlSeconds) : 0;

  try {
    const serialized = JSON.stringify(value);

    if (seconds > 0) {
      await client.set(key, serialized, {
        EX: seconds
      });
    } else {
      await client.set(key, serialized);
    }

    return true;
  } catch (error) {
    logger.error('Redis set failed:', key, error && error.message ? error.message : error);
    return false;
  }
};

const init = async () => {
  if (!redisClient.isEnabled()) {
    logger.info('Redis disabled: REDIS_URL not set');
    return;
  }

  await redisClient.ensureConnected();
};

const getAiExplanation = async ({ sign_id, type }) =>
  getJson(CACHE_KEYS.aiExplain(Number(sign_id), String(type)));

const setAiExplanation = async ({ sign_id, type, payload }) =>
  setJson(CACHE_KEYS.aiExplain(Number(sign_id), String(type)), payload, CACHE_TTL.AI_EXPLAIN);

const getSignById = async (signId) => getJson(CACHE_KEYS.signById(Number(signId)));

const setSignById = async (signId, payload) =>
  setJson(CACHE_KEYS.signById(Number(signId)), payload, CACHE_TTL.SIGN_DATA);

const getSignSystemsSummary = async () => getJson(CACHE_KEYS.signSystemsSummary());

const setSignSystemsSummary = async (payload) =>
  setJson(CACHE_KEYS.signSystemsSummary(), payload, CACHE_TTL.SYSTEM_CONFIG);

const getSignSystemsFull = async () => getJson(CACHE_KEYS.signSystemsFull());

const setSignSystemsFull = async (payload) =>
  setJson(CACHE_KEYS.signSystemsFull(), payload, CACHE_TTL.SYSTEM_CONFIG);

const getSignsBySystem = async (systemId) => getJson(CACHE_KEYS.signsBySystem(Number(systemId)));

const setSignsBySystem = async (systemId, payload) =>
  setJson(CACHE_KEYS.signsBySystem(Number(systemId)), payload, CACHE_TTL.SIGN_DATA);

module.exports = {
  init,
  getAiExplanation,
  setAiExplanation,
  getSignById,
  setSignById,
  getSignSystemsSummary,
  setSignSystemsSummary,
  getSignSystemsFull,
  setSignSystemsFull,
  getSignsBySystem,
  setSignsBySystem
};
