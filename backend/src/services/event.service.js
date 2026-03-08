const eventLogRepository = require('../repositories/event-log.repository');

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const toNullablePositiveInt = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
};

const normalizeEventName = (value) => {
  const eventName = String(value || '').trim();

  if (!eventName) {
    throw createHttpError(400, 'event_name is required');
  }

  if (eventName.length > 64) {
    throw createHttpError(400, 'event_name must be <= 64 characters');
  }

  return eventName;
};

const normalizePlatform = (value) => {
  if (value === undefined || value === null || value === '') return null;

  const platform = String(value).trim();
  if (!platform) return null;

  if (platform.length > 32) {
    throw createHttpError(400, 'platform must be <= 32 characters');
  }

  return platform;
};

const normalizeEventData = (value) => {
  if (value === undefined || value === null || value === '') {
    return {};
  }

  let parsed = value;

  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch (error) {
      throw createHttpError(400, 'event_data must be a valid JSON object');
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw createHttpError(400, 'event_data must be an object');
  }

  return parsed;
};

const resolveUserId = ({ user_id, actor_user_id }) => {
  const actorUserId = toNullablePositiveInt(actor_user_id);
  if (actorUserId) return actorUserId;

  const payloadUserId = toNullablePositiveInt(user_id);
  if (user_id !== undefined && user_id !== null && user_id !== '' && !payloadUserId) {
    throw createHttpError(400, 'user_id must be a positive integer');
  }

  return payloadUserId;
};

const track = async (payload = {}, context = {}) => {
  const event_name = normalizeEventName(payload.event_name);
  const event_data = normalizeEventData(payload.event_data);
  const platform = normalizePlatform(payload.platform);
  const user_id = resolveUserId({
    user_id: payload.user_id,
    actor_user_id: context.actor_user_id
  });

  try {
    return await eventLogRepository.create({
      user_id,
      event_name,
      event_data,
      platform
    });
  } catch (error) {
    if (error && error.code === '23503') {
      throw createHttpError(400, 'user_id does not exist');
    }

    throw error;
  }
};

const trackSafe = async (payload = {}, context = {}) => {
  try {
    return await track(payload, context);
  } catch (error) {
    return null;
  }
};

module.exports = {
  track,
  trackSafe
};
