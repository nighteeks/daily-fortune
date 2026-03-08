const drawService = require('./draw.service');
const signService = require('./sign.service');

const getTodayFortune = async (userId) => {
  const draw = await drawService.getTodayActiveDraw(userId);
  if (draw) {
    return draw;
  }

  const sign = await signService.getDefaultSignRecord();

  return {
    draw_date: drawService.getDateKey(),
    sign: signService.mapSignPayload(sign),
    message: '今日尚未抽签，先领取你的第一签吧'
  };
};

module.exports = {
  getTodayFortune
};
