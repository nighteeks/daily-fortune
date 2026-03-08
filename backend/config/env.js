const dotenv = require('dotenv');

dotenv.config();

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const parseBoolean = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
};

const nodeEnv = process.env.NODE_ENV || 'development';

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv,
  databaseUrl: process.env.DATABASE_URL || '',
  redisUrl: process.env.REDIS_URL || '',
  redisPrefix: process.env.REDIS_PREFIX || 'daily_fortune',
  cacheAiExplainTtlSeconds: parsePositiveInt(process.env.CACHE_AI_EXPLAIN_TTL_SECONDS, 86400),
  cacheSignDataTtlSeconds: parsePositiveInt(process.env.CACHE_SIGN_DATA_TTL_SECONDS, 21600),
  cacheSystemConfigTtlSeconds: parsePositiveInt(process.env.CACHE_SYSTEM_CONFIG_TTL_SECONDS, 21600),
  jwtSecret: process.env.JWT_SECRET || 'dev_secret',
  ossRegion: process.env.OSS_REGION || '',
  ossBucket: process.env.OSS_BUCKET || '',
  ossAccessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
  ossAccessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
  ossEndpoint: process.env.OSS_ENDPOINT || '',
  ossCustomDomain: process.env.OSS_CUSTOM_DOMAIN || '',
  ossStsToken: process.env.OSS_STS_TOKEN || '',
  ossObjectPrefix: process.env.OSS_OBJECT_PREFIX || 'share-cards',
  uploadSignCardPrefix: process.env.UPLOAD_SIGN_CARD_PREFIX || 'sign-cards',
  uploadShareCardPrefix: process.env.UPLOAD_SHARE_CARD_PREFIX || 'share-cards',
  uploadMaxFileSizeMb: parsePositiveInt(process.env.UPLOAD_MAX_FILE_SIZE_MB, 5),
  shareCardFontPath: process.env.SHARE_CARD_FONT_PATH || '',
  shareCardWidth: parsePositiveInt(process.env.SHARE_CARD_WIDTH, 1080),
  shareCardHeight: parsePositiveInt(process.env.SHARE_CARD_HEIGHT, 1920),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || '',
  enableMockRecharge: parseBoolean(process.env.ENABLE_MOCK_RECHARGE, nodeEnv !== 'production')
};
