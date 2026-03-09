<template>
  <view class="page">
    <view class="profile-card">
      <view class="avatar">{{ avatarText }}</view>
      <view class="meta">
        <text class="nickname">{{ profile.nickname || '灵签用户' }}</text>
        <text class="sub">ID: {{ profile.id || '--' }}</text>
        <text class="sub">注册时间: {{ formatTs(profile.created_at) }}</text>
      </view>
    </view>

    <view class="points-card">
      <text class="points-label">福缘余额</text>
      <text class="points-value">{{ points }}</text>
      <button class="points-btn" @tap="goRecharge">去充值</button>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue';
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app';
import { API_BASE_URL } from '../../constants/api';

const TOKEN_KEY = 'token';
const DEVICE_ID_KEY = 'daily_fortune_device_id';

const profile = ref({
  id: null,
  nickname: '',
  avatar: '',
  created_at: 0
});
const points = ref(0);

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

const formatTs = (ts) => {
  const date = new Date(Number(ts) * 1000);
  if (Number.isNaN(date.getTime())) return '--';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const avatarText = computed(() => {
  const text = String(profile.value.nickname || '灵签用户').trim();
  return text ? text.slice(0, 1) : '签';
});

const loadProfile = async () => {
  try {
    const token = await ensureLogin();
    const [profileData, pointsData] = await Promise.all([
      request({ url: '/users/profile', token }),
      request({ url: '/points', token })
    ]);

    profile.value = {
      id: profileData.id,
      nickname: profileData.nickname || '',
      avatar: profileData.avatar || '',
      created_at: Number(profileData.created_at || 0)
    };

    points.value = Number(pointsData && pointsData.fortune_points ? pointsData.fortune_points : 0);
  } catch (error) {
    uni.showToast({
      title: error.message || '加载失败',
      icon: 'none'
    });
  } finally {
    uni.stopPullDownRefresh();
  }
};

const goRecharge = () => {
  uni.navigateTo({
    url: '/pages/points-recharge/index'
  });
};

onLoad(() => {
  loadProfile();
});

onPullDownRefresh(() => {
  loadProfile();
});
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 30rpx 24rpx 40rpx;
  box-sizing: border-box;
  font-family: "KaiTi", "STKaiti", "PingFang SC", "Microsoft YaHei", sans-serif;
  background: linear-gradient(180deg, #fff6ea 0%, #f5e6d2 100%);
}

.profile-card,
.points-card {
  padding: 24rpx;
  border-radius: 22rpx;
  border: 2rpx solid #e2bf8f;
  background: linear-gradient(170deg, #fffefb 0%, #fdf1e1 100%);
}

.profile-card {
  display: flex;
  align-items: center;
}

.avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #bb4032 0%, #8c261f 100%);
  color: #fff8ef;
  font-size: 44rpx;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.meta {
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
}

.nickname {
  font-size: 34rpx;
  color: #6f2118;
  font-weight: 700;
}

.sub {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #9a6743;
}

.points-card {
  margin-top: 20rpx;
}

.points-label {
  display: block;
  font-size: 26rpx;
  color: #8d5a36;
}

.points-value {
  margin-top: 8rpx;
  display: block;
  font-size: 56rpx;
  color: #6e2419;
  font-weight: 700;
}

.points-btn {
  margin-top: 18rpx;
  width: 220rpx;
  height: 72rpx;
  line-height: 72rpx;
  border: none;
  border-radius: 14rpx;
  font-size: 26rpx;
  color: #fff8ef;
  background: linear-gradient(90deg, #b2362f 0%, #8a231d 100%);
}

.points-btn::after {
  border: none;
}
</style>
