const signRepository = require('../repositories/sign.repository');
const aiCacheRepository = require('../repositories/ai-explanation-cache.repository');
const cacheService = require('../cache/cache.service');

const TYPE_ALIASES = Object.freeze({
  '综合': 'general',
  '事业': 'career',
  '感情': 'love',
  '学业': 'study',
  general: 'general',
  overall: 'general',
  career: 'career',
  love: 'love',
  study: 'study'
});

const TYPE_FOCUS_TEXT = Object.freeze({
  general: '综合',
  career: '事业',
  love: '感情',
  study: '学业'
});

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const normalizeAiType = (value) => {
  const raw = String(value || '综合').trim().toLowerCase();
  return TYPE_ALIASES[raw] || null;
};

const buildAiExplanation = ({ sign, type }) => {
  const focus = TYPE_FOCUS_TEXT[type] || '综合';

  return `《${sign.title}》的签意提示你近期以「稳」为先。${sign.summary}在${focus}方向，建议先梳理目标和边界，拆成可执行的小步骤。遇到反复时保持节奏，不做绝对化判断，你会在累积中看到转机。`;
};

const explain = async (payload = {}) => {
  const signId = Number(payload.sign_id);
  if (!Number.isInteger(signId) || signId <= 0) {
    throw createHttpError(400, 'sign_id 非法');
  }

  const type = normalizeAiType(payload.type);
  if (!type) {
    throw createHttpError(400, 'type 仅支持 综合/事业/感情/学业');
  }

  const sign = await signRepository.findById(signId);
  if (!sign) {
    throw createHttpError(404, 'sign 不存在');
  }

  const redisCached = await cacheService.getAiExplanation({
    sign_id: signId,
    type
  });

  if (redisCached) {
    return {
      ...redisCached,
      cached: true,
      cache_layer: 'redis'
    };
  }

  const dbCached = await aiCacheRepository.findBySignAndType(signId, type);
  if (dbCached) {
    await cacheService.setAiExplanation({
      sign_id: signId,
      type,
      payload: dbCached
    });

    return {
      ...dbCached,
      cached: true,
      cache_layer: 'database'
    };
  }

  const row = await aiCacheRepository.upsert({
    sign_id: signId,
    type,
    content: buildAiExplanation({ sign, type }),
    model: 'rule-based-v1'
  });

  await cacheService.setAiExplanation({
    sign_id: signId,
    type,
    payload: row
  });

  return {
    ...row,
    cached: false,
    cache_layer: 'generated'
  };
};

module.exports = {
  normalizeAiType,
  explain
};
