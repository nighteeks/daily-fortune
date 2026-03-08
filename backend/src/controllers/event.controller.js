const eventService = require('../services/event.service');
const { success } = require('./_helpers');

exports.track = async (req, res, next) => {
  try {
    const row = await eventService.track(req.body || {}, {
      actor_user_id: req.user && req.user.id
    });

    success(res, row);
  } catch (error) {
    next(error);
  }
};
