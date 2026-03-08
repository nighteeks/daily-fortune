const db = require('../db/client');

const getExecutor = (client) => client || db;

const mapSignSystem = (row) => {
  if (!row) return null;

  return {
    id: Number(row.id),
    name: row.name,
    total_signs: Number(row.total_signs),
    description: row.description || '',
    created_at: Number(row.created_at)
  };
};

const list = async (options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT id, name, total_signs, description, created_at
      FROM sign_system
      ORDER BY id ASC
    `
  );

  return rows.map(mapSignSystem);
};

const findById = async (systemId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT id, name, total_signs, description, created_at
      FROM sign_system
      WHERE id = $1
      LIMIT 1
    `,
    [Number(systemId)]
  );

  return mapSignSystem(rows[0]);
};

module.exports = {
  list,
  findById
};
