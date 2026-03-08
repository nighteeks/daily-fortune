exports.findTodayByUserId = async (userId) => {
  return {
    id: 1,
    userId: userId || 1,
    level: '上上签',
    keyword: '顺势而为',
    content: '今日宜稳中求进，先难后易。',
    date: new Date().toISOString().slice(0, 10)
  };
};
