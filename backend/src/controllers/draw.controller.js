const drawService = require('../services/draw.service');
const eventService = require('../services/event.service');
const { success, httpError } = require('./_helpers');

const getUserId = (req) => {
  const userId = Number(req.user && req.user.id);
  return Number.isInteger(userId) && userId > 0 ? userId : null;
};

const getPlatformFromRequest = (req) =>
  (req.body && req.body.platform) ||
  (req.headers && (req.headers['x-platform'] || req.headers['x-client-platform'])) ||
  null;

exports.draw = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) throw httpError(401, 'Unauthorized');

    const type = String((req.body && req.body.type) || drawService.DRAW_TYPES.DAILY).toLowerCase();
    if (type !== drawService.DRAW_TYPES.DAILY) {
      throw httpError(400, 'POST /draw only supports type=daily');
    }

    const result = await drawService.drawDaily({
      user_id: userId,
      system_id: req.body && req.body.system_id
    });

    await eventService.trackSafe(
      {
        event_name: 'draw_sign',
        platform: getPlatformFromRequest(req),
        event_data: {
          system_id: result.draw_row ? result.draw_row.system_id : Number(req.body && req.body.system_id) || 1,
          draw_type: drawService.DRAW_TYPES.DAILY,
          draw_date: result.draw_row ? result.draw_row.draw_date : drawService.getDateKey(),
          sign_id: result.draw_row ? result.draw_row.sign_id : null,
          is_new: Boolean(result.is_new)
        }
      },
      { actor_user_id: userId }
    );

    return success(res, {
      sign: result.draw ? result.draw.sign : null,
      fortune_points: result.fortune_points,
      is_new: Boolean(result.is_new)
    });
  } catch (error) {
    next(error);
  }
};

exports.drawPaid = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) throw httpError(401, 'Unauthorized');

    const result = await drawService.drawPaid({
      user_id: userId,
      system_id: req.body && req.body.system_id
    });

    await eventService.trackSafe(
      {
        event_name: 'draw_replace',
        platform: getPlatformFromRequest(req),
        event_data: {
          system_id: result.draw_row ? result.draw_row.system_id : Number(req.body && req.body.system_id) || 1,
          draw_type: drawService.DRAW_TYPES.PAID,
          draw_date: result.draw_row ? result.draw_row.draw_date : drawService.getDateKey(),
          sign_id: result.draw_row ? result.draw_row.sign_id : null
        }
      },
      { actor_user_id: userId }
    );

    success(res, {
      sign: result.draw ? result.draw.sign : null,
      fortune_points: result.fortune_points,
      is_new: Boolean(result.is_new)
    });
  } catch (error) {
    next(error);
  }
};

exports.drawResign = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) throw httpError(401, 'Unauthorized');

    const result = await drawService.drawResign({
      user_id: userId,
      system_id: req.body && req.body.system_id,
      date: req.body && req.body.date,
      draw_date: req.body && req.body.draw_date
    });

    await eventService.trackSafe(
      {
        event_name: 'draw_resign',
        platform: getPlatformFromRequest(req),
        event_data: {
          system_id: result.draw_row ? result.draw_row.system_id : Number(req.body && req.body.system_id) || 1,
          draw_type: drawService.DRAW_TYPES.RESIGN,
          draw_date: result.draw_row ? result.draw_row.draw_date : null,
          sign_id: result.draw_row ? result.draw_row.sign_id : null
        }
      },
      { actor_user_id: userId }
    );

    success(res, {
      sign: result.draw ? result.draw.sign : null,
      fortune_points: result.fortune_points,
      is_new: Boolean(result.is_new)
    });
  } catch (error) {
    next(error);
  }
};
