const { drawSign } = require('../services/draw-algorithm.service');

const DRAW_TYPES = Object.freeze({
  DAILY: 'daily',
  PAID: 'paid',
  RESIGN: 'resign'
});

const COSTS = Object.freeze({
  PAID_DRAW: 88,
  RESIGN_DRAW: 50
});

const AI_TYPE_ALIASES = Object.freeze({
  '\u7efc\u5408': 'overall',
  '\u4e8b\u4e1a': 'career',
  '\u611f\u60c5': 'love',
  '\u5b66\u4e1a': 'study',
  overall: 'overall',
  career: 'career',
  love: 'love',
  study: 'study'
});

const nowTs = () => Math.floor(Date.now() / 1000);

const getDateKey = (input = new Date()) => {
  const date = new Date(input);
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isDateKey = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
const isMonthKey = (value) => /^\d{4}-\d{2}$/.test(String(value || ''));

const normalizeAiType = (value) => {
  const raw = String(value || '\u7efc\u5408').trim().toLowerCase();
  return AI_TYPE_ALIASES[raw] || null;
};

const signSystems = [
  {
    id: 1,
    name: '\u89c2\u97f3\u7075\u7b7e',
    total_signs: 100,
    description: 'MVP \u9636\u6bb5\u4e0a\u7ebf\u7b7e\u7cfb',
    created_at: nowTs()
  }
];

const signLevels = [
  { id: 1, system_id: 1, name: '\u4e0a\u4e0a', rank: 1, weight: 12 },
  { id: 2, system_id: 1, name: '\u4e2d\u5409', rank: 2, weight: 30 },
  { id: 3, system_id: 1, name: '\u4e2d\u5e73', rank: 3, weight: 38 },
  { id: 4, system_id: 1, name: '\u4e0b\u4e0b', rank: 4, weight: 20 }
];

const seedSigns = [
  {
    sign_number: 1,
    level_name: '\u4e0a\u4e0a',
    title: '\u66a5\u96ea\u521d\u6674',
    poem: '\u62e8\u4e91\u89c1\u65e5\u6b63\u5f53\u65f6\uff0c\u767e\u4e8b\u9022\u6625\u53ef\u81ea\u77e5\u3002',
    summary: '\u8fd1\u671f\u8fd0\u52bf\u56de\u5347\uff0c\u5b9c\u7a33\u4e2d\u6c42\u8fdb\u3002'
  },
  {
    sign_number: 2,
    level_name: '\u4e2d\u5409',
    title: '\u5c0f\u6865\u6d41\u6c34',
    poem: '\u6e05\u98ce\u5f90\u6765\u5fc3\u81ea\u5b89\uff0c\u6daa\u8fdb\u4e0d\u4e89\u4ea6\u6210\u4e8b\u3002',
    summary: '\u987a\u5176\u81ea\u7136\uff0c\u8010\u5fc3\u7b49\u5f85\u8282\u594f\u3002'
  },
  {
    sign_number: 3,
    level_name: '\u4e2d\u5e73',
    title: '\u5c71\u8def\u8fc2\u56de',
    poem: '\u5f2f\u8def\u867d\u957f\u7ec8\u6709\u5c3d\uff0c\u4fdd\u6301\u811a\u529b\u81ea\u901a\u8fbe\u3002',
    summary: '\u73b0\u9636\u6bb5\u5148\u79ef\u7d2f\uff0c\u6b65\u4f10\u4e0d\u5fc5\u8fc7\u5feb\u3002'
  },
  {
    sign_number: 4,
    level_name: '\u4e0b\u4e0b',
    title: '\u5bc2\u591c\u5b88\u706f',
    poem: '\u9ed1\u591c\u884c\u821f\u9700\u7cfb\u7f06\uff0c\u4fdd\u5b88\u672c\u5fc3\u5f85\u5929\u660e\u3002',
    summary: '\u8fd1\u671f\u91cd\u5728\u98ce\u9669\u63a7\u5236\uff0c\u5148\u5b88\u540e\u653b\u3002'
  },
  {
    sign_number: 5,
    level_name: '\u4e2d\u5409',
    title: '\u6625\u82d7\u5f85\u96e8',
    poem: '\u4e00\u6ef4\u7518\u9716\u6da6\u65b0\u82bd\uff0c\u5f85\u65f6\u800c\u53d1\u4e0d\u5fc5\u50ac\u3002',
    summary: '\u673a\u4f1a\u5728\u916c\u917f\uff0c\u5148\u505a\u51c6\u5907\u5de5\u4f5c\u3002'
  },
  {
    sign_number: 6,
    level_name: '\u4e0a\u4e0a',
    title: '\u91d1\u98ce\u9001\u559c',
    poem: '\u4f73\u97f3\u5ffd\u81ea\u8fdc\u65b9\u6765\uff0c\u5bb6\u95e8\u4eca\u65e5\u559c\u6c14\u5f00\u3002',
    summary: '\u8fd1\u671f\u5bb9\u6613\u6536\u5230\u597d\u6d88\u606f\uff0c\u9002\u5408\u63a8\u8fdb\u5173\u952e\u4e8b\u9879\u3002'
  },
  {
    sign_number: 7,
    level_name: '\u4e2d\u5e73',
    title: '\u6e21\u53e3\u89c2\u6f6e',
    poem: '\u671d\u8d77\u66ae\u843d\u7686\u6709\u5e8f\uff0c\u8fdb\u9000\u4e4b\u95f4\u89c1\u771f\u7ae0\u3002',
    summary: '\u7ef4\u6301\u89c2\u5bdf\u4e0e\u8c03\u6574\uff0c\u907f\u514d\u51b2\u52a8\u51b3\u7b56\u3002'
  },
  {
    sign_number: 8,
    level_name: '\u4e0b\u4e0b',
    title: '\u98ce\u96e8\u672a\u6b47',
    poem: '\u8fde\u65e5\u98ce\u96e8\u969c\u524d\u7a0b\uff0c\u7f13\u6b65\u800c\u884c\u53ef\u51cf\u635f\u3002',
    summary: '\u9002\u5408\u964d\u4f4e\u9884\u671f\uff0c\u628a\u7cbe\u529b\u653e\u5728\u786e\u5b9a\u6027\u4e0a\u3002'
  },
  {
    sign_number: 9,
    level_name: '\u4e2d\u5409',
    title: '\u6c34\u9762\u751f\u660e',
    poem: '\u5fae\u6ce2\u4e0d\u52a8\u6620\u5929\u5149\uff0c\u5b88\u5f97\u4e91\u5f00\u89c1\u6708\u660e\u3002',
    summary: '\u4fdd\u6301\u7a33\u5b9a\u5fc3\u6001\uff0c\u5f88\u5feb\u4f1a\u770b\u5230\u8fdb\u5c55\u3002'
  },
  {
    sign_number: 10,
    level_name: '\u4e2d\u5e73',
    title: '\u5355\u9a91\u8fc7\u6865',
    poem: '\u6865\u7a84\u4eba\u591a\u5b9c\u8ba9\u6b65\uff0c\u4e00\u9000\u53ef\u4fdd\u4e07\u4e8b\u5e73\u3002',
    summary: '\u5148\u534f\u8c03\u518d\u63a8\u8fdb\uff0c\u4eba\u9645\u5c42\u9762\u5c24\u9700\u6ce8\u610f\u3002'
  },
  {
    sign_number: 11,
    level_name: '\u4e2d\u5409',
    title: '\u677e\u95f4\u95fb\u949f',
    poem: '\u8fdc\u949f\u5165\u8033\u5fc3\u795e\u5b9a\uff0c\u6b63\u5ff5\u6240\u5411\u4e8b\u81ea\u6210\u3002',
    summary: '\u805a\u7126\u4e3b\u7ebf\u76ee\u6807\uff0c\u6548\u7387\u4f1a\u660e\u663e\u63d0\u5347\u3002'
  },
  {
    sign_number: 12,
    level_name: '\u4e0b\u4e0b',
    title: '\u77f3\u8def\u96be\u884c',
    poem: '\u5c71\u9ad8\u8def\u9661\u52ff\u6025\u8d70\uff0c\u82e5\u8981\u5b89\u5168\u5148\u5b9a\u5fc3\u3002',
    summary: '\u8bf8\u4e8b\u4ece\u7b80\uff0c\u907f\u514d\u8fc7\u5ea6\u627f\u8bfa\u3002'
  }
];

const signs = seedSigns.map((item, index) => {
  const level = signLevels.find((entry) => entry.name === item.level_name);

  return {
    id: index + 1,
    system_id: 1,
    level_id: level ? level.id : 3,
    sign_number: item.sign_number,
    title: item.title,
    poem: item.poem,
    summary: item.summary,
    image_url: `https://example.com/signs/guanyin-${String(item.sign_number).padStart(3, '0')}.jpg`,
    created_at: nowTs()
  };
});

const state = {
  users: [],
  user_draw: [],
  user_sign_collection: [],
  fortune_log: [],
  ai_explanation_cache: [],
  event_log: []
};

const counters = {
  user: 1,
  draw: 1,
  collection: 1,
  fortuneLog: 1,
  aiCache: 1,
  eventLog: 1
};

const getUserById = (userId) => state.users.find((item) => item.id === Number(userId)) || null;

const listSignSystems = () => signSystems.slice();

const listSignsBySystem = (systemId) => signs.filter((item) => item.system_id === Number(systemId));

const getSignById = (signId) => signs.find((item) => item.id === Number(signId)) || null;

const getLevelById = (levelId) => signLevels.find((item) => item.id === Number(levelId)) || null;

const createOrLoginUser = ({ openid, device_id, nickname, avatar }) => {
  let user = state.users.find(
    (item) => (openid && item.openid === openid) || (device_id && item.device_id === device_id)
  );

  if (!user) {
    user = {
      id: counters.user++,
      openid: openid || null,
      device_id: device_id || null,
      nickname: nickname || `\u7075\u7b7e\u7528\u6237${counters.user - 1}`,
      avatar: avatar || '',
      fortune_points: 200,
      created_at: nowTs()
    };
    state.users.push(user);
  } else {
    if (nickname) user.nickname = nickname;
    if (avatar) user.avatar = avatar;
    if (openid && !user.openid) user.openid = openid;
    if (device_id && !user.device_id) user.device_id = device_id;
  }

  addFortuneLog({
    user_id: user.id,
    amount: 20,
    type: 'login',
    description: '\u6bcf\u65e5\u767b\u5f55\u5956\u52b1'
  });
  user.fortune_points += 20;

  return user;
};

const addFortuneLog = ({ user_id, amount, type, description }) => {
  const entry = {
    id: counters.fortuneLog++,
    user_id,
    amount,
    type,
    description,
    created_at: nowTs()
  };
  state.fortune_log.push(entry);
  return entry;
};

const adjustUserPoints = ({ user_id, amount, type, description }) => {
  const user = getUserById(user_id);
  if (!user) return null;
  if (user.fortune_points + amount < 0) return null;

  user.fortune_points += amount;
  addFortuneLog({ user_id, amount, type, description });
  return user.fortune_points;
};

const getFortuneLogsByUser = (userId) =>
  state.fortune_log
    .filter((item) => item.user_id === Number(userId))
    .sort((a, b) => b.created_at - a.created_at);

const getRecentSignIdSet = ({ user_id, system_id, limit = 7 }) => {
  const recent = state.user_draw
    .filter(
      (item) =>
        item.user_id === Number(user_id) &&
        item.system_id === Number(system_id)
    )
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, limit);

  return new Set(recent.map((item) => item.sign_id));
};

