const db = require('../db/client');

const getExecutor = (client) => client || db;

const mapEventLog = (row) => {
  if (!row) return null;

  return {
    id: Number(row.id),
    user_id: row.user_id === null || row.user_id === undefined ? null : Number(row.user_id),
    event_name: row.event_name,
    event_data:
      row.event_data && typeof row.event_data === 'object' && !Array.isArray(row.event_data)
        ? row.event_data
        : {},
    platform: row.platform || null,
    created_at: Number(row.created_at)
  };
};

const create = async ({ user_id = null, event_name, event_data = {}, platform = null }, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const normalizedUserId =
    user_id === null || user_id === undefined || user_id === '' ? null : Number(user_id);

  const { rows } = await executor.query(
    `
      INSERT INTO event_log (user_id, event_name, event_data, platform)
      VALUES ($1, $2, $3::jsonb, $4)
      RETURNING id, user_id, event_name, event_data, platform, created_at
    `,
    [normalizedUserId, String(event_name), JSON.stringify(event_data || {}), platform]
  );

  return mapEventLog(rows[0]);
};

module.exports = {
  create
};
