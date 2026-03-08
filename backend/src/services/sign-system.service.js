const signSystemRepository = require('../repositories/sign-system.repository');
const signRepository = require('../repositories/sign.repository');
const { mapSignPayload } = require('./sign.service');

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const listSystemsDetailed = async () => {
  const items = await signSystemRepository.list();
  return {
    total: items.length,
    items
  };
};

const listSignsBySystem = async (systemId) => {
  const parsed = Number(systemId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw createHttpError(400, 'system_id 非法');
  }

  const system = await signSystemRepository.findById(parsed);
  if (!system) {
    throw createHttpError(404, '签系不存在');
  }

  const signs = await signRepository.listBySystemId(parsed);

  return {
    system_id: parsed,
    total: signs.length,
    items: signs.map(mapSignPayload)
  };
};

module.exports = {
  listSystemsDetailed,
  listSignsBySystem
};
