<template>
  <view class="page">
    <view class="balance-card">
      <text class="balance-label">当前福缘</text>
      <text class="balance-value">{{ balance }}</text>
    </view>

    <view class="section">
      <text class="section-title">充值方案</text>
      <view class="plan-list">
        <view v-for="plan in plans" :key="plan.price" class="plan-item">
          <view>
            <text class="plan-price">¥{{ plan.price }}</text>
            <text class="plan-points">+{{ plan.points }} 福缘</text>
          </view>
          <button class="plan-btn" :disabled="loading" @tap="handleRecharge(plan)">立即充值</button>
        </view>
      </view>
    </view>

    <view class="section">
      <text class="section-title">福缘流水</text>
      <view v-if="logs.length" class="log-list">
        <view v-for="log in logs" :key="log.id" class="log-item">
          <view class="log-main">
            <text class="log-desc">{{ log.description || log.type }}</text>
            <text class="log-time">{{ formatTs(log.created_at) }}</text>
          </view>
          <text class="log-amount" :class="{ plus: log.amount > 0, minus: log.amount < 0 }">
            {{ log.amount > 0 ? '+' : '' }}{{ log.amount }}
          </text>
        </view>
      </view>
      <view v-else class="empty">暂无流水</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad, onPullDownRefresh } from '@dcloudio/uni-app';
import { API_BASE_URL } from '../../constants/api';

const TOKEN_KEY = 'token';
const DEVICE_ID_KEY = 'daily_fortune_device_id';

const plans = [
  { price: 6, points: 500 },
  { price: 12, points: 1088 },
  { price: 30, points: 3888 }
];

const balance = ref(0);
const logs = ref([]);
const loading = ref(false);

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
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${h}:${min}`;
};

const loadData = async () => {
  try {
    const token = await ensureLogin();

    const [balanceData, logsData] = await Promise.all([
      request({ url: '/points', token }),
      request({ url: '/points/logs?limit=20', token })
    ]);

    balance.value = Number(balanceData && balanceData.fortune_points ? balanceData.fortune_points : 0);
    logs.value = Array.isArray(logsData && logsData.items) ? logsData.items : [];
  } catch (error) {
    uni.showToast({
      title: error.message || '加载失败',
      icon: 'none'
    });
  } finally {
    uni.stopPullDownRefresh();
  }
};

const handleRecharge = async (plan) => {
  if (loading.value) return;
  loading.value = true;

  try {
    const token = await ensureLogin();
    await request({
      url: '/points/recharge',
      method: 'POST',
      token,
      data: {
        price: plan.price
      }
    });

    uni.showToast({
      title: '充值成功',
      icon: 'none'
    });

    await loadData();
  } catch (error) {
    uni.showToast({
      title: error.message || '充值失败',
      icon: 'none'
    });
  } finally {
    loading.value = false;
  }
};

onLoad(() => {
  loadData();
});

onPullDownRefresh(() => {
  loadData();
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

.balance-card {
  padding: 30rpx;
  border-radius: 24rpx;
  border: 2rpx solid #e4c392;
  background: linear-gradient(170deg, #fffefb 0%, #fdf1e1 100%);
}

.balance-label {
  display: block;
  font-size: 26rpx;
  color: #8f5b35;
}

.balance-value {
  margin-top: 8rpx;
  display: block;
  font-size: 56rpx;
  color: #6f2319;
  font-weight: 700;
}

.section {
  margin-top: 24rpx;
}

.section-title {
  font-size: 30rpx;
  color: #7d2b20;
  font-weight: 700;
}

.plan-list,
.log-list {
  margin-top: 14rpx;
  border-radius: 18rpx;
  border: 2rpx solid #e3c091;
  background: rgba(255, 251, 243, 0.9);
  overflow: hidden;
}

.plan-item,
.log-item {
  padding: 18rpx 20rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1rpx solid #edd5b4;
}

.plan-item:last-child,
.log-item:last-child {
  border-bottom: none;
}

.plan-price {
  display: block;
  font-size: 34rpx;
  color: #6f2118;
  font-weight: 700;
}

.plan-points {
  display: block;
  margin-top: 6rpx;
  font-size: 24rpx;
  color: #8d5834;
}

.plan-btn {
  width: 180rpx;
  height: 64rpx;
  line-height: 64rpx;
  border: none;
  border-radius: 14rpx;
  font-size: 24rpx;
  color: #fff8ef;
  background: linear-gradient(90deg, #b2362f 0%, #8a231d 100%);
}

.plan-btn::after {
  border: none;
}

.log-main {
  display: flex;
  flex-direction: column;
}

.log-desc {
  font-size: 26rpx;
  color: #6f251b;
}

.log-time {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #9b6a48;
}

.log-amount {
  font-size: 30rpx;
  font-weight: 700;
}

.log-amount.plus {
  color: #1d8e49;
}

.log-amount.minus {
  color: #b3342b;
}

.empty {
  margin-top: 14rpx;
  padding: 40rpx 0;
  text-align: center;
  border-radius: 18rpx;
  border: 2rpx dashed #d9b17f;
  color: #9d6a46;
  background: rgba(255, 251, 243, 0.8);
}
</style>
