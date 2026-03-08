const signService = require('../services/sign.service');
const cacheService = require('../cache/cache.service');
const { success } = require('./_helpers');

exports.listSystems = async (req, res, next) => {
  try {
    const cached = await cacheService.getSignSystemsSummary();
    if (cached) {
      return success(res, cached);
    }

    const systems = await signService.listSystemSummaries();
    await cacheService.setSignSystemsSummary(systems);

    success(res, systems);
  } catch (error) {
    next(error);
  }
};

exports.getSignById = async (req, res, next) => {
  try {
    const signId = Number(req.params && req.params.id);
    const cached = Number.isInteger(signId) && signId > 0
      ? await cacheService.getSignById(signId)
      : null;

    if (cached) {
      return success(res, cached);
    }

    const sign = await signService.getSignById(signId);
    await cacheService.setSignById(signId, sign);

    success(res, sign);
  } catch (error) {
    next(error);
  }
};
