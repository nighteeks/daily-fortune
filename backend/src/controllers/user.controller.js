const userRepository = require('../repositories/user.repository');
const { success, httpError } = require('./_helpers');

exports.getProfile = async (req, res, next) => {
  try {
    const userId = Number(req.user && req.user.id);
    if (!Number.isInteger(userId) || userId <= 0) throw httpError(401, 'Unauthorized');

    const user = await userRepository.findById(userId);
    if (!user) throw httpError(404, '用户不存在');

    success(res, user);
  } catch (error) {
    next(error);
  }
};
