<template>
  <view class="draw-page">
    <view class="bg-orb bg-orb-left" />
    <view class="bg-orb bg-orb-right" />

    <view v-if="stage !== 'revealed'" class="draw-stage">
      <text class="stage-title">签筒起势</text>
      <text class="stage-subtitle">{{ statusText }}</text>

      <view class="tube-wrap" :class="{ shaking: stage === 'shaking' }">
        <view class="tube-mouth" />
        <view class="tube-body">
          <view class="tube-pattern tube-pattern-top" />
          <view class="tube-pattern tube-pattern-bottom" />
          <view class="stick-wrap">
            <view
              class="fortune-stick"
              :class="{ extracting: stage === 'extracting' || stage === 'revealed' }"
            >
              <view class="stick-head" />
              <view class="stick-body" />
            </view>
          </view>
        </view>
      </view>

      <button
        v-if="stage === 'idle'"
        class="action-button"
        @tap="startDraw"
      >
        开始摇签
      </button>
    </view>

    <view v-else class="result-screen">
      <view class="result-card">
        <text class="result-brand">每日上上签</text>
        <text class="result-meta">第{{ resultSign.sign_number }}签 · {{ resultSign.level }}</text>
        <text class="result-title">{{ resultSign.title }}</text>
        <text class="result-poem">{{ resultSign.poem }}</text>
        <text class="result-summary">解读：{{ resultSign.summary }}</text>
      </view>

      <view class="result-actions">
        <button class="result-button primary" @tap="backHome">返回首页</button>
        <button class="result-button ghost" @tap="startDraw">再摇一次</button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue';
import { onLoad, onUnload } from '@dcloudio/uni-app';
import { API_BASE_URL } from '../../constants/api';

const TOKEN_KEY = 'token';
const DEVICE_ID_KEY = 'daily_fortune_device_id';

const stage = ref('idle');
const resultSign = ref({
  sign_id: 1,
  sign_number: 1,
  level: '中平',
  title: '静心观势',
  poem: '云开月明心自定，守正徐行步步安。',
  summary: '先稳住节奏，明确优先级，今天会有小进展。'
});

const timers = [];

const statusText = computed(() => {
  if (stage.value === 'idle') return '凝神静气，准备抽签';
  if (stage.value === 'shaking') return '签筒摇动中...';
  if (stage.value === 'extracting') return '灵签抽出中...';
  return '今日签已揭晓';
});

const request = ({ url, method = 'GET', data, token }) =>
  new Promise((resolve, reject) => {
    uni.request({
      url: `${API_BASE_URL}${url}`,
      method,
      data,
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success: (res) => {
        const payload = res && res.data;
        if (payload && payload.code === 0) {
          resolve(payload.data);
          return;
        }
        reject(new Error((payload && payload.message) || '请求失败'));
      },
      fail: reject
    });
  });

const sleep = (ms) =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timers.push(timer);
  });

const clearTimers = () => {
  while (timers.length) {
    clearTimeout(timers.pop());
  }
};

const getOrCreateDeviceId = () => {
  const cached = uni.getStorageSync(DEVICE_ID_KEY);
  if (cached) return cached;

  const random = Math.random().toString(36).slice(2, 10);
  const deviceId = `df_${Date.now()}_${random}`;
  uni.setStorageSync(DEVICE_ID_KEY, deviceId);
  return deviceId;
};

const ensureLogin = async () => {
  const token = uni.getStorageSync(TOKEN_KEY);
  if (token) return token;

  const data = await request({
    url: '/auth/login',
    method: 'POST',
    data: {
      device_id: getOrCreateDeviceId(),
      nickname: '灵签用户'
    }
  });

  if (data && data.token) {
    uni.setStorageSync(TOKEN_KEY, data.token);
    return data.token;
  }

  return '';
};

const normalizeSign = (payload) => {
  const sign = payload && payload.sign ? payload.sign : payload;
  if (!sign) return null;

  return {
    sign_id: Number(sign.id || sign.sign_id || 1),
    sign_number: Number(sign.sign_number || 1),
    level: sign.level || '中平',
    title: sign.title || '静心观势',
    poem: sign.poem || '云开月明心自定，守正徐行步步安。',
    summary: sign.summary || '先稳住节奏，明确优先级，今天会有小进展。'
  };
};

