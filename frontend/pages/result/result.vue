<template>
  <view class="page">
    <view class="result-card">
      <text class="meta">第{{ sign.sign_number }}签 · {{ sign.level }}</text>
      <text class="title">{{ sign.title }}</text>
      <text class="poem">{{ sign.poem }}</text>
      <text class="summary">{{ sign.summary }}</text>
    </view>

    <view class="actions">
      <button class="btn ghost" @tap="goHome">返回首页</button>
      <button class="btn primary" @tap="goDetail">查看详情</button>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { API_BASE_URL } from '../../constants/api';

const sign = ref({
  sign_id: 1,
  sign_number: 1,
  level: '中平',
  title: '静心观势',
  poem: '云开月明心自定，守正徐行步步安。',
  summary: '先稳住节奏，明确优先级，今天会有小进展。'
});

const request = ({ url, method = 'GET', data }) =>
  new Promise((resolve, reject) => {
    uni.request({
      url: `${API_BASE_URL}${url}`,
      method,
      data,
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

const mapSign = (raw) => {
  if (!raw) return;

  sign.value = {
    sign_id: Number(raw.sign_id || raw.id || sign.value.sign_id),
    sign_number: Number(raw.sign_number || sign.value.sign_number),
    level: raw.level || sign.value.level,
    title: raw.title || sign.value.title,
    poem: raw.poem || sign.value.poem,
    summary: raw.summary || sign.value.summary
  };
};

const parseOptionSign = (options = {}) => {
  if (options.sign_json) {
    try {
      return JSON.parse(decodeURIComponent(options.sign_json));
    } catch (error) {
      return null;
    }
  }

  if (options.sign_id || options.id) {
    return {
      sign_id: options.sign_id || options.id,
      sign_number: options.sign_number,
      level: options.level,
      title: options.title,
      poem: options.poem,
      summary: options.summary
    };
  }

  return null;
};

const loadSignById = async (signId) => {
  if (!Number.isInteger(signId) || signId <= 0) return;

  try {
    const data = await request({
      url: `/sign/${signId}`
    });
    mapSign(data);
  } catch (error) {
    // Keep fallback sign.
  }
};

const goHome = () => {
  uni.reLaunch({
    url: '/pages/index/index'
  });
};

const goDetail = () => {
  uni.navigateTo({
    url: `/pages/sign-detail/index?sign_id=${sign.value.sign_id}`
  });
};

onLoad(async (options) => {
  const fromOptions = parseOptionSign(options || {});
  if (fromOptions) {
    mapSign(fromOptions);
  }

  await loadSignById(Number(sign.value.sign_id));
});
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 34rpx 24rpx 40rpx;
  box-sizing: border-box;
  font-family: "KaiTi", "STKaiti", "PingFang SC", "Microsoft YaHei", sans-serif;
  background: linear-gradient(180deg, #fff6ea 0%, #f5e6d2 100%);
}

.result-card {
  padding: 30rpx 24rpx;
  border-radius: 24rpx;
  border: 2rpx solid #e1bc8c;
  background: linear-gradient(170deg, #fffefb 0%, #fdf1e1 100%);
}

.meta {
  font-size: 24rpx;
  color: #985f3c;
}

.title {
  display: block;
  margin-top: 12rpx;
  font-size: 48rpx;
  color: #6f2118;
  font-weight: 700;
}

.poem,
.summary {
  margin-top: 16rpx;
  display: block;
  font-size: 30rpx;
  line-height: 1.8;
  color: #523826;
  white-space: pre-wrap;
}

.actions {
  margin-top: 24rpx;
  display: flex;
  gap: 14rpx;
}

.btn {
  flex: 1;
  height: 84rpx;
  line-height: 84rpx;
  border-radius: 16rpx;
  font-size: 28rpx;
  font-weight: 700;
}

.btn::after {
  border: none;
}

.btn.primary {
  border: none;
  color: #fff8ef;
  background: linear-gradient(90deg, #b2362f 0%, #8a231d 100%);
}

.btn.ghost {
  color: #8f3b2d;
  border: 2rpx solid #b85b44;
  background: rgba(255, 248, 238, 0.9);
}
</style>
