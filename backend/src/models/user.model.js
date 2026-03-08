exports.findByUsername = async (username) => {
  if (!username) return null;
  return { id: 1, username };
};

exports.findById = async (id) => {
  return { id: id || 1, username: 'guest', nickname: '灵签用户' };
};
