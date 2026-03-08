const pool = require('../../config/db');

const query = (text, params) => pool.query(text, params);
const connect = () => pool.connect();

module.exports = {
  pool,
  query,
  connect
};