const getUserCollectionSet = (userId) =>
  new Set(
    state.user_sign_collection
      .filter((item) => item.user_id === Number(userId))
      .map((item) => item.sign_id)
  );

const hasCollectedSign = ({ user_id, sign_id }) =>
  state.user_sign_collection.some(
    (item) => item.user_id === Number(user_id) && item.sign_id === Number(sign_id)
  );

const isFirstLogin = (user_id) => {
  const loginCount = state.fortune_log.filter(
    (item) => item.user_id === Number(user_id) && item.type === 'login'
  ).length;

  const hasAnyDraw = state.user_draw.some((item) => item.user_id === Number(user_id));
  return loginCount === 1 && !hasAnyDraw;
};

const pickSignForDraw = async ({ user_id, system_id }) =>
  drawSign(user_id, system_id, {
    getLevelsBySystem: async (targetSystemId) =>
      signLevels.filter((item) => item.system_id === Number(targetSystemId)),
    getLevelByName: async (targetSystemId, name) =>
      signLevels.find(
        (item) => item.system_id === Number(targetSystemId) && item.name === String(name)
      ) || null,
    getSignsBySystemAndLevel: async (targetSystemId, levelId) =>
      signs.filter(
        (item) =>
          item.system_id === Number(targetSystemId) &&
          item.level_id === Number(levelId)
      ),
    getSignsBySystem: async (targetSystemId) =>
      signs.filter((item) => item.system_id === Number(targetSystemId)),
    getRecentDrawSignIds: async (targetUserId, targetSystemId, limit) =>
      Array.from(
        getRecentSignIdSet({
          user_id: targetUserId,
          system_id: targetSystemId,
          limit
        })
      ),
    getCollectedSignIds: async (targetUserId) =>
      Array.from(getUserCollectionSet(targetUserId)),
    isFirstLogin: async (targetUserId) => isFirstLogin(targetUserId)
  });