const fallbackSign = () => {
  const seed = [
    {
      sign_id: 3,
      sign_number: 3,
      level: '中平',
      title: '山路迂回',
      poem: '弯路虽长终有尽，保持脚力自通达。',
      summary: '当下重在积累，稳住节奏更关键。'
    },
    {
      sign_id: 6,
      sign_number: 6,
      level: '上上',
      title: '金风送喜',
      poem: '佳音忽自远方来，家门今日喜气开。',
      summary: '适合推进关键事项，保持主动沟通。'
    },
    {
      sign_id: 9,
      sign_number: 9,
      level: '中吉',
      title: '水面生明',
      poem: '微波不动映天光，守得云开见月明。',
      summary: '耐心和稳定会带来可见进展。'
    }
  ];
  return seed[Math.floor(Math.random() * seed.length)];
};

const runDrawRequest = async () => {
  try {
    const token = await ensureLogin();
    const drawData = await request({
      url: '/draw',
      method: 'POST',
      token,
      data: {
        system_id: 1,
        type: 'daily'
      }
    });

    const normalized = normalizeSign(drawData);
    if (normalized) return normalized;
  } catch (error) {
    try {
      const todayData = await request({ url: '/fortune/today' });
      const normalized = normalizeSign(todayData);
      if (normalized) {
        uni.showToast({
          title: '已展示今日签',
          icon: 'none'
        });
        return normalized;
      }
    } catch (fallbackError) {
      // Use local fallback if both API calls fail.
    }
  }

  uni.showToast({
    title: '网络波动，已展示示例签',
    icon: 'none'
  });
  return fallbackSign();
};

const startDraw = async () => {
  if (stage.value === 'shaking' || stage.value === 'extracting') {
    return;
  }

  stage.value = 'shaking';

  const signPromise = runDrawRequest();
  await sleep(2000);

  const signFromRace = await Promise.race([
    signPromise.catch(() => null),
    sleep(120).then(() => null)
  ]);

  resultSign.value = signFromRace || fallbackSign();
  stage.value = 'extracting';

  await sleep(520);
  signPromise
    .then((latestSign) => {
      if (latestSign) {
        resultSign.value = latestSign;
      }
    })
    .catch(() => {});
  stage.value = 'revealed';
};

const backHome = () => {
  uni.reLaunch({
    url: '/pages/index/index'
  });
};

onLoad(() => {
  startDraw();
});

onUnload(() => {
  clearTimers();
});
</script>

<style scoped>
.draw-page {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  background: linear-gradient(180deg, #f9e7c8 0%, #eed1a1 100%);
  font-family: "KaiTi", "STKaiti", "PingFang SC", "Microsoft YaHei", sans-serif;
}

.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(6rpx);
}

.bg-orb-left {
  width: 380rpx;
  height: 380rpx;
  left: -120rpx;
  top: 120rpx;
  background: rgba(176, 40, 35, 0.14);
}

.bg-orb-right {
  width: 420rpx;
  height: 420rpx;
  right: -150rpx;
  bottom: 100rpx;
  background: rgba(132, 58, 20, 0.16);
}

