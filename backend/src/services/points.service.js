const { withTransaction } = require('../db/transaction');
const { env } = require('../../config');
const userRepository = require('../repositories/user.repository');
const fortuneLogRepository = require('../repositories/fortune-log.repository');

const LOG_TYPES = Object.freeze({
  LOGIN: 'login',
  SHARE: 'share',
  DRAW: 'draw',
  RESIGN: 'resign',
  RECHARGE: 'recharge'
});

const DEDUCTABLE_LOG_TYPES = new Set([LOG_TYPES.DRAW, LOG_TYPES.RESIGN]);
const SHARE_REWARD_POINTS = 20;
const RECHARGE_PLANS = Object.freeze({
  6: 500,
  12: 1088,
  30: 3888
});

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const toPositiveInteger = (value) => {
  const amount = Number(value);
  return Number.isInteger(amount) && amount > 0 ? amount : null;
};

const normalizeDescription = (value, fallback) => {
  const text = String(value || '').trim();
  return text || fallback;
};

const resolveRechargePlan = (payload = {}) => {
  const rawPrice = payload.price ?? payload.tier ?? payload.amount;
  const paidAmount = Number(rawPrice);

  if (!Number.isInteger(paidAmount) || paidAmount <= 0) {
    throw createHttpError(400, 'price must be one of 6, 12, 30');
  }

  const fortunePoints = RECHARGE_PLANS[paidAmount];
  if (!fortunePoints) {
    throw createHttpError(400, 'unsupported recharge plan, allowed: 6, 12, 30');
  }

  return {
    paid_amount: paidAmount,
    fortune_points: fortunePoints
  };
};

const getUserOrThrow = async (userId, options = {}) => {
  const user = await userRepository.findById(userId, options);
  if (!user) throw createHttpError(404, 'User not found');
  return user;
};

const changePointsWithLog = async (userId, { delta, type, description }) => {
  return withTransaction(async (client) => {
    const user = await getUserOrThrow(userId, { client, forUpdate: true });
    const nextPoints = user.fortune_points + delta;

    if (nextPoints < 0) {
      throw createHttpError(400, 'Insufficient fortune points');
    }

    const updatedUser = await userRepository.increaseFortunePoints(userId, delta, { client });
    const log = await fortuneLogRepository.create(
      {
        user_id: userId,
        amount: delta,
        type,
        description
      },
      { client }
    );

    return {
      user: updatedUser,
      log
    };
  });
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

const hasShareRewardToday = async (userId, options = {}) => {
  const { client } = options;
  const executor = client;
  const range = getDayRangeTs();

  const { rows } = await executor.query(
    `
      SELECT 1
      FROM fortune_log
      WHERE user_id = $1
        AND type = 'share'
        AND created_at BETWEEN $2 AND $3
      LIMIT 1
    `,
    [Number(userId), range.start_ts, range.end_ts]
  );

  return rows.length > 0;
};

const getBalance = async (userId) => {
  const user = await getUserOrThrow(userId);

  return {
    user_id: user.id,
    fortune_points: user.fortune_points
  };
};

const getLogs = async (userId, options = {}) => {
  await getUserOrThrow(userId);

  const limit = toPositiveInteger(options.limit) || 50;
  const offset = Math.max(0, Number(options.offset) || 0);

  const [total, items] = await Promise.all([
    fortuneLogRepository.countByUserId(userId),
    fortuneLogRepository.listByUserId(userId, { limit, offset })
  ]);

  return {
    total,
    items
  };
};

const recharge = async (userId, payload = {}) => {
  if (!env.enableMockRecharge) {
    throw createHttpError(503, 'Recharge is disabled until payment integration is configured');
  }

  const plan = resolveRechargePlan(payload);

  const description = normalizeDescription(
    payload.description,
    `充值${plan.paid_amount}元，获得${plan.fortune_points}福缘`
  );
  const { user, log } = await changePointsWithLog(userId, {
    delta: plan.fortune_points,
    type: LOG_TYPES.RECHARGE,
    description
  });

  return {
    user_id: user.id,
    paid_amount: plan.paid_amount,
    recharge_amount: plan.fortune_points,
    recharge_plan: {
      price: plan.paid_amount,
      fortune_points: plan.fortune_points
    },
    fortune_points: user.fortune_points,
    log
  };
};

const deduct = async (userId, payload = {}) => {
  const amount = toPositiveInteger(payload.amount);
  if (!amount) {
    throw createHttpError(400, 'amount must be a positive integer');
  }

  const rawType = String(payload.type || LOG_TYPES.DRAW).trim().toLowerCase();
  if (!DEDUCTABLE_LOG_TYPES.has(rawType)) {
    throw createHttpError(400, 'type must be draw or resign');
  }

  const description = normalizeDescription(payload.description, 'Fortune points deduction');
  const { user, log } = await changePointsWithLog(userId, {
    delta: -amount,
    type: rawType,
    description
  });

  return {
    user_id: user.id,
    deducted_amount: amount,
    fortune_points: user.fortune_points,
    log
  };
};

const rewardShare = async (userId, payload = {}) => {
  return withTransaction(async (client) => {
    const user = await getUserOrThrow(userId, { client, forUpdate: true });
    const hasRewarded = await hasShareRewardToday(userId, { client });

    if (hasRewarded) {
      return {
        user_id: user.id,
        rewarded: false,
        reward_amount: 0,
        fortune_points: user.fortune_points
      };
    }

    const channel = String(payload.channel || 'unknown');
    const signId = Number(payload.sign_id) || null;
    const description = `分享奖励(${channel})${signId ? ` sign:${signId}` : ''}`;

    const updatedUser = await userRepository.increaseFortunePoints(userId, SHARE_REWARD_POINTS, { client });
    await fortuneLogRepository.create(
      {
        user_id: userId,
        amount: SHARE_REWARD_POINTS,
        type: LOG_TYPES.SHARE,
        description
      },
      { client }
    );

    return {
      user_id: updatedUser.id,
      rewarded: true,
      reward_amount: SHARE_REWARD_POINTS,
      fortune_points: updatedUser.fortune_points
    };
  });
};

module.exports = {
  getBalance,
  getLogs,
  recharge,
  deduct,
  rewardShare
};
