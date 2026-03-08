const userModel = require('../models/user.model');

exports.getProfile = async (userId) => {
  return userModel.findById(userId || 1);
};
