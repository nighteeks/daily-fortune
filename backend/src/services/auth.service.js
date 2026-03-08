const db = require('../../config/db');
const { signToken } = require('../utils/constants');

const DEFAULT_FORTUNE_POINTS = 100;
const LOGIN_REWARD_POINTS = 20;

const toNullableTrimmed = (value) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text.length ? text : null;
};

const buildDefaultNickname = (userId) => `fortune_user_${userId}`;

const buildUserPayload = (row) => ({
  id: Number(row.id),
  openid: row.openid,
  device_id: row.device_id,
  nickname: row.nickname,
  avatar: row.avatar || '',
  fortune_points: Number(row.fortune_points),
  created_at: Number(row.created_at)
});

const queryUserByOpenid = async (client, openid) => {
  if (!openid) return null;

  const { rows } = await client.query(
    `
      SELECT id, openid, device_id, nickname, avatar, fortune_points, created_at
      FROM "user"
      WHERE openid = $1
      LIMIT 1
      FOR UPDATE
    `,
    [openid]
  );

  return rows[0] || null;
};

const queryUserByDeviceId = async (client, deviceId) => {
  if (!deviceId) return null;

  const { rows } = await client.query(
    `
      SELECT id, openid, device_id, nickname, avatar, fortune_points, created_at
      FROM "user"
      WHERE device_id = $1
      LIMIT 1
      FOR UPDATE
    `,
    [deviceId]
  );

  return rows[0] || null;
};

const createUser = async (client, { openid, deviceId, nickname, avatar }) => {
  const { rows } = await client.query(
    `
      INSERT INTO "user" (openid, device_id, nickname, avatar, fortune_points)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, openid, device_id, nickname, avatar, fortune_points, created_at
    `,
    [openid, deviceId, nickname || '', avatar || '', DEFAULT_FORTUNE_POINTS]
  );

  const created = rows[0];
  if (created.nickname) {
    return created;
  }

  const defaultNickname = buildDefaultNickname(created.id);
  const { rows: updatedRows } = await client.query(
    `
      UPDATE "user"
      SET nickname = $2
      WHERE id = $1
      RETURNING id, openid, device_id, nickname, avatar, fortune_points, created_at
    `,
    [created.id, defaultNickname]
  );

  return updatedRows[0];
};

const updateUser = async (client, user, { openid, deviceId, nickname, avatar }) => {
  const updates = [];
  const values = [];
  let index = 1;

  if (!user.openid && openid) {
    updates.push(`openid = $${index++}`);
    values.push(openid);
  }
  if (!user.device_id && deviceId) {
    updates.push(`device_id = $${index++}`);
    values.push(deviceId);
  }
  if (nickname) {
    updates.push(`nickname = $${index++}`);
    values.push(nickname);
  }
  if (avatar) {
    updates.push(`avatar = $${index++}`);
    values.push(avatar);
  }

  if (!updates.length) {
    return user;
  }

  values.push(user.id);
  const { rows } = await client.query(
    `
      UPDATE "user"
      SET ${updates.join(', ')}
      WHERE id = $${index}
      RETURNING id, openid, device_id, nickname, avatar, fortune_points, created_at
    `,
    values
  );

  return rows[0];
};

const resolveUser = async (client, { openid, deviceId, nickname, avatar }) => {
  const userByOpenid = await queryUserByOpenid(client, openid);
  const userByDeviceId = await queryUserByDeviceId(client, deviceId);

  if (userByOpenid && userByDeviceId && userByOpenid.id !== userByDeviceId.id) {
    const conflictError = new Error('openid and device_id map to different users');
    conflictError.status = 409;
    throw conflictError;
  }

  const existing = userByOpenid || userByDeviceId;
  if (!existing) {
    return createUser(client, { openid, deviceId, nickname, avatar });
  }

  return updateUser(client, existing, { openid, deviceId, nickname, avatar });
};

const getDayRangeTs = (input = new Date()) => {
  const date = new Date(input);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const end = start + 24 * 60 * 60 * 1000 - 1;

  return {
    start_ts: Math.floor(start / 1000),
    end_ts: Math.floor(end / 1000)
  };
};

const hasLoginRewardToday = async (client, userId) => {
  const range = getDayRangeTs();

  const { rows } = await client.query(
    `
      SELECT 1
      FROM fortune_log
      WHERE user_id = $1
        AND type = 'login'
        AND created_at BETWEEN $2 AND $3
      LIMIT 1
    `,
    [Number(userId), range.start_ts, range.end_ts]
  );

  return rows.length > 0;
};

const grantDailyLoginRewardIfNeeded = async (client, user) => {
  const hasReward = await hasLoginRewardToday(client, user.id);
  if (hasReward) {
    return user;
  }

  const { rows } = await client.query(
    `
      UPDATE "user"
      SET fortune_points = fortune_points + $2
      WHERE id = $1
      RETURNING id, openid, device_id, nickname, avatar, fortune_points, created_at
    `,
    [user.id, LOGIN_REWARD_POINTS]
  );

  await client.query(
    `
      INSERT INTO fortune_log (user_id, amount, type, description)
      VALUES ($1, $2, 'login', $3)
    `,
    [user.id, LOGIN_REWARD_POINTS, '每日登录奖励']
  );

  return rows[0] || user;
};

exports.login = async (payload = {}) => {
  const openid = toNullableTrimmed(payload.openid);
  const deviceId = toNullableTrimmed(payload.device_id);
  const nickname = toNullableTrimmed(payload.nickname);
  const avatar = toNullableTrimmed(payload.avatar);

  if (!openid && !deviceId) {
    const badRequestError = new Error('openid or device_id is required');
    badRequestError.status = 400;
    throw badRequestError;
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const resolvedUser = await resolveUser(client, { openid, deviceId, nickname, avatar });
    const userRow = await grantDailyLoginRewardIfNeeded(client, resolvedUser);
    await client.query('COMMIT');

    const user = buildUserPayload(userRow);
    const token = signToken({
      id: user.id,
      openid: user.openid,
      device_id: user.device_id
    });

    return { token, user };
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      // Keep the original error as the primary failure.
    }

    if (error.code === '23505') {
      const conflictError = new Error('user identity already exists');
      conflictError.status = 409;
      throw conflictError;
    }

    throw error;
  } finally {
    client.release();
  }
};
