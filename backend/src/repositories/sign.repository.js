const db = require('../db/client');

const getExecutor = (client) => client || db;

const mapSign = (row) => {
  if (!row) return null;

  const sign = {
    id: Number(row.id),
    system_id: Number(row.system_id),
    level_id: Number(row.level_id),
    sign_number: Number(row.sign_number),
    title: row.title,
    poem: row.poem,
    summary: row.summary || '',
    image_url: row.image_url || '',
    created_at: Number(row.created_at)
  };

  if (row.level_name !== undefined) {
    sign.level_name = row.level_name || null;
  }
  if (row.system_name !== undefined) {
    sign.system_name = row.system_name || null;
  }

  return sign;
};

const selectFields = `
  s.id,
  s.system_id,
  s.level_id,
  s.sign_number,
  s.title,
  s.poem,
  s.summary,
  s.image_url,
  s.created_at,
  sl.name AS level_name,
  ss.name AS system_name
`;

const findById = async (signId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT ${selectFields}
      FROM sign s
      LEFT JOIN sign_level sl ON sl.id = s.level_id
      LEFT JOIN sign_system ss ON ss.id = s.system_id
      WHERE s.id = $1
      LIMIT 1
    `,
    [Number(signId)]
  );

  return mapSign(rows[0]);
};

const listBySystemId = async (systemId, options = {}) => {
  const { client = null, limit = null, offset = 0 } = options;
  const executor = getExecutor(client);

  const hasLimit = Number.isInteger(Number(limit)) && Number(limit) > 0;
  const safeOffset = Math.max(0, Number(offset) || 0);

  const params = [Number(systemId)];
  let sql = `
    SELECT ${selectFields}
    FROM sign s
    LEFT JOIN sign_level sl ON sl.id = s.level_id
    LEFT JOIN sign_system ss ON ss.id = s.system_id
    WHERE s.system_id = $1
    ORDER BY s.sign_number ASC, s.id ASC
  `;

  if (hasLimit) {
    params.push(Number(limit), safeOffset);
    sql += ' LIMIT $2 OFFSET $3';
  }

  const { rows } = await executor.query(sql, params);
  return rows.map(mapSign);
};

const listBySystemAndLevel = async (systemId, levelId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT ${selectFields}
      FROM sign s
      LEFT JOIN sign_level sl ON sl.id = s.level_id
      LEFT JOIN sign_system ss ON ss.id = s.system_id
      WHERE s.system_id = $1 AND s.level_id = $2
      ORDER BY s.sign_number ASC, s.id ASC
    `,
    [Number(systemId), Number(levelId)]
  );

  return rows.map(mapSign);
};

const countBySystemId = async (systemId, options = {}) => {
  const { client = null } = options;
  const executor = getExecutor(client);

  const { rows } = await executor.query(
    `
      SELECT COUNT(1)::bigint AS total
      FROM sign
      WHERE system_id = $1
    `,
    [Number(systemId)]
  );

  return Number(rows[0] && rows[0].total ? rows[0].total : 0);
};

const findFirstBySystemId = async (systemId, options = {}) => {
  const items = await listBySystemId(systemId, { ...options, limit: 1, offset: 0 });
  return items[0] || null;
};

module.exports = {
  findById,
  listBySystemId,
  listBySystemAndLevel,
  countBySystemId,
  findFirstBySystemId
};
