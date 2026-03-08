const authService = require('../services/auth.service');
const { success } = require('./_helpers');

exports.login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body || {});
    success(res, result);
  } catch (error) {
    next(error);
  }
};
