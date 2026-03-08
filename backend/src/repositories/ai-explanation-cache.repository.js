const db = require('../db/client');

const getExecutor = (client) => client || db;

const mapCache = (row) => {
  if (!row) return null;

  return {
    id: Number(row.id),
    sign_id: Number(row.sign_id),
    type: row.type,
    content: row.content,
    model: row.model || '',
    created_at: Number(row.created_at)
  };
};

const findBySignAndType = async (signId, type, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT id, sign_id, type, content, model, created_at
      FROM ai_explanation_cache
      WHERE sign_id = $1 AND type = $2
      LIMIT 1
    `,
    [Number(signId), String(type)]
  );

  return mapCache(rows[0]);
};

const upsert = async ({ sign_id, type, content, model }, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      INSERT INTO ai_explanation_cache (sign_id, type, content, model)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (sign_id, type)
      DO UPDATE SET
        content = EXCLUDED.content,
        model = EXCLUDED.model,
        created_at = EXTRACT(EPOCH FROM NOW())::BIGINT
      RETURNING id, sign_id, type, content, model, created_at
    `,
    [Number(sign_id), String(type), String(content), model || null]
  );

  return mapCache(rows[0]);
};

module.exports = {
  findBySignAndType,
  upsert
};
