<template>
  <view class="page">
    <view class="header">
      <text class="title">灵签日历</text>
      <view class="month-switch">
        <text class="switch-btn" @tap="changeMonth(-1)">上一月</text>
        <text class="month-text">{{ currentMonth }}</text>
        <text class="switch-btn" @tap="changeMonth(1)">下一月</text>
      </view>
    </view>

    <view class="week-row">
      <text v-for="week in weekLabels" :key="week" class="week-label">{{ week }}</text>
    </view>

    <view class="grid">
      <view
        v-for="cell in calendarCells"
        :key="cell.key"
        class="day-cell"
        :class="{
          empty: !cell.inMonth,
          today: cell.isToday
        }"
      >
        <template v-if="cell.inMonth">
          <text class="day-number">{{ cell.day }}</text>

          <view v-if="cell.hasSign" class="sign-block" @tap="toSignDetail(cell)">
            <text class="sign-label">每日签</text>
            <text class="sign-content">{{ cell.signText }}</text>
          </view>

          <view
            v-else-if="cell.showResign"
            class="resign-btn"
            :class="{ disabled: resigningDate === cell.dateKey }"
            @tap="handleResign(cell)"
          >
            {{ resigningDate === cell.dateKey ? '补签中...' : '补签' }}
          </view>
        </template>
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

const weekLabels = ['一', '二', '三', '四', '五', '六', '日'];

const monthCursor = ref(new Date());
const drawMap = ref({});
const signMap = ref({});
const calendarCells = ref([]);
const resigningDate = ref('');

