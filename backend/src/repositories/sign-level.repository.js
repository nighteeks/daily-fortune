const db = require('../db/client');

const getExecutor = (client) => client || db;

const mapSignLevel = (row) => {
  if (!row) return null;

  return {
    id: Number(row.id),
    system_id: Number(row.system_id),
    name: row.name,
    rank: Number(row.rank),
    weight: Number(row.weight),
    created_at: Number(row.created_at)
  };
};

const listBySystemId = async (systemId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT id, system_id, name, rank, weight, created_at
      FROM sign_level
      WHERE system_id = $1
      ORDER BY rank ASC, id ASC
    `,
    [Number(systemId)]
  );

  return rows.map(mapSignLevel);
};

const findById = async (levelId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT id, system_id, name, rank, weight, created_at
      FROM sign_level
      WHERE id = $1
      LIMIT 1
    `,
    [Number(levelId)]
  );

  return mapSignLevel(rows[0]);
};

const findByName = async (systemId, name, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT id, system_id, name, rank, weight, created_at
      FROM sign_level
      WHERE system_id = $1 AND name = $2
      LIMIT 1
    `,
    [Number(systemId), String(name)]
  );

  return mapSignLevel(rows[0]);
};

module.exports = {
  listBySystemId,
  findById,
  findByName
};
