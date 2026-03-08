const db = require('../db/client');

const USER_FIELDS = `
  id,
  openid,
  device_id,
  nickname,
  avatar,
  fortune_points,
  created_at
`;

const mapUser = (row) => {
  if (!row) return null;

  return {
    id: Number(row.id),
    openid: row.openid,
    device_id: row.device_id,
    nickname: row.nickname,
    avatar: row.avatar || '',
    fortune_points: Number(row.fortune_points),
    created_at: Number(row.created_at)
  };
};

const getExecutor = (client) => client || db;

const findById = async (userId, options = {}) => {
  const { client = null, forUpdate = false } = options;
  const executor = getExecutor(client);

  const sql = `
    SELECT ${USER_FIELDS}
    FROM "user"
    WHERE id = $1
    LIMIT 1
    ${forUpdate ? 'FOR UPDATE' : ''}
  `;

  const { rows } = await executor.query(sql, [Number(userId)]);
  return mapUser(rows[0]);
};

const increaseFortunePoints = async (userId, delta, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      UPDATE "user"
      SET fortune_points = fortune_points + $2
      WHERE id = $1
      RETURNING ${USER_FIELDS}
    `,
    [Number(userId), Number(delta)]
  );

  return mapUser(rows[0]);
};

module.exports = {
  findById,
  increaseFortunePoints
};
