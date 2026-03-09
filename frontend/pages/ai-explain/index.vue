<template>
  <view class="page">
    <view class="header">
      <text class="title">AI解读中心</text>
      <text class="subtitle">围绕当日灵签，查看不同维度建议</text>
    </view>

    <view class="sign-card">
      <text class="sign-meta">第{{ sign.sign_number }}签 · {{ sign.level }}</text>
      <text class="sign-title">{{ sign.title }}</text>
      <text class="sign-summary">{{ sign.summary }}</text>
    </view>

    <view class="type-row">
      <view
        v-for="item in typeOptions"
        :key="item.value"
        class="type-pill"
        :class="{ active: selectedType === item.value }"
        @tap="changeType(item.value)"
      >
        {{ item.label }}
      </view>
    </view>

    <view class="content-card">
      <text class="content-title">{{ selectedType }}解读</text>
      <text v-if="loading" class="loading">AI 解读生成中...</text>
      <text v-else class="content">{{ aiContent }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { API_BASE_URL } from '../../constants/api';

const TOKEN_KEY = 'token';
const DEVICE_ID_KEY = 'daily_fortune_device_id';

const typeOptions = [
  { label: '综合', value: '综合' },
  { label: '事业', value: '事业' },
  { label: '感情', value: '感情' },
  { label: '学业', value: '学业' }
];

const selectedType = ref('综合');
const loading = ref(false);
const aiContent = ref('');
const sign = ref({
  sign_id: 1,
  sign_number: 1,
  level: '中平',
  title: '静心观势',
  summary: '先稳住节奏，明确优先级，今天会有小进展。'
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

const mapSign = (raw) => {
  if (!raw) return;

  sign.value = {
    sign_id: Number(raw.sign_id || raw.id || sign.value.sign_id),
    sign_number: Number(raw.sign_number || sign.value.sign_number),
    level: raw.level || sign.value.level,
    title: raw.title || sign.value.title,
    summary: raw.summary || sign.value.summary
  };
};

const loadSign = async (options = {}) => {
  const token = await ensureLogin();
  const signId = Number(options.sign_id || options.id);

  if (Number.isInteger(signId) && signId > 0) {
    const data = await request({ url: `/sign/${signId}` });
    mapSign(data);
    return;
  }

  const fortune = await request({
    url: '/fortune/today',
    token
  });

  if (fortune && fortune.sign) {
    mapSign(fortune.sign);
  }
};

const loadAi = async () => {
  loading.value = true;
  try {
    const token = await ensureLogin();
    const data = await request({
      url: '/ai/explain',
      method: 'POST',
      token,
      data: {
        sign_id: sign.value.sign_id,
        type: selectedType.value
      }
    });

    aiContent.value = data && data.content
      ? data.content
      : '当前暂无可用解读，请稍后重试。';
  } catch (error) {
    aiContent.value = '当前暂无可用解读，请稍后重试。';
  } finally {
    loading.value = false;
  }
};

const changeType = (value) => {
  if (selectedType.value === value) return;
  selectedType.value = value;
  loadAi();
};

onLoad(async (options) => {
  try {
    await loadSign(options || {});
    await loadAi();
  } catch (error) {
    aiContent.value = '加载失败，请检查网络后重试。';
  }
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

.header {
  margin-bottom: 20rpx;
}

.title {
  display: block;
  font-size: 44rpx;
  font-weight: 700;
  color: #77271e;
}

.subtitle {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #9c6643;
}

.sign-card,
.content-card {
  padding: 24rpx;
  border-radius: 22rpx;
  border: 2rpx solid #e3bf8f;
  background: linear-gradient(170deg, #fffefb 0%, #fdf1e1 100%);
}

.sign-meta {
  font-size: 24rpx;
  color: #985f3c;
}

.sign-title {
  margin-top: 12rpx;
  display: block;
  font-size: 42rpx;
  color: #6f2118;
  font-weight: 700;
}

.sign-summary {
  margin-top: 12rpx;
  display: block;
  font-size: 26rpx;
  line-height: 1.6;
  color: #6e4a30;
}

.type-row {
  margin-top: 20rpx;
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.type-pill {
  padding: 10rpx 22rpx;
  border-radius: 999rpx;
  border: 2rpx solid #c88758;
  color: #8d4a28;
  background: rgba(255, 249, 240, 0.86);
  font-size: 24rpx;
}

.type-pill.active {
  color: #fff8ef;
  border-color: #8f2a21;
  background: linear-gradient(90deg, #b2362f 0%, #8a231d 100%);
}

.content-card {
  margin-top: 20rpx;
}

.content-title {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #7e2c21;
}

.loading,
.content {
  margin-top: 14rpx;
  display: block;
  font-size: 28rpx;
  line-height: 1.8;
  color: #4f3525;
  white-space: pre-wrap;
}
</style>
