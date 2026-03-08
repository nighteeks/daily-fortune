const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const run = async () => {
  const relativePath = process.argv[2];
  if (!relativePath) {
    throw new Error('Usage: node scripts/run-sql.js <sql-file-path>');
  }

  const sqlPath = path.resolve(process.cwd(), relativePath);
  const sql = fs.readFileSync(sqlPath, 'utf8').replace(/^\uFEFF/, '');

  await db.query(sql);
  await db.end();

  process.stdout.write(`SQL executed: ${sqlPath}\n`);
};

run().catch(async (error) => {
  try {
    await db.end();
  } catch (endError) {
    // ignore
  }

  process.stderr.write(`${error && error.message ? error.message : String(error)}\n`);
  process.exit(1);
});
