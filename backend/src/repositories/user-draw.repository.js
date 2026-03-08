const db = require('../db/client');

const getExecutor = (client) => client || db;

const toDateKey = (value) => {
  if (!value) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
};

const mapUserDraw = (row) => {
  if (!row) return null;

  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    system_id: Number(row.system_id),
    sign_id: Number(row.sign_id),
    draw_date: toDateKey(row.draw_date),
    draw_type: row.draw_type,
    replaced: Boolean(row.replaced),
    created_at: Number(row.created_at)
  };
};

const create = async (
  { user_id, system_id, sign_id, draw_date, draw_type, replaced = false },
  options = {}
) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      INSERT INTO user_draw (user_id, system_id, sign_id, draw_date, draw_type, replaced)
      VALUES ($1, $2, $3, $4::date, $5, $6)
      RETURNING id, user_id, system_id, sign_id, draw_date, draw_type, replaced, created_at
    `,
    [
      Number(user_id),
      Number(system_id),
      Number(sign_id),
      String(draw_date),
      String(draw_type),
      Boolean(replaced)
    ]
  );

  return mapUserDraw(rows[0]);
};

const findActiveByDate = async ({ user_id, draw_date }, options = {}) => {
  const { client = null, forUpdate = false } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT id, user_id, system_id, sign_id, draw_date, draw_type, replaced, created_at
      FROM user_draw
      WHERE user_id = $1
        AND draw_date = $2::date
        AND replaced = FALSE
        AND draw_type <> 'resign'
      ORDER BY created_at DESC, id DESC
      LIMIT 1
      ${forUpdate ? 'FOR UPDATE' : ''}
    `,
    [Number(user_id), String(draw_date)]
  );

  return mapUserDraw(rows[0]);
};

const hasAnyActiveByDate = async ({ user_id, draw_date }, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT 1
      FROM user_draw
      WHERE user_id = $1
        AND draw_date = $2::date
        AND replaced = FALSE
      LIMIT 1
    `,
    [Number(user_id), String(draw_date)]
  );

  return rows.length > 0;
};

const markReplaced = async (drawId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      UPDATE user_draw
      SET replaced = TRUE
      WHERE id = $1
      RETURNING id, user_id, system_id, sign_id, draw_date, draw_type, replaced, created_at
    `,
    [Number(drawId)]
  );

  return mapUserDraw(rows[0]);
};

const listByUserAndMonth = async ({ user_id, month = null }, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const hasMonth = typeof month === 'string' && /^\d{4}-\d{2}$/.test(month);
  const params = [Number(user_id)];

  let sql = `
    SELECT id, user_id, system_id, sign_id, draw_date, draw_type, replaced, created_at
    FROM user_draw
    WHERE user_id = $1
      AND replaced = FALSE
  `;

  if (hasMonth) {
    params.push(month);
    sql += ' AND to_char(draw_date, \'YYYY-MM\') = $2';
  }

  sql += ' ORDER BY draw_date DESC, created_at DESC, id DESC';

  const { rows } = await executor.query(sql, params);
  return rows.map(mapUserDraw);
};

const getRecentDrawSignIds = async ({ user_id, system_id, limit = 7 }, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 7));

  const { rows } = await executor.query(
    `
      SELECT sign_id
      FROM user_draw
      WHERE user_id = $1
        AND system_id = $2
      ORDER BY created_at DESC, id DESC
      LIMIT $3
    `,
    [Number(user_id), Number(system_id), safeLimit]
  );

  return rows.map((row) => Number(row.sign_id));
};

const countByUserAndSystem = async ({ user_id, system_id }, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT COUNT(1)::bigint AS total
      FROM user_draw
      WHERE user_id = $1
        AND system_id = $2
    `,
    [Number(user_id), Number(system_id)]
  );

  return Number(rows[0] && rows[0].total ? rows[0].total : 0);
};

const findLatestActiveByUser = async (userId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT id, user_id, system_id, sign_id, draw_date, draw_type, replaced, created_at
      FROM user_draw
      WHERE user_id = $1
        AND replaced = FALSE
      ORDER BY draw_date DESC, created_at DESC, id DESC
      LIMIT 1
    `,
    [Number(userId)]
  );

  return mapUserDraw(rows[0]);
};

module.exports = {
  create,
  findActiveByDate,
  hasAnyActiveByDate,
  markReplaced,
  listByUserAndMonth,
  getRecentDrawSignIds,
  countByUserAndSystem,
  findLatestActiveByUser
};
