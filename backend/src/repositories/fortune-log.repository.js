const db = require('../db/client');

const mapLog = (row) => {
  if (!row) return null;

  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    amount: Number(row.amount),
    type: row.type,
    description: row.description || '',
    created_at: Number(row.created_at)
  };
};

const getExecutor = (client) => client || db;

const create = async ({ user_id, amount, type, description }, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      INSERT INTO fortune_log (user_id, amount, type, description)
      VALUES ($1, $2, $3, $4)
      RETURNING id, user_id, amount, type, description, created_at
    `,
    [Number(user_id), Number(amount), String(type), description || '']
  );

  return mapLog(rows[0]);
};

const listByUserId = async (userId, options = {}) => {
  const { client = null, limit = 50, offset = 0 } = options;
  const executor = getExecutor(client);

  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
  const safeOffset = Math.max(0, Number(offset) || 0);

  const { rows } = await executor.query(
    `
      SELECT id, user_id, amount, type, description, created_at
      FROM fortune_log
      WHERE user_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT $2 OFFSET $3
    `,
    [Number(userId), safeLimit, safeOffset]
  );

  return rows.map(mapLog);
};

const countByUserId = async (userId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT COUNT(1)::bigint AS total
      FROM fortune_log
      WHERE user_id = $1
    `,
    [Number(userId)]
  );

  return Number(rows[0] && rows[0].total ? rows[0].total : 0);
};

module.exports = {
  create,
  listByUserId,
  countByUserId
};
