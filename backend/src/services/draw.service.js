const { withTransaction } = require('../db/transaction');
const { drawSign } = require('./draw-algorithm.service');
const userRepository = require('../repositories/user.repository');
const fortuneLogRepository = require('../repositories/fortune-log.repository');
const signSystemRepository = require('../repositories/sign-system.repository');
const signLevelRepository = require('../repositories/sign-level.repository');
const signRepository = require('../repositories/sign.repository');
const userDrawRepository = require('../repositories/user-draw.repository');
const userSignCollectionRepository = require('../repositories/user-sign-collection.repository');
const { mapSignPayload } = require('./sign.service');

const DRAW_TYPES = Object.freeze({
  DAILY: 'daily',
  PAID: 'paid',
  RESIGN: 'resign'
});

const COSTS = Object.freeze({
  PAID_DRAW: 88,
  RESIGN_DRAW: 50
});

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getDateKey = (input = new Date()) => {
  const date = new Date(input);
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isDateKey = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
const isMonthKey = (value) => /^\d{4}-\d{2}$/.test(String(value || ''));

const parsePositiveInt = (value) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const requireUser = async (userId, options = {}) => {
  const user = await userRepository.findById(userId, options);
  if (!user) {
    throw createHttpError(401, 'Unauthorized');
  }
  return user;
};

const assertSystemExists = async (systemId, options = {}) => {
  const system = await signSystemRepository.findById(systemId, options);
  if (!system) {
    throw createHttpError(404, '签系不存在');
  }
  return system;
};

const deductUserPoints = async ({ userId, amount, type, description, client }) => {
  const user = await requireUser(userId, { client, forUpdate: true });
  const nextPoints = user.fortune_points - amount;

  if (nextPoints < 0) {
    throw createHttpError(400, 'Insufficient fortune points');
  }

  const updatedUser = await userRepository.increaseFortunePoints(userId, -amount, { client });

  await fortuneLogRepository.create(
    {
      user_id: userId,
      amount: -amount,
      type,
      description
    },
    { client }
  );

  return updatedUser;
};

const resolveDrawSign = async ({ userId, systemId, client }) => {
  return drawSign(userId, systemId, {
    getLevelsBySystem: async (targetSystemId) =>
      signLevelRepository.listBySystemId(targetSystemId, { client }),
    getLevelByName: async (targetSystemId, name) =>
      signLevelRepository.findByName(targetSystemId, name, { client }),
    getSignsBySystemAndLevel: async (targetSystemId, levelId) =>
      signRepository.listBySystemAndLevel(targetSystemId, levelId, { client }),
    getSignsBySystem: async (targetSystemId) => signRepository.listBySystemId(targetSystemId, { client }),
    getRecentDrawSignIds: async (targetUserId, targetSystemId, limit) =>
      userDrawRepository.getRecentDrawSignIds(
        {
          user_id: targetUserId,
          system_id: targetSystemId,
          limit
        },
        { client }
      ),
    getCollectedSignIds: async (targetUserId, targetSystemId) =>
      userSignCollectionRepository.getCollectedSignIdsByUserAndSystem(targetUserId, targetSystemId, {
        client
      }),
    isFirstLogin: async (targetUserId, targetSystemId) => {
      const drawCount = await userDrawRepository.countByUserAndSystem(
        {
          user_id: targetUserId,
          system_id: targetSystemId
        },
        { client }
      );

      return drawCount === 0;
    }
  });
};

const buildDrawView = async (draw, options = {}) => {
  if (!draw) return null;

  const sign = await signRepository.findById(draw.sign_id, options);

  return {
    ...draw,
    system_name: sign ? sign.system_name || null : null,
    sign: sign ? mapSignPayload(sign) : null
  };
};

const drawDaily = async ({ user_id, system_id }) => {
  const userId = parsePositiveInt(user_id);
  if (!userId) throw createHttpError(401, 'Unauthorized');

  const systemId = parsePositiveInt(system_id || 1);
  if (!systemId) throw createHttpError(400, 'Invalid system_id');

  return withTransaction(async (client) => {
    await assertSystemExists(systemId, { client });
    const user = await requireUser(userId, { client, forUpdate: true });

    const today = getDateKey();
    const existing = await userDrawRepository.findActiveByDate(
      {
        user_id: userId,
        draw_date: today
      },
      { client, forUpdate: true }
    );

    if (existing) {
      return {
        draw: await buildDrawView(existing, { client }),
        fortune_points: user.fortune_points,
        is_new: false,
        draw_row: existing
      };
    }

    const sign = await resolveDrawSign({ userId, systemId, client });
    if (!sign) {
      throw createHttpError(404, 'No sign available for draw');
    }

    const drawRow = await userDrawRepository.create(
      {
        user_id: userId,
        system_id: systemId,
        sign_id: sign.id,
        draw_date: today,
        draw_type: DRAW_TYPES.DAILY
      },
      { client }
    );

    const collectionResult = await userSignCollectionRepository.ensure(
      {
        user_id: userId,
        sign_id: sign.id
      },
      { client }
    );

    return {
      draw: await buildDrawView(drawRow, { client }),
      fortune_points: user.fortune_points,
      is_new: collectionResult.inserted,
      draw_row: drawRow
    };
  });
};

const drawPaid = async ({ user_id, system_id }) => {
  const userId = parsePositiveInt(user_id);
  if (!userId) throw createHttpError(401, 'Unauthorized');

  const systemId = parsePositiveInt(system_id || 1);
  if (!systemId) throw createHttpError(400, 'Invalid system_id');

  return withTransaction(async (client) => {
    await assertSystemExists(systemId, { client });
    await requireUser(userId, { client, forUpdate: true });

    const today = getDateKey();
    const current = await userDrawRepository.findActiveByDate(
      {
        user_id: userId,
        draw_date: today
      },
      { client, forUpdate: true }
    );

    if (!current) {
      throw createHttpError(400, 'No daily draw found, call /draw first');
    }

    const updatedUser = await deductUserPoints({
      userId,
      amount: COSTS.PAID_DRAW,
      type: 'draw',
      description: 'Paid redraw',
      client
    });

    await userDrawRepository.markReplaced(current.id, { client });

    const sign = await resolveDrawSign({ userId, systemId, client });
    if (!sign) {
      throw createHttpError(404, 'No sign available for draw');
    }

    const drawRow = await userDrawRepository.create(
      {
        user_id: userId,
        system_id: systemId,
        sign_id: sign.id,
        draw_date: today,
        draw_type: DRAW_TYPES.PAID
      },
      { client }
    );

    const collectionResult = await userSignCollectionRepository.ensure(
      {
        user_id: userId,
        sign_id: sign.id
      },
      { client }
    );

    return {
      draw: await buildDrawView(drawRow, { client }),
      fortune_points: updatedUser.fortune_points,
      is_new: collectionResult.inserted,
      draw_row: drawRow
    };
  });
};

const drawResign = async ({ user_id, system_id, date, draw_date }) => {
  const userId = parsePositiveInt(user_id);
  if (!userId) throw createHttpError(401, 'Unauthorized');

  const systemId = parsePositiveInt(system_id || 1);
  if (!systemId) throw createHttpError(400, 'Invalid system_id');

  const drawDate = String(date || draw_date || '');
  if (!isDateKey(drawDate)) {
    throw createHttpError(400, 'date must be YYYY-MM-DD');
  }

  const today = getDateKey();
  if (drawDate >= today) {
    throw createHttpError(400, 'Resign date must be earlier than today');
  }

  return withTransaction(async (client) => {
    await assertSystemExists(systemId, { client });
    await requireUser(userId, { client, forUpdate: true });

    const hasDraw = await userDrawRepository.hasAnyActiveByDate(
      {
        user_id: userId,
        draw_date: drawDate
      },
      { client }
    );

    if (hasDraw) {
      throw createHttpError(409, 'This date already has a draw record');
    }

    const updatedUser = await deductUserPoints({
      userId,
      amount: COSTS.RESIGN_DRAW,
      type: 'resign',
      description: 'Resign draw',
      client
    });

    const sign = await resolveDrawSign({ userId, systemId, client });
    if (!sign) {
      throw createHttpError(404, 'No sign available for draw');
    }

    const drawRow = await userDrawRepository.create(
      {
        user_id: userId,
        system_id: systemId,
        sign_id: sign.id,
        draw_date: drawDate,
        draw_type: DRAW_TYPES.RESIGN
      },
      { client }
    );

    const collectionResult = await userSignCollectionRepository.ensure(
      {
        user_id: userId,
        sign_id: sign.id
      },
      { client }
    );

    return {
      draw: await buildDrawView(drawRow, { client }),
      fortune_points: updatedUser.fortune_points,
      is_new: collectionResult.inserted,
      draw_row: drawRow
    };
  });
};

const getTodayActiveDraw = async (userId) => {
  const parsedUserId = parsePositiveInt(userId);
  if (!parsedUserId) return null;

  const draw = await userDrawRepository.findActiveByDate({
    user_id: parsedUserId,
    draw_date: getDateKey()
  });

  if (!draw) return null;
  return buildDrawView(draw);
};

const getLatestActiveDraw = async (userId) => {
  const parsedUserId = parsePositiveInt(userId);
  if (!parsedUserId) return null;

  const draw = await userDrawRepository.findLatestActiveByUser(parsedUserId);
  if (!draw) return null;

  return buildDrawView(draw);
};

module.exports = {
  COSTS,
  DRAW_TYPES,
  getDateKey,
  isDateKey,
  isMonthKey,
  drawDaily,
  drawPaid,
  drawResign,
  getTodayActiveDraw,
  getLatestActiveDraw
};
