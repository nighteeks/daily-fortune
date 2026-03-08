const signRepository = require('../repositories/sign.repository');
const signSystemRepository = require('../repositories/sign-system.repository');

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const mapSignPayload = (sign) => {
  if (!sign) return null;

  return {
    id: sign.id,
    sign_id: sign.id,
    system_id: sign.system_id,
    sign_number: sign.sign_number,
    title: sign.title,
    poem: sign.poem,
    summary: sign.summary,
    level: sign.level_name || null,
    image_url: sign.image_url
  };
};

const mapSystemSummary = (system) => ({
  id: system.id,
  name: system.name,
  total_signs: system.total_signs
});

const listSystemSummaries = async () => {
  const systems = await signSystemRepository.list();
  return systems.map(mapSystemSummary);
};

const getSignById = async (signId) => {
  const parsed = Number(signId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw createHttpError(400, 'id 非法');
  }

  const sign = await signRepository.findById(parsed);
  if (!sign) {
    throw createHttpError(404, '未找到对应签文');
  }

  return mapSignPayload(sign);
};

const getSignRecordById = async (signId) => {
  const parsed = Number(signId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw createHttpError(400, 'id 非法');
  }

  const sign = await signRepository.findById(parsed);
  if (!sign) {
    throw createHttpError(404, '未找到对应签文');
  }

  return sign;
};

const getDefaultSignRecord = async () => {
  const systems = await signSystemRepository.list();
  if (!systems.length) {
    throw createHttpError(404, '签系不存在，请先初始化签数据');
  }

  const primarySystemId = systems[0].id;
  const sign = await signRepository.findFirstBySystemId(primarySystemId);
  if (!sign) {
    throw createHttpError(404, '签文不存在，请先初始化签数据');
  }

  return sign;
};

module.exports = {
  mapSignPayload,
  listSystemSummaries,
  getSignById,
  getSignRecordById,
  getDefaultSignRecord
};
