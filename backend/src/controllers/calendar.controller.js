const calendarService = require('../services/calendar.service');
const eventService = require('../services/event.service');
const { success, httpError } = require('./_helpers');

const getPlatformFromRequest = (req) =>
  (req.query && req.query.platform) ||
  (req.headers && (req.headers['x-platform'] || req.headers['x-client-platform'])) ||
  null;

exports.getCalendar = async (req, res, next) => {
  try {
    const userId = Number(req.user && req.user.id);
    if (!Number.isInteger(userId) || userId <= 0) throw httpError(401, 'Unauthorized');

    const items = await calendarService.getCalendar(userId, {
      month: req.query && req.query.month
    });

    await eventService.trackSafe(
      {
        event_name: 'view_calendar',
        platform: getPlatformFromRequest(req),
        event_data: {
          month: (req.query && req.query.month) || null
        }
      },
      { actor_user_id: userId }
    );

    success(res, items);
  } catch (error) {
    next(error);
  }
};