const addCollection = ({ user_id, sign_id }) => {
  const exists = state.user_sign_collection.find(
    (item) => item.user_id === Number(user_id) && item.sign_id === Number(sign_id)
  );
  if (exists) return exists;

  const row = {
    id: counters.collection++,
    user_id: Number(user_id),
    sign_id: Number(sign_id),
    obtained_at: nowTs()
  };
  state.user_sign_collection.push(row);
  return row;
};

const createDraw = async ({ user_id, system_id, draw_type, draw_date }) => {
  const sign = await pickSignForDraw({ user_id, system_id });
  if (!sign) return null;
  const isNew = !hasCollectedSign({ user_id, sign_id: sign.id });

  const row = {
    id: counters.draw++,
    user_id: Number(user_id),
    system_id: Number(system_id),
    sign_id: sign.id,
    draw_date,
    draw_type,
    replaced: false,
    is_new: isNew,
    created_at: nowTs()
  };

  state.user_draw.push(row);
  addCollection({ user_id, sign_id: sign.id });
  return row;
};

const markDrawReplaced = (drawId) => {
  const draw = state.user_draw.find((item) => item.id === Number(drawId));
  if (!draw) return null;
  draw.replaced = true;
  return draw;
};

const getActiveDrawByDate = ({ user_id, draw_date }) => {
  const candidates = state.user_draw
    .filter(
      (item) =>
        item.user_id === Number(user_id) &&
        item.draw_date === draw_date &&
        item.replaced === false &&
        item.draw_type !== DRAW_TYPES.RESIGN
    )
    .sort((a, b) => b.created_at - a.created_at);
  return candidates[0] || null;
};

