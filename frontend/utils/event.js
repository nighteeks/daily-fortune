import { API_BASE_URL } from '../constants/api';

const TOKEN_KEY = 'token';

const getPlatformTag = () => {
  try {
    const info = uni.getSystemInfoSync();
    return info.uniPlatform || info.platform || 'unknown';
  } catch (error) {
    return 'unknown';
  }
};

const buildHeaders = (token) => {
  if (!token) return {};
  return {
    Authorization: `Bearer ${token}`
  };
};

export const trackEvent = ({ user_id, event_name, event_data = {}, platform, token } = {}) => {
  const resolvedToken = token === undefined ? uni.getStorageSync(TOKEN_KEY) : token;

  return new Promise((resolve) => {
    uni.request({
      url: `${API_BASE_URL}/event`,
      method: 'POST',
      data: {
        user_id,
        event_name,
        event_data,
        platform: platform || getPlatformTag()
      },
      header: buildHeaders(resolvedToken),
      complete: () => resolve()
    });
  });
};
