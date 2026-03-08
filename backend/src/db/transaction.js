const db = require('./client');

const withTransaction = async (callback) => {
  const client = await db.connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      // Keep original error as primary failure.
    }
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  withTransaction
};
