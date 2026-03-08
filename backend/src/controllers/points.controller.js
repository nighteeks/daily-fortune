const pointsService = require('../services/points.service');
const eventService = require('../services/event.service');
const { success, httpError } = require('./_helpers');

const parseUserId = (req) => {
  const userId = Number(req.user && req.user.id);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
};

const getPlatformFromRequest = (req) =>
  (req.body && req.body.platform) ||
  (req.query && req.query.platform) ||
  (req.headers && (req.headers['x-platform'] || req.headers['x-client-platform'])) ||
  null;

exports.getBalance = async (req, res, next) => {
  try {
    const userId = parseUserId(req);
    if (!userId) throw httpError(401, 'Unauthorized');

    const data = await pointsService.getBalance(userId);
    success(res, data);
  } catch (error) {
    next(error);
  }
};

exports.recharge = async (req, res, next) => {
  try {
    const userId = parseUserId(req);
    if (!userId) throw httpError(401, 'Unauthorized');

    const data = await pointsService.recharge(userId, req.body || {});

    await eventService.trackSafe(
      {
        event_name: 'recharge',
        platform: getPlatformFromRequest(req),
        event_data: {
          paid_amount: data.paid_amount,
          recharge_amount: data.recharge_amount,
          fortune_points: data.fortune_points
        }
      },
      { actor_user_id: userId }
    );

    success(res, data);
  } catch (error) {
    next(error);
  }
};

exports.deduct = async (req, res, next) => {
  try {
    const userId = parseUserId(req);
    if (!userId) throw httpError(401, 'Unauthorized');

    const data = await pointsService.deduct(userId, req.body || {});
    success(res, data);
  } catch (error) {
    next(error);
  }
};

exports.getLogs = async (req, res, next) => {
  try {
    const userId = parseUserId(req);
    if (!userId) throw httpError(401, 'Unauthorized');

    const data = await pointsService.getLogs(userId, {
      limit: req.query && req.query.limit,
      offset: req.query && req.query.offset
    });

    success(res, data);
  } catch (error) {
    next(error);
  }
};
