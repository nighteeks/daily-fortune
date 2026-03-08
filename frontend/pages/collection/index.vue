<template>
  <view class="page">
    <view class="hero">
      <text class="hero-title">灵签图鉴</text>
      <text class="hero-subtitle">观音灵签 · 收集进度</text>
    </view>

    <view class="progress-card">
      <view class="progress-head">
        <text class="progress-label">已收集</text>
        <text class="progress-value">{{ obtainedCount }} / {{ totalCount }}</text>
      </view>
      <view class="progress-track">
        <view class="progress-fill" :style="{ width: progressWidth }" />
      </view>
      <text class="progress-percent">{{ progressText }}</text>
    </view>

    <view class="grid-wrap">
      <view
        v-for="item in signItems"
        :key="item.sign_id || item.sign_number"
        class="sign-card"
        :class="{ locked: !item.obtained }"
        @tap="handleCardTap(item)"
      >
        <text class="sign-number">第{{ item.sign_number }}签</text>
        <text class="sign-title">{{ item.obtained ? item.title : '未获得' }}</text>
        <text class="sign-level">{{ item.obtained ? item.level || '待解' : '待解锁' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue';
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app';
import { API_BASE_URL } from '../../constants/api';

const TOKEN_KEY = 'token';
const DEVICE_ID_KEY = 'daily_fortune_device_id';

const signItems = ref([]);
const totalCount = ref(100);
const obtainedCount = ref(0);

const progressPercent = computed(() => {
  if (totalCount.value <= 0) return 0;
  const ratio = (obtainedCount.value / totalCount.value) * 100;
  if (!Number.isFinite(ratio)) return 0;
  return Math.max(0, Math.min(100, Number(ratio.toFixed(2))));
});

const progressWidth = computed(() => `${progressPercent.value}%`);
const progressText = computed(() => `${progressPercent.value.toFixed(2)}%`);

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

const toInt = (value, fallback = 0) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.trunc(parsed);
};

const normalizeItem = (raw, obtained) => {
  const signNumber = toInt(raw.sign_number, 0);
  return {
    sign_id: toInt(raw.sign_id || raw.id || signNumber, signNumber),
    sign_number: signNumber,
    title: raw.title || `第${signNumber}签`,
    level: raw.level || '',
    image_url: raw.image_url || '',
    obtained: Boolean(obtained)
  };
};

const buildFallbackCollection = () => {
  const list = [];
  for (let i = 1; i <= 100; i += 1) {
    list.push({
      sign_id: i,
      sign_number: i,
      title: `第${i}签`,
      level: '',
      image_url: '',
      obtained: i <= 6
    });
  }
  return list;
};

const mapCollectionData = (raw) => {
  let items = [];

  if (Array.isArray(raw && raw.items) && raw.items.length) {
    items = raw.items.map((item) => normalizeItem(item, item.obtained));
  } else {
    const collected = Array.isArray(raw && raw.collected_signs)
      ? raw.collected_signs.map((item) => normalizeItem(item, true))
      : [];
    const uncollected = Array.isArray(raw && raw.uncollected_signs)
      ? raw.uncollected_signs.map((item) => normalizeItem(item, false))
      : [];
    items = collected.concat(uncollected);
  }

  if (!items.length) {
    items = buildFallbackCollection();
  }

  items.sort((a, b) => a.sign_number - b.sign_number);
  signItems.value = items;

  const totalFromApi = toInt(
    raw && raw.collection_progress ? raw.collection_progress.total_signs : raw && raw.total_count,
    items.length
  );
  totalCount.value = totalFromApi > 0 ? totalFromApi : items.length;

  const obtainedFromApi = toInt(
    raw && raw.collection_progress ? raw.collection_progress.collected_count : raw && raw.obtained_count,
    items.filter((item) => item.obtained).length
  );
  obtainedCount.value = Math.max(0, Math.min(totalCount.value, obtainedFromApi));
};

const loadCollection = async () => {
  try {
    const token = await ensureLogin();
    const data = await request({
      url: '/collection?system_id=1',
      token
    });
    mapCollectionData(data);
  } catch (error) {
    mapCollectionData({});
    uni.showToast({
      title: '图鉴加载失败，已展示示例数据',
      icon: 'none'
    });
  } finally {
    uni.stopPullDownRefresh();
  }
};

const handleCardTap = (item) => {
  if (!item.obtained) {
    uni.showToast({
      title: '抽到该签后可查看详情',
      icon: 'none'
    });
    return;
  }

  uni.navigateTo({
    url: `/pages/sign-detail/index?sign_id=${item.sign_id}`
  });
};

onLoad(() => {
  loadCollection();
});

onPullDownRefresh(() => {
  loadCollection();
});
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 30rpx 24rpx 40rpx;
  box-sizing: border-box;
  font-family: "KaiTi", "STKaiti", "PingFang SC", "Microsoft YaHei", sans-serif;
  background:
    radial-gradient(circle at 8% 10%, #ffecd6 0, rgba(255, 236, 214, 0) 35%),
    radial-gradient(circle at 92% 4%, #f7ddbf 0, rgba(247, 221, 191, 0) 30%),
    linear-gradient(180deg, #fff7eb 0%, #f4e6d2 100%);
}

.hero {
  margin-bottom: 18rpx;
}

.hero-title {
  display: block;
  font-size: 48rpx;
  font-weight: 700;
  color: #742219;
  letter-spacing: 2rpx;
}

.hero-subtitle {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #9a6540;
}

.progress-card {
  padding: 24rpx;
  border-radius: 22rpx;
  border: 2rpx solid #e5c495;
  background: linear-gradient(170deg, #fffefb 0%, #fdf2e4 100%);
  box-shadow: 0 12rpx 26rpx rgba(133, 68, 30, 0.1);
}

.progress-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.progress-label {
  font-size: 28rpx;
  color: #7c2a1f;
  font-weight: 700;
}

.progress-value {
  font-size: 30rpx;
  color: #6f2118;
  font-weight: 700;
}

.progress-track {
  margin-top: 16rpx;
  height: 20rpx;
  border-radius: 999rpx;
  background: #f0e0c8;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999rpx;
  background: linear-gradient(90deg, #c9483c 0%, #8f2a21 100%);
  transition: width 0.3s ease;
}

.progress-percent {
  margin-top: 12rpx;
  display: block;
  text-align: right;
  font-size: 24rpx;
  color: #965a37;
}

.grid-wrap {
  margin-top: 24rpx;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}

.sign-card {
  width: 32%;
  min-height: 188rpx;
  margin-bottom: 16rpx;
  padding: 16rpx 12rpx;
  border-radius: 18rpx;
  border: 2rpx solid #d9b27e;
  background: linear-gradient(180deg, #fffef9 0%, #f7e9d5 100%);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.sign-card.locked {
  filter: grayscale(100%);
  opacity: 0.72;
}

.sign-number {
  font-size: 24rpx;
  color: #8f5b34;
}

.sign-title {
  margin-top: 10rpx;
  font-size: 28rpx;
  color: #692019;
  font-weight: 700;
  line-height: 1.35;
}

.sign-level {
  margin-top: 12rpx;
  font-size: 22rpx;
  color: #9d6544;
}
</style>
