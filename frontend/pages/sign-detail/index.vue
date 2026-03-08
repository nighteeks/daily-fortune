<template>
  <view class="page">
    <view class="bg-orb bg-orb-left" />
    <view class="bg-orb bg-orb-right" />

    <view class="card">
      <view class="header">
        <text class="brand">每日上上签</text>
        <text class="meta">第{{ sign.sign_number }}签 · {{ sign.level }}</text>
      </view>

      <text class="title">{{ sign.title }}</text>

      <view class="section">
        <text class="section-label">签诗</text>
        <text class="section-text">{{ sign.poem }}</text>
      </view>

      <view class="section">
        <text class="section-label">等级</text>
        <text class="level-pill">{{ sign.level }}</text>
      </view>

      <view class="section">
        <text class="section-label">基础解读</text>
        <text class="section-text">{{ sign.summary }}</text>
      </view>

      <view class="section">
        <view class="section-head">
          <text class="section-label">AI解读</text>
          <text class="section-mini" @tap="reloadAi">重新生成</text>
        </view>
        <text v-if="loadingAi" class="section-placeholder">AI 解读生成中...</text>
        <text v-else class="section-text">{{ aiContent }}</text>
      </view>
    </view>

    <view class="share-actions">
      <!-- #ifdef MP-WEIXIN -->
      <button class="share-button wechat" open-type="share" :disabled="sharing" @tap="prepareWeChatShare">
        分享到微信
      </button>
      <!-- #endif -->

      <!-- #ifndef MP-WEIXIN -->
      <button class="share-button wechat" :disabled="sharing" @tap="shareToWeChat">
        分享到微信
      </button>
      <!-- #endif -->

      <button class="share-button xhs" :disabled="sharing" @tap="shareToXiaohongshu">
        分享到小红书
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad, onShareAppMessage } from '@dcloudio/uni-app';
import { trackEvent } from '../../utils/event';
import { API_BASE_URL } from '../../constants/api';

const TOKEN_KEY = 'token';
const DEVICE_ID_KEY = 'daily_fortune_device_id';

const defaultSign = {
  sign_id: 1,
  sign_number: 1,
  level: '中平',
  title: '静心观势',
  poem: '云开月明心自定，守正徐行步步安。',
  summary: '先稳住节奏，明确优先级，今天会有小进展。',
  image_url: ''
};