const hasAnyDrawOnDate = ({ user_id, draw_date }) =>
  !!state.user_draw.find(
    (item) => item.user_id === Number(user_id) && item.draw_date === draw_date && item.replaced === false
  );

const toSignView = (sign) => {
  if (!sign) return null;
  const level = getLevelById(sign.level_id);
  return {
    ...sign,
    level: level ? level.name : null
  };
};

const toDrawView = (draw) => {
  if (!draw) return null;
  const system = signSystems.find((item) => item.id === draw.system_id);
  const sign = getSignById(draw.sign_id);
  return {
    ...draw,
    system_name: system ? system.name : null,
    sign: toSignView(sign)
  };
};

const getCalendarByUser = ({ user_id, month }) => {
  let draws = state.user_draw.filter((item) => item.user_id === Number(user_id) && item.replaced === false);
  if (month) {
    draws = draws.filter((item) => item.draw_date.startsWith(month));
  }

  return draws
    .sort((a, b) => {
      if (a.draw_date === b.draw_date) return b.created_at - a.created_at;
      return a.draw_date < b.draw_date ? 1 : -1;
    })
    .map((item) => toDrawView(item));
};

const getCollectionByUser = ({ user_id, system_id }) => {
  const userId = Number(user_id);
  const systemId = Number(system_id);
  const pool = listSignsBySystem(systemId).sort((a, b) => a.sign_number - b.sign_number);
  const collectionRows = state.user_sign_collection.filter((item) => item.user_id === userId);
  const obtainedAtBySignId = new Map(collectionRows.map((item) => [item.sign_id, item.obtained_at]));

  const collected_signs = [];
  const uncollected_signs = [];

  for (const sign of pool) {
    const signView = toSignView(sign);
    if (obtainedAtBySignId.has(sign.id)) {
      collected_signs.push({
        ...signView,
        obtained_at: obtainedAtBySignId.get(sign.id)
      });
    } else {
      uncollected_signs.push(signView);
    }
  }

  const totalSigns = pool.length;
  const collectedCount = collected_signs.length;
  const uncollectedCount = uncollected_signs.length;
  const progressPercent = totalSigns ? Number(((collectedCount / totalSigns) * 100).toFixed(2)) : 0;

  const items = pool.map((sign) => ({
    ...toSignView(sign),
    obtained: obtainedAtBySignId.has(sign.id)
  }));

  return {
    system_id: systemId,
    collected_signs,
    uncollected_signs,
    collection_progress: {
      total_signs: totalSigns,
      collected_count: collectedCount,
      uncollected_count: uncollectedCount,
      progress_percent: progressPercent
    },
    total_count: totalSigns,
    obtained_count: collectedCount,
    progress: progressPercent,
    items
  };
};

