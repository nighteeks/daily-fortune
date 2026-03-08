const db = require('../db/client');

const getExecutor = (client) => client || db;

const toTs = (value) => Number(value);

const mapCollection = (row) => {
  if (!row) return null;

  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    sign_id: Number(row.sign_id),
    obtained_at: toTs(row.obtained_at)
  };
};

const ensure = async ({ user_id, sign_id }, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const insertRes = await executor.query(
    `
      INSERT INTO user_sign_collection (user_id, sign_id)
      VALUES ($1, $2)
      ON CONFLICT (user_id, sign_id) DO NOTHING
      RETURNING id, user_id, sign_id, obtained_at
    `,
    [Number(user_id), Number(sign_id)]
  );

  if (insertRes.rows.length > 0) {
    return {
      inserted: true,
      row: mapCollection(insertRes.rows[0])
    };
  }

  const { rows } = await executor.query(
    `
      SELECT id, user_id, sign_id, obtained_at
      FROM user_sign_collection
      WHERE user_id = $1 AND sign_id = $2
      LIMIT 1
    `,
    [Number(user_id), Number(sign_id)]
  );

  return {
    inserted: false,
    row: mapCollection(rows[0])
  };
};

const listByUserAndSystem = async (userId, systemId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT c.id, c.user_id, c.sign_id, c.obtained_at
      FROM user_sign_collection c
      INNER JOIN sign s ON s.id = c.sign_id
      WHERE c.user_id = $1
        AND s.system_id = $2
      ORDER BY c.obtained_at ASC, c.id ASC
    `,
    [Number(userId), Number(systemId)]
  );

  return rows.map(mapCollection);
};

const getCollectedSignIdsByUserAndSystem = async (userId, systemId, options = {}) => {
  const rows = await listByUserAndSystem(userId, systemId, options);
  return rows.map((row) => Number(row.sign_id));
};

module.exports = {
  ensure,
  listByUserAndSystem,
  getCollectedSignIdsByUserAndSystem
};
