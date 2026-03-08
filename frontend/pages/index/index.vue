<template>
  <view class="home-page">
    <view class="hero">
      <view class="hero-content">
        <text class="hero-title">每日上上签</text>
        <text class="hero-subtitle">{{ todayLabel }}</text>
      </view>
      <view class="points-pill" @tap="goPage('/pages/points-recharge/index')">
        <text class="points-label">福缘</text>
        <text class="points-value">{{ fortunePoints }}</text>
      </view>
    </view>

    <view class="today-sign-card">
      <view class="card-header">
        <text class="card-title">今日签</text>
        <text class="card-meta">第{{ todaySign.sign_number }}签 · {{ todaySign.level }}</text>
      </view>
      <text class="sign-title">{{ todaySign.title }}</text>
      <text class="sign-poem">{{ todaySign.poem }}</text>
      <text class="sign-summary">{{ todaySign.summary }}</text>
    </view>

    <button class="draw-button" @tap="handleDraw">抽取今日灵签</button>

    <view class="stamp-section">
      <text class="stamp-title">印章菜单</text>
      <view class="stamp-grid">
        <view
          v-for="item in stampMenus"
          :key="item.path"
          class="stamp-item"
          @tap="goPage(item.path)"
        >
          <text class="stamp-name">{{ item.name }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import { trackEvent } from '../../utils/event';
import { API_BASE_URL } from '../../constants/api';

const TOKEN_KEY = 'token';
const DEVICE_ID_KEY = 'daily_fortune_device_id';
let hasTrackedAppOpen = false;

const fortunePoints = ref(0);
const todaySign = ref({
  sign_id: 1,
  sign_number: 1,
  level: '中平',
  title: '静心观势',
  poem: '云开月明心自定，守正徐行步步安。',
  summary: '先稳住节奏，明确优先级，今天会有小进展。'
});

const stampMenus = [
  { name: '图鉴', path: '/pages/collection/index' },
  { name: '日历', path: '/pages/calendar/index' },
  { name: 'AI解读', path: '/pages/ai-explain/index' },
  { name: '福缘中心', path: '/pages/points-recharge/index' }
];

const todayLabel = computed(() => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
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
        const message = (payload && payload.message) || '请求失败';
        reject(new Error(message));
      },
      fail: reject
    });
  });

const getOrCreateDeviceId = () => {
  const cached = uni.getStorageSync(DEVICE_ID_KEY);
  if (cached) return cached;

  const random = Math.random().toString(36).slice(2, 10);
  const deviceId = `df_${Date.now()}_${random}`;
  uni.setStorageSync(DEVICE_ID_KEY, deviceId);
  return deviceId;
};

const mapSignData = (data) => {
  const sign = data && data.sign ? data.sign : data;
  if (!sign) return;

  todaySign.value = {
    sign_id: sign.id || sign.sign_id || 1,
    sign_number: sign.sign_number || 1,
    level: sign.level || '中平',
    title: sign.title || '静心观势',
    poem: sign.poem || '云开月明心自定，守正徐行步步安。',
    summary: sign.summary || '先稳住节奏，明确优先级，今天会有小进展。'
  };
};

const ensureLogin = async () => {
  const token = uni.getStorageSync(TOKEN_KEY);
  if (token) return token;

  const deviceId = getOrCreateDeviceId();
  const data = await request({
    url: '/auth/login',
    method: 'POST',
    data: {
      device_id: deviceId,
      nickname: '灵签用户'
    }
  });

  if (data && data.token) {
    uni.setStorageSync(TOKEN_KEY, data.token);
  }

  if (data && data.user && Number.isInteger(Number(data.user.fortune_points))) {
    fortunePoints.value = Number(data.user.fortune_points);
  }

  return data ? data.token : '';
};

const loadTodaySign = async (token) => {
  const data = await request({
    url: '/fortune/today',
    token
  });
  mapSignData(data);
};

const loadFortunePoints = async (token) => {
  const data = await request({
    url: '/points',
    token
  });
  if (data && Number.isInteger(Number(data.fortune_points))) {
    fortunePoints.value = Number(data.fortune_points);
  }
};

