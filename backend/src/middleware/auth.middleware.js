const { verifyToken } = require('../utils/constants');

const optional = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) return next();

  try {
    req.user = verifyToken(token);
  } catch (error) {
    req.user = null;
  }

  next();
};

const required = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ code: 401, message: 'Unauthorized' });
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch (error) {
    return res.status(401).json({ code: 401, message: 'Invalid token' });
  }
};

module.exports = { optional, required };
