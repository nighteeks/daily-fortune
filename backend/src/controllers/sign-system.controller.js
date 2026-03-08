const signSystemService = require('../services/sign-system.service');
const cacheService = require('../cache/cache.service');
const { success } = require('./_helpers');

exports.listSystems = async (req, res, next) => {
  try {
    const cached = await cacheService.getSignSystemsFull();
    if (cached) {
      return success(res, cached);
    }

    const payload = await signSystemService.listSystemsDetailed();
    await cacheService.setSignSystemsFull(payload);

    success(res, payload);
  } catch (error) {
    next(error);
  }
};

exports.listSignsBySystem = async (req, res, next) => {
  try {
    const systemId = Number(req.params && req.params.system_id);
    const cached = Number.isInteger(systemId) && systemId > 0
      ? await cacheService.getSignsBySystem(systemId)
      : null;

    if (cached) {
      return success(res, cached);
    }

    const payload = await signSystemService.listSignsBySystem(systemId);
    await cacheService.setSignsBySystem(systemId, payload);

    success(res, payload);
  } catch (error) {
    next(error);
  }
};
