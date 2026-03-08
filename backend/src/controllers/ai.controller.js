const aiService = require('../services/ai.service');
const eventService = require('../services/event.service');
const { success } = require('./_helpers');

const getPlatformFromRequest = (req) =>
  (req.body && req.body.platform) ||
  (req.headers && (req.headers['x-platform'] || req.headers['x-client-platform'])) ||
  null;

exports.explain = async (req, res, next) => {
  try {
    const data = await aiService.explain(req.body || {});

    await eventService.trackSafe(
      {
        event_name: 'ai_explain',
        platform: getPlatformFromRequest(req),
        event_data: {
          sign_id: data.sign_id,
          type: data.type,
          cached: Boolean(data.cached),
          cache_layer: data.cache_layer || null
        }
      },
      { actor_user_id: req.user && req.user.id }
    );

    success(res, data);
  } catch (error) {
    next(error);
  }
};
