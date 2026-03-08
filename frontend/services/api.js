import { API_BASE_URL } from '../constants/api';

export const request = (url, method = 'GET', data = {}) =>
  uni.request({
    url: `${API_BASE_URL}${url}`,
    method,
    data
  });