const initHome = async () => {
  try {
    const token = await ensureLogin();
    if (!hasTrackedAppOpen) {
      hasTrackedAppOpen = true;
      trackEvent({
        event_name: 'app_open',
        event_data: {
          page: 'index'
        },
        token
      });
    }
    await Promise.all([loadTodaySign(token), loadFortunePoints(token)]);
  } catch (error) {
    if (!hasTrackedAppOpen) {
      hasTrackedAppOpen = true;
      trackEvent({
        event_name: 'app_open',
        event_data: {
          page: 'index',
          auth_failed: true
        }
      });
    }
    loadTodaySign('').catch(() => {});
  }
};

const goPage = (url) => {
  uni.navigateTo({ url });
};

const handleDraw = () => {
  uni.navigateTo({
    url: '/pages/draw/draw'
  });
};

onLoad(() => {
  initHome();
});

onShow(() => {
  initHome();
});
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  padding: 36rpx 28rpx 44rpx;
  font-family: "KaiTi", "STKaiti", "PingFang SC", "Microsoft YaHei", sans-serif;
  background:
    radial-gradient(circle at 10% 12%, #ffecd6 0, rgba(255, 236, 214, 0) 36%),
    radial-gradient(circle at 90% 2%, #f9d6bf 0, rgba(249, 214, 191, 0) 30%),
    linear-gradient(180deg, #fff6ea 0%, #f7e8d6 100%);
}

.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 30rpx;
}

.hero-content {
  display: flex;
  flex-direction: column;
}

.hero-title {
  font-size: 52rpx;
  font-weight: 700;
  color: #7f291e;
  letter-spacing: 2rpx;
}

.hero-subtitle {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #a66e49;
}

.points-pill {
  min-width: 190rpx;
  padding: 14rpx 18rpx;
  border-radius: 999rpx;
  border: 2rpx solid #bd6f45;
  background: rgba(255, 250, 243, 0.9);
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8rpx;
}

.points-label {
  font-size: 24rpx;
  color: #8c5534;
}

.points-value {
  font-size: 36rpx;
  font-weight: 700;
  color: #6e2119;
}

.today-sign-card {
  padding: 30rpx;
  border-radius: 24rpx;
  border: 2rpx solid #efcaa4;
  background: linear-gradient(160deg, #fffefb 0%, #fdf2e4 100%);
  box-shadow: 0 14rpx 34rpx rgba(133, 68, 30, 0.12);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #6f1f16;
}

.card-meta {
  font-size: 24rpx;
  color: #9d6344;
}

.sign-title {
  margin-top: 18rpx;
  display: block;
  font-size: 44rpx;
  font-weight: 700;
  color: #6a2018;
}

.sign-poem {
  margin-top: 20rpx;
  display: block;
  font-size: 30rpx;
  line-height: 1.7;
  color: #4f3325;
}

.sign-summary {
  margin-top: 18rpx;
  display: block;
  font-size: 27rpx;
  line-height: 1.7;
  color: #79563a;
}

.draw-button {
  margin-top: 34rpx;
  height: 94rpx;
  line-height: 94rpx;
  border-radius: 20rpx;
  border: none;
  color: #fff5ef;
  font-size: 32rpx;
  font-weight: 700;
  background: linear-gradient(90deg, #b2362f 0%, #8a231d 100%);
  box-shadow: 0 14rpx 26rpx rgba(122, 34, 29, 0.24);
}

.draw-button::after {
  border: none;
}

.stamp-section {
  margin-top: 42rpx;
  padding: 24rpx 20rpx;
}

.stamp-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #8a3a2f;
}

.stamp-grid {
  margin-top: 18rpx;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 24rpx 0;
}

.stamp-item {
  width: 48%;
  height: 170rpx;
  border-radius: 24rpx;
  border: 3rpx dashed #c2513d;
  background:
    linear-gradient(140deg, rgba(255, 247, 235, 0.9) 0%, rgba(255, 236, 214, 0.75) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-1.5deg);
}

.stamp-item:nth-child(2n) {
  transform: rotate(1.2deg);
}

.stamp-name {
  padding: 10rpx 20rpx;
  border: 2rpx solid #8b2a1f;
  color: #8b2a1f;
  border-radius: 10rpx;
  font-size: 30rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
}
</style>
