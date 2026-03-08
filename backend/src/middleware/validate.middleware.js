module.exports = (schema) => (req, res, next) => {
  if (!schema) return next();
  next();
};