.draw-stage {
  position: relative;
  z-index: 2;
  min-height: 100vh;
  padding: 120rpx 52rpx 88rpx;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stage-title {
  font-size: 58rpx;
  font-weight: 700;
  color: #7a271f;
  letter-spacing: 2rpx;
}

.stage-subtitle {
  margin-top: 14rpx;
  font-size: 28rpx;
  color: #975b38;
}

.tube-wrap {
  margin-top: 92rpx;
  width: 360rpx;
  transform-origin: center bottom;
}

.tube-wrap.shaking {
  animation: tube-shake 0.22s ease-in-out infinite;
}

.tube-mouth {
  height: 46rpx;
  border-radius: 100rpx;
  background: linear-gradient(180deg, #c74435 0%, #8a221d 100%);
  border: 4rpx solid #742017;
}

.tube-body {
  margin: -10rpx auto 0;
  width: 300rpx;
  height: 460rpx;
  border-radius: 0 0 140rpx 140rpx;
  background: linear-gradient(180deg, #be3a31 0%, #7f241d 100%);
  border: 4rpx solid #6c1c16;
  position: relative;
  overflow: hidden;
}

.tube-pattern {
  position: absolute;
  left: 40rpx;
  right: 40rpx;
  height: 26rpx;
  border-radius: 999rpx;
  background: rgba(244, 214, 157, 0.7);
}

.tube-pattern-top {
  top: 64rpx;
}

.tube-pattern-bottom {
  bottom: 88rpx;
}

.stick-wrap {
  position: absolute;
  left: 0;
  right: 0;
  top: 10rpx;
  display: flex;
  justify-content: center;
}

.fortune-stick {
  transform: translateY(280rpx);
  transition: transform 520ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.fortune-stick.extracting {
  transform: translateY(-24rpx);
}

.stick-head {
  width: 22rpx;
  height: 22rpx;
  border-radius: 50%;
  margin: 0 auto;
  background: #f8e0b8;
  border: 2rpx solid #8b5f2b;
}

.stick-body {
  width: 14rpx;
  height: 290rpx;
  margin: -2rpx auto 0;
  border-radius: 10rpx;
  background: linear-gradient(180deg, #deb578 0%, #be8a47 100%);
}

.action-button {
  margin-top: 88rpx;
  width: 88%;
  height: 92rpx;
  line-height: 92rpx;
  border-radius: 20rpx;
  border: none;
  color: #fff8ef;
  font-size: 32rpx;
  font-weight: 700;
  background: linear-gradient(90deg, #aa3028 0%, #7f1f1a 100%);
  box-shadow: 0 16rpx 30rpx rgba(121, 33, 27, 0.25);
}

.action-button::after {
  border: none;
}

.result-screen {
  position: relative;
  z-index: 3;
  min-height: 100vh;
  padding: 54rpx 30rpx 40rpx;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  animation: screen-fade-in 280ms ease-out;
}

.result-card {
  flex: 1;
  padding: 58rpx 44rpx;
  border-radius: 34rpx;
  background: linear-gradient(180deg, #fffbf4 0%, #f7ebd8 100%);
  border: 3rpx solid #d7b477;
  box-shadow: 0 18rpx 42rpx rgba(105, 59, 27, 0.2);
  display: flex;
  flex-direction: column;
}

.result-brand {
  text-align: center;
  font-size: 44rpx;
  font-weight: 700;
  color: #7f251d;
}

.result-meta {
  margin-top: 14rpx;
  text-align: center;
  font-size: 26rpx;
  color: #99653b;
}

.result-title {
  margin-top: 40rpx;
  text-align: center;
  font-size: 62rpx;
  font-weight: 700;
  color: #692019;
}

.result-poem {
  margin-top: 48rpx;
  font-size: 34rpx;
  line-height: 1.9;
  color: #4d3424;
  white-space: pre-wrap;
}

.result-summary {
  margin-top: 32rpx;
  font-size: 29rpx;
  line-height: 1.8;
  color: #735033;
}

.result-actions {
  margin-top: 30rpx;
  display: flex;
  gap: 18rpx;
}

.result-button {
  flex: 1;
  height: 88rpx;
  line-height: 88rpx;
  border-radius: 18rpx;
  font-size: 30rpx;
  font-weight: 700;
}

.result-button::after {
  border: none;
}

.result-button.primary {
  border: none;
  color: #fff6ef;
  background: linear-gradient(90deg, #a22e27 0%, #7c1d18 100%);
}

.result-button.ghost {
  border: 2rpx solid #9d3e31;
  color: #8d352a;
  background: rgba(255, 246, 232, 0.86);
}

@keyframes tube-shake {
  0% {
    transform: rotate(-4deg) translateX(-4rpx);
  }
  50% {
    transform: rotate(4deg) translateX(4rpx);
  }
  100% {
    transform: rotate(-4deg) translateX(-4rpx);
  }
}

@keyframes screen-fade-in {
  from {
    opacity: 0;
    transform: translateY(24rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