const sign = ref({ ...defaultSign });
const aiContent = ref('');
const loadingAi = ref(false);
const sharing = ref(false);
const sharePayload = ref({
  title: `今日灵签：${defaultSign.title}`,
  path: '/pages/sign-detail/index?sign_id=1',
  imageUrl: '',
  text: `今日灵签：${defaultSign.title}。${defaultSign.summary}`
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

const getPlatformTag = () => {
  try {
    const info = uni.getSystemInfoSync();
    return info.uniPlatform || info.platform || 'unknown';
  } catch (error) {
    return 'unknown';
  }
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

const mapSign = (raw) => {
  if (!raw) return { ...defaultSign };

  return {
    sign_id: toInt(raw.sign_id || raw.id, defaultSign.sign_id),
    sign_number: toInt(raw.sign_number, defaultSign.sign_number),
    level: raw.level || defaultSign.level,
    title: raw.title || defaultSign.title,
    poem: raw.poem || defaultSign.poem,
    summary: raw.summary || defaultSign.summary,
    image_url: raw.image_url || ''
  };
};

const parseOptionSign = (options = {}) => {
  if (options.sign_json) {
    try {
      const parsed = JSON.parse(decodeURIComponent(options.sign_json));
      return mapSign(parsed);
    } catch (error) {
      return null;
    }
  }

  if (options.sign_id || options.id) {
    return mapSign({
      sign_id: options.sign_id || options.id,
      sign_number: options.sign_number,
      level: options.level,
      title: options.title,
      poem: options.poem,
      summary: options.summary
    });
  }

  return null;
};

const loadSignDetail = async (signId) => {
  if (!Number.isInteger(signId) || signId <= 0) return;

  try {
    const data = await request({
      url: `/sign/${signId}`
    });
    sign.value = mapSign(data);
  } catch (error) {
    uni.showToast({
      title: '加载签文失败，已展示默认内容',
      icon: 'none'
    });
  }
};

const fallbackAi = () =>
  `从这支签来看，当前更适合稳中求进。${sign.value.summary}建议你先处理最关键的一件事，保持节奏，不急于求成。`;

const loadAiContent = async () => {
  loadingAi.value = true;

  try {
    const token = await ensureLogin();
    const data = await request({
      url: '/ai/explain',
      method: 'POST',
      token,
      data: {
        sign_id: sign.value.sign_id,
        type: '综合'
      }
    });

    aiContent.value = (data && data.content) || fallbackAi();
  } catch (error) {
    aiContent.value = fallbackAi();
  } finally {
    loadingAi.value = false;
  }
};

const buildDefaultSharePayload = () => ({
  title: `今日灵签：${sign.value.title}`,
  path: sign.value.sign_id
    ? `/pages/sign-detail/index?sign_id=${sign.value.sign_id}`
    : '/pages/sign-detail/index',
  imageUrl: sign.value.image_url || '',
  text: `今日灵签：${sign.value.title}。${sign.value.summary}`
});

const loadSharePayload = async () => {
  const fallback = buildDefaultSharePayload();

  try {
    const token = uni.getStorageSync(TOKEN_KEY);
    const query = sign.value.sign_id ? `?sign_id=${sign.value.sign_id}` : '';
    const data = await request({
      url: `/share/card${query}`,
      token
    });

    sharePayload.value = {
      title: data.share_text || fallback.title,
      path: data.share_path || fallback.path,
      imageUrl: data.card_url || fallback.imageUrl,
      text: data.share_text || fallback.text
    };
    return;
  } catch (error) {
    sharePayload.value = fallback;
  }
};

const trackShareSign = async ({ channel, status, eventData = {} }) => {
  try {
    const token = uni.getStorageSync(TOKEN_KEY);
    await request({
      url: '/share/sign',
      method: 'POST',
      token,
      data: {
        sign_id: sign.value.sign_id,
        channel,
        status,
        platform: getPlatformTag(),
        event_data: eventData
      }
    });
  } catch (error) {
    // Tracking should not block user flow.
  }
};

const copyShareContent = async () =>
  new Promise((resolve) => {
    const content = [sharePayload.value.text, sharePayload.value.imageUrl].filter(Boolean).join('\n');
    uni.setClipboardData({
      data: content,
      complete: () => resolve()
    });
  });

const shareByUni = ({ provider, scene }) =>
  new Promise((resolve, reject) => {
    if (typeof uni.share !== 'function') {
      reject(new Error('当前环境不支持直接分享'));
      return;
    }

    if (!sharePayload.value.imageUrl) {
      reject(new Error('分享图生成失败'));
      return;
    }

    uni.share({
      provider,
      scene,
      type: 2,
      imageUrl: sharePayload.value.imageUrl,
      summary: sharePayload.value.text,
      success: resolve,
      fail: reject
    });
  });

const prepareWeChatShare = async () => {
  if (sharing.value) return;

  sharing.value = true;
  try {
    await loadSharePayload();
    await trackShareSign({ channel: 'wechat', status: 'start' });
  } finally {
    sharing.value = false;
  }
};

const shareToWeChat = async () => {
  if (sharing.value) return;
  sharing.value = true;

  try {
    await loadSharePayload();
    await trackShareSign({ channel: 'wechat', status: 'start' });
    await shareByUni({
      provider: 'weixin',
      scene: 'WXSceneSession'
    });

    await trackShareSign({ channel: 'wechat', status: 'success' });
    uni.showToast({
      title: '微信分享已发起',
      icon: 'none'
    });
  } catch (error) {
    await copyShareContent();
    await trackShareSign({
      channel: 'wechat',
      status: 'manual',
      eventData: { reason: error.message || 'fallback_to_copy' }
    });
    uni.showToast({
      title: '已复制分享文案，请手动转发',
      icon: 'none'
    });
  } finally {
    sharing.value = false;
  }
};

const openXiaohongshuApp = () => {
  // #ifdef APP-PLUS
  try {
    plus.runtime.openURL('xhsdiscover://');
  } catch (error) {
    // Ignore open failures; copy fallback is already available.
  }
  // #endif
};

const shareToXiaohongshu = async () => {
  if (sharing.value) return;
  sharing.value = true;

  try {
    await loadSharePayload();
    await trackShareSign({ channel: 'xiaohongshu', status: 'start' });

    try {
      await shareByUni({
        provider: 'xhs'
      });
      await trackShareSign({ channel: 'xiaohongshu', status: 'success' });
      uni.showToast({
        title: '小红书分享已发起',
        icon: 'none'
      });
    } catch (error) {
      await copyShareContent();
      openXiaohongshuApp();
      await trackShareSign({
        channel: 'xiaohongshu',
        status: 'manual',
        eventData: { reason: error.message || 'fallback_to_copy' }
      });
      uni.showToast({
        title: '已复制图文，请到小红书发布',
        icon: 'none'
      });
    }
  } finally {
    sharing.value = false;
  }
};

const reloadAi = () => {
  loadAiContent();
};

onShareAppMessage(() => ({
  title: sharePayload.value.title,
  path: sharePayload.value.path,
  imageUrl: sharePayload.value.imageUrl,
  success: () => {
    trackShareSign({ channel: 'wechat', status: 'success' });
  },
  fail: (error) => {
    const errText = String((error && error.errMsg) || '').toLowerCase();
    const status = errText.includes('cancel') ? 'cancel' : 'fail';
    trackShareSign({ channel: 'wechat', status });
  }
}));

onLoad(async (options) => {
  // #ifdef MP-WEIXIN
  uni.showShareMenu({
    withShareTicket: true,
    menus: ['shareAppMessage']
  });
  // #endif

  const fromOptions = parseOptionSign(options);
  if (fromOptions) {
    sign.value = fromOptions;
  }

  if (Number.isInteger(sign.value.sign_id) && sign.value.sign_id > 0) {
    await loadSignDetail(sign.value.sign_id);
  }

  trackEvent({
    event_name: 'view_sign_detail',
    event_data: {
      sign_id: sign.value.sign_id
    }
  });

  await Promise.all([loadAiContent(), loadSharePayload()]);
});
</script>

<style scoped>
.page {
  position: relative;
  min-height: 100vh;
  padding: 38rpx 28rpx 44rpx;
  box-sizing: border-box;
  overflow: hidden;
  background: linear-gradient(180deg, #f9e7c8 0%, #efd7ad 100%);
  font-family: "KaiTi", "STKaiti", "PingFang SC", "Microsoft YaHei", sans-serif;
}

.bg-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(6rpx);
  z-index: 1;
}

.bg-orb-left {
  width: 340rpx;
  height: 340rpx;
  left: -120rpx;
  top: 140rpx;
  background: rgba(176, 40, 35, 0.12);
}

.bg-orb-right {
  width: 420rpx;
  height: 420rpx;
  right: -170rpx;
  bottom: 120rpx;
  background: rgba(132, 58, 20, 0.16);
}

.card {
  position: relative;
  z-index: 2;
  border-radius: 30rpx;
  padding: 42rpx 34rpx;
  border: 3rpx solid #d8b578;
  background: linear-gradient(180deg, #fffbf4 0%, #f7ead6 100%);
  box-shadow: 0 20rpx 38rpx rgba(108, 57, 25, 0.18);
}

.header {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.brand {
  font-size: 42rpx;
  font-weight: 700;
  color: #7f251d;
}

.meta {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #99653b;
}

.title {
  margin-top: 28rpx;
  display: block;
  text-align: center;
  font-size: 58rpx;
  font-weight: 700;
  color: #692019;
}

.section {
  margin-top: 32rpx;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.section-label {
  font-size: 28rpx;
  color: #8c4e2f;
  font-weight: 700;
}

.section-mini {
  font-size: 24rpx;
  color: #a44639;
}

.section-text {
  margin-top: 14rpx;
  display: block;
  font-size: 30rpx;
  line-height: 1.8;
  color: #4e3525;
  white-space: pre-wrap;
}

.section-placeholder {
  margin-top: 14rpx;
  display: block;
  font-size: 28rpx;
  color: #9b7658;
}

.level-pill {
  margin-top: 12rpx;
  display: inline-flex;
  padding: 10rpx 22rpx;
  border-radius: 999rpx;
  border: 2rpx solid #a13e33;
  color: #8d352a;
  background: rgba(255, 246, 232, 0.86);
  font-size: 26rpx;
  font-weight: 700;
}

.share-actions {
  position: relative;
  z-index: 2;
  margin-top: 24rpx;
  display: flex;
  gap: 16rpx;
}

.share-button {
  flex: 1;
  height: 92rpx;
  line-height: 92rpx;
  border-radius: 18rpx;
  border: none;
  font-size: 30rpx;
  font-weight: 700;
}

.share-button::after {
  border: none;
}

.share-button.wechat {
  color: #fff8ef;
  background: linear-gradient(90deg, #1f9d55 0%, #167d44 100%);
  box-shadow: 0 14rpx 26rpx rgba(27, 112, 62, 0.2);
}

.share-button.xhs {
  color: #fff8ef;
  background: linear-gradient(90deg, #dc3b2d 0%, #b72f24 100%);
  box-shadow: 0 14rpx 26rpx rgba(155, 38, 29, 0.2);
}

.share-button[disabled] {
  opacity: 0.7;
}
</style>