const getAiCache = ({ sign_id, type }) =>
  state.ai_explanation_cache.find((item) => item.sign_id === Number(sign_id) && item.type === type) || null;

const saveAiCache = ({ sign_id, type, content, model }) => {
  const row = {
    id: counters.aiCache++,
    sign_id: Number(sign_id),
    type,
    content,
    model,
    created_at: nowTs()
  };
  state.ai_explanation_cache.push(row);
  return row;
};

const buildAiExplanation = ({ sign, type }) => {
  const typeTextMap = {
    overall: '\u7efc\u5408',
    career: '\u4e8b\u4e1a',
    love: '\u611f\u60c5',
    study: '\u5b66\u4e1a'
  };
  const focus = typeTextMap[type] || '\u7efc\u5408';

  return `\u300a${sign.title}\u300b\u7684\u7b7e\u610f\u63d0\u793a\u4f60\u8fd1\u671f\u4ee5\u300c\u7a33\u300d\u4e3a\u5148\u3002${sign.summary}\u5728${focus}\u65b9\u5411\uff0c\u5efa\u8bae\u5148\u68b3\u7406\u76ee\u6807\u548c\u8fb9\u754c\uff0c\u62c6\u6210\u53ef\u6267\u884c\u7684\u5c0f\u6b65\u9aa4\u3002\u9047\u5230\u53cd\u590d\u65f6\u4fdd\u6301\u8282\u594f\uff0c\u4e0d\u505a\u7edd\u5bf9\u5316\u5224\u65ad\uff0c\u4f60\u4f1a\u5728\u7d2f\u79ef\u4e2d\u770b\u5230\u8f6c\u673a\u3002`;
};

const createEventLog = ({ user_id, event_name, event_data, platform }) => {
  const row = {
    id: counters.eventLog++,
    user_id: user_id ? Number(user_id) : null,
    event_name,
    event_data: event_data || {},
    platform: platform || 'unknown',
    created_at: nowTs()
  };
  state.event_log.push(row);
  return row;
};

module.exports = {
  COSTS,
  DRAW_TYPES,
  normalizeAiType,
  isDateKey,
  isMonthKey,
  getDateKey,
  getUserById,
  createOrLoginUser,
  adjustUserPoints,
  getFortuneLogsByUser,
  hasCollectedSign,
  listSignSystems,
  listSignsBySystem,
  getSignById,
  getLevelById,
  createDraw,
  markDrawReplaced,
  getActiveDrawByDate,
  hasAnyDrawOnDate,
  toDrawView,
  getCalendarByUser,
  getCollectionByUser,
  getAiCache,
  saveAiCache,
  buildAiExplanation,
  createEventLog
};
