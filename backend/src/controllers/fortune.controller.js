const fortuneService = require('../services/fortune.service');
const { success } = require('./_helpers');

exports.getTodayFortune = async (req, res, next) => {
  try {
    const userId = Number(req.user && req.user.id);
    const data = await fortuneService.getTodayFortune(userId);
    success(res, data);
  } catch (error) {
    next(error);
  }
};