const currentMonth = computed(() => {
  const year = monthCursor.value.getFullYear();
  const month = String(monthCursor.value.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
});

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const todayKey = () => toDateKey(new Date());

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

const mapSignText = (sign) => {
  if (!sign) return '已签到';
  const number = Number(sign.sign_number);
  const prefix = Number.isInteger(number) && number > 0 ? `第${number}签` : '已签到';
  return `${prefix} ${sign.title || ''}`.trim();
};

const fetchSignById = async (signId) => {
  const id = Number(signId);
  if (!Number.isInteger(id) || id <= 0) return null;
  if (signMap.value[id]) return signMap.value[id];

  try {
    const data = await request({ url: `/sign/${id}` });
    signMap.value = {
      ...signMap.value,
      [id]: data
    };
    return data;
  } catch (error) {
    return null;
  }
};

const fillCalendarCells = () => {
  const year = monthCursor.value.getFullYear();
  const month = monthCursor.value.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalDays = new Date(year, month + 1, 0).getDate();
  const today = todayKey();

  const cells = [];

  for (let i = 0; i < startOffset; i += 1) {
    cells.push({
      key: `empty-${i}`,
      inMonth: false
    });
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const dateObj = new Date(year, month, day);
    const dateKey = toDateKey(dateObj);
    const signId = drawMap.value[dateKey];
    const sign = signId ? signMap.value[signId] : null;
    const hasSign = Boolean(signId);

    cells.push({
      key: dateKey,
      inMonth: true,
      day,
      dateKey,
      signId,
      isToday: dateKey === today,
      hasSign,
      signText: mapSignText(sign),
      showResign: !hasSign && dateKey < today
    });
  }

  const tail = cells.length % 7;
  if (tail > 0) {
    for (let i = 0; i < 7 - tail; i += 1) {
      cells.push({
        key: `tail-${i}`,
        inMonth: false
      });
    }
  }

  calendarCells.value = cells;
};

const loadCalendar = async () => {
  try {
    const token = await ensureLogin();
    const calendarItems = await request({
      url: `/calendar?month=${currentMonth.value}`,
      token
    });

    const nextDrawMap = {};
    const signIdSet = new Set();
    (Array.isArray(calendarItems) ? calendarItems : []).forEach((item) => {
      if (!item || !item.date) return;
      nextDrawMap[item.date] = Number(item.sign_id) || 0;
      if (item.sign_id) signIdSet.add(Number(item.sign_id));
    });
    drawMap.value = nextDrawMap;

    await Promise.all(Array.from(signIdSet).map((id) => fetchSignById(id)));
    fillCalendarCells();
  } catch (error) {
    drawMap.value = {};
    fillCalendarCells();
    uni.showToast({
      title: '日历加载失败',
      icon: 'none'
    });
  } finally {
    uni.stopPullDownRefresh();
  }
};

const handleResign = async (cell) => {
  if (!cell || !cell.showResign || resigningDate.value) return;

  resigningDate.value = cell.dateKey;
  try {
    const token = await ensureLogin();
    const data = await request({
      url: '/draw/resign',
      method: 'POST',
      token,
      data: {
        system_id: 1,
        date: cell.dateKey
      }
    });

    const signId = data && data.sign ? Number(data.sign.sign_id || data.sign.id) : 0;
    if (signId) {
      drawMap.value = {
        ...drawMap.value,
        [cell.dateKey]: signId
      };
      await fetchSignById(signId);
    }

    fillCalendarCells();
    uni.showToast({
      title: '补签成功',
      icon: 'none'
    });
  } catch (error) {
    uni.showToast({
      title: error.message || '补签失败',
      icon: 'none'
    });
  } finally {
    resigningDate.value = '';
  }
};

const toSignDetail = (cell) => {
  if (!cell || !cell.signId) return;
  uni.navigateTo({
    url: `/pages/sign-detail/index?sign_id=${cell.signId}`
  });
};

const changeMonth = (offset) => {
  const base = new Date(monthCursor.value);
  base.setDate(1);
  base.setMonth(base.getMonth() + Number(offset || 0));
  monthCursor.value = base;
  loadCalendar();
};

onLoad(() => {
  loadCalendar();
});

onPullDownRefresh(() => {
  loadCalendar();
});
</script>

<style scoped>
.page {
  min-height: 100vh;
  padding: 28rpx 22rpx 40rpx;
  box-sizing: border-box;
  font-family: "KaiTi", "STKaiti", "PingFang SC", "Microsoft YaHei", sans-serif;
  background:
    radial-gradient(circle at 10% 8%, #ffecd6 0, rgba(255, 236, 214, 0) 36%),
    radial-gradient(circle at 92% 2%, #f9d6bf 0, rgba(249, 214, 191, 0) 30%),
    linear-gradient(180deg, #fff6ea 0%, #f6e7d4 100%);
}

.header {
  margin-bottom: 20rpx;
}

.title {
  display: block;
  font-size: 46rpx;
  font-weight: 700;
  color: #78261d;
}

.month-switch {
  margin-top: 14rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.switch-btn {
  padding: 10rpx 18rpx;
  border-radius: 999rpx;
  border: 2rpx solid #c67b4c;
  color: #904225;
  font-size: 24rpx;
  background: rgba(255, 250, 243, 0.9);
}

.month-text {
  font-size: 30rpx;
  color: #6b1f17;
  font-weight: 700;
}

.week-row {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  margin-bottom: 10rpx;
}

.week-label {
  text-align: center;
  font-size: 24rpx;
  color: #8f5a37;
}

.grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 10rpx;
}

.day-cell {
  min-height: 150rpx;
  border-radius: 14rpx;
  border: 2rpx solid #e2bf8d;
  background: linear-gradient(180deg, #fffefb 0%, #fbeddc 100%);
  padding: 10rpx 8rpx;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.day-cell.empty {
  background: transparent;
  border-color: transparent;
}

.day-cell.today {
  border-color: #c04639;
  box-shadow: 0 0 0 2rpx rgba(192, 70, 57, 0.15) inset;
}

.day-number {
  font-size: 22rpx;
  color: #7e4528;
}

.sign-block {
  margin-top: 8rpx;
  flex: 1;
  border-radius: 10rpx;
  padding: 8rpx;
  background: rgba(255, 247, 235, 0.8);
}

.sign-label {
  display: block;
  font-size: 20rpx;
  color: #9d6544;
}

.sign-content {
  margin-top: 6rpx;
  display: block;
  font-size: 20rpx;
  line-height: 1.4;
  color: #6f2219;
}

.resign-btn {
  margin-top: 12rpx;
  padding: 8rpx 0;
  text-align: center;
  border-radius: 10rpx;
  font-size: 22rpx;
  font-weight: 700;
  color: #fff7ef;
  background: linear-gradient(90deg, #b2362f 0%, #8a231d 100%);
}

.resign-btn.disabled {
  opacity: 0.7;
}
</style>
