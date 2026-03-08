const shareService = require('../services/share.service');
const eventService = require('../services/event.service');
const signService = require('../services/sign.service');
const drawService = require('../services/draw.service');
const pointsService = require('../services/points.service');
const { success, httpError } = require('./_helpers');

const SHARE_CHANNELS = new Set(['wechat', 'xiaohongshu']);
const SHARE_STATUSES = new Set(['start', 'success', 'fail', 'cancel', 'manual']);

const parseSignId = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const signId = Number(value);
  if (!Number.isInteger(signId) || signId <= 0) {
    throw httpError(400, 'Invalid sign_id');
  }

  return signId;
};

const resolveSign = async ({ signId, userId }) => {
  if (signId) {
    return signService.getSignRecordById(signId);
  }

  if (Number.isInteger(userId) && userId > 0) {
    const todayDraw = await drawService.getTodayActiveDraw(userId);
    const drawSignId = todayDraw && todayDraw.sign ? Number(todayDraw.sign.sign_id || todayDraw.sign.id) : 0;

    if (Number.isInteger(drawSignId) && drawSignId > 0) {
      return signService.getSignRecordById(drawSignId);
    }

    const latestDraw = await drawService.getLatestActiveDraw(userId);
    const latestSignId = latestDraw && latestDraw.sign ? Number(latestDraw.sign.sign_id || latestDraw.sign.id) : 0;

    if (Number.isInteger(latestSignId) && latestSignId > 0) {
      return signService.getSignRecordById(latestSignId);
    }
  }

  return signService.getDefaultSignRecord();
};

const getPlatformFromRequest = (req) =>
  (req.body && req.body.platform) ||
  (req.headers && (req.headers['x-platform'] || req.headers['x-client-platform'])) ||
  null;

exports.getShareCard = async (req, res, next) => {
  try {
    const signId = parseSignId(req.query && req.query.sign_id);
    const userId = Number(req.user && req.user.id);
    const sign = await resolveSign({ signId, userId });

    if (!sign) {
      throw httpError(404, 'Sign not found');
    }

    const { cardUrl, objectKey } = await shareService.generateAndUploadShareCard(sign);

    success(res, {
      sign_id: sign.id,
      title: sign.title,
      poem: sign.poem,
      summary: sign.summary,
      image_url: cardUrl,
      card_url: cardUrl,
      sign_image_url: sign.image_url,
      object_key: objectKey,
      share_text: `今日灵签：${sign.title}。${sign.summary}`,
      share_path: `/pages/sign-detail/index?sign_id=${sign.id}`
    });
  } catch (error) {
    next(error);
  }
};

exports.reportShareSign = async (req, res, next) => {
  try {
    const signId = parseSignId(req.body && req.body.sign_id);
    const rawChannel = String((req.body && req.body.channel) || '').trim().toLowerCase();
    const rawStatus = String((req.body && req.body.status) || 'success').trim().toLowerCase();

    if (!rawChannel || !SHARE_CHANNELS.has(rawChannel)) {
      throw httpError(400, 'channel must be wechat or xiaohongshu');
    }
    if (!SHARE_STATUSES.has(rawStatus)) {
      throw httpError(400, 'status must be start/success/fail/cancel/manual');
    }

    const eventData = req.body && typeof req.body.event_data === 'object' && req.body.event_data
      ? req.body.event_data
      : {};

    const event = await eventService.track(
      {
        user_id: req.body && req.body.user_id,
        event_name: 'share_sign',
        platform: getPlatformFromRequest(req),
        event_data: {
          sign_id: signId,
          channel: rawChannel,
          status: rawStatus,
          ...eventData
        }
      },
      {
        actor_user_id: req.user && req.user.id
      }
    );

    let reward = null;
    const actorUserId = Number(req.user && req.user.id);

    if (rawStatus === 'success' && Number.isInteger(actorUserId) && actorUserId > 0) {
      try {
        reward = await pointsService.rewardShare(actorUserId, {
          channel: rawChannel,
          sign_id: signId
        });
      } catch (error) {
        reward = null;
      }
    }

    success(res, {
      event,
      reward
    });
  } catch (error) {
    next(error);
  }
};
