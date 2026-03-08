const collectionService = require('../services/collection.service');
const eventService = require('../services/event.service');
const { success, httpError } = require('./_helpers');

const getPlatformFromRequest = (req) =>
  (req.query && req.query.platform) ||
  (req.headers && (req.headers['x-platform'] || req.headers['x-client-platform'])) ||
  null;

exports.getCollection = async (req, res, next) => {
  try {
    const userId = Number(req.user && req.user.id);
    if (!Number.isInteger(userId) || userId <= 0) throw httpError(401, 'Unauthorized');

    const data = await collectionService.getCollection({
      user_id: userId,
      system_id: req.query && req.query.system_id
    });

    await eventService.trackSafe(
      {
        event_name: 'view_collection',
        platform: getPlatformFromRequest(req),
        event_data: {
          system_id: data.system_id
        }
      },
      { actor_user_id: userId }
    );

    success(res, data);
  } catch (error) {
    next(error);
  }
};
