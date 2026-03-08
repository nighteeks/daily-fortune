const signSystemRepository = require('../repositories/sign-system.repository');
const signRepository = require('../repositories/sign.repository');
const userSignCollectionRepository = require('../repositories/user-sign-collection.repository');
const { mapSignPayload } = require('./sign.service');

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getCollection = async ({ user_id, system_id }) => {
  const userId = Number(user_id);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw createHttpError(401, 'Unauthorized');
  }

  const systemId = Number(system_id || 1);
  if (!Number.isInteger(systemId) || systemId <= 0) {
    throw createHttpError(400, 'Invalid system_id');
  }

  const system = await signSystemRepository.findById(systemId);
  if (!system) {
    throw createHttpError(404, '签系不存在');
  }

  const signs = await signRepository.listBySystemId(systemId);
  const collectionRows = await userSignCollectionRepository.listByUserAndSystem(userId, systemId);
  const obtainedAtBySignId = new Map(
    collectionRows.map((row) => [Number(row.sign_id), Number(row.obtained_at)])
  );

  const collected_signs = [];
  const uncollected_signs = [];

  for (const sign of signs) {
    const payload = mapSignPayload(sign);

    if (obtainedAtBySignId.has(sign.id)) {
      collected_signs.push({
        ...payload,
        obtained_at: obtainedAtBySignId.get(sign.id)
      });
    } else {
      uncollected_signs.push(payload);
    }
  }

  const totalSigns = signs.length;
  const collectedCount = collected_signs.length;
  const uncollectedCount = uncollected_signs.length;
  const progressPercent = totalSigns ? Number(((collectedCount / totalSigns) * 100).toFixed(2)) : 0;

  const items = signs.map((sign) => ({
    ...mapSignPayload(sign),
    obtained: obtainedAtBySignId.has(sign.id)
  }));

  return {
    system_id: systemId,
    collected_signs,
    uncollected_signs,
    collection_progress: {
      total_signs: totalSigns,
      collected_count: collectedCount,
      uncollected_count: uncollectedCount,
      progress_percent: progressPercent
    },
    total_count: totalSigns,
    obtained_count: collectedCount,
    progress: progressPercent,
    items
  };
};

module.exports = {
  getCollection
};
