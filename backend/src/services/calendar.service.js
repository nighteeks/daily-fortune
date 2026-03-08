const userDrawRepository = require('../repositories/user-draw.repository');
const { isMonthKey } = require('./draw.service');

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getCalendar = async (userId, options = {}) => {
  const parsedUserId = Number(userId);
  if (!Number.isInteger(parsedUserId) || parsedUserId <= 0) {
    throw createHttpError(401, 'Unauthorized');
  }

  const month = options.month ? String(options.month) : null;
  if (month && !isMonthKey(month)) {
    throw createHttpError(400, 'month must be YYYY-MM');
  }

  const draws = await userDrawRepository.listByUserAndMonth({
    user_id: parsedUserId,
    month
  });

  const seen = new Set();
  const items = [];

  for (const draw of draws) {
    if (seen.has(draw.draw_date)) continue;

    seen.add(draw.draw_date);
    items.push({
      date: draw.draw_date,
      sign_id: draw.sign_id,
      system_id: draw.system_id
    });
  }

  return items;
};

module.exports = {
  getCalendar
};
