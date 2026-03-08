const DEFAULT_API_BASE_URL = 'http://localhost:3000/api';
const RUNTIME_API_BASE_KEY = 'daily_fortune_api_base_url';

const trimTrailingSlash = (value) => String(value || '').replace(/\/+$/, '');

const normalizeBaseUrl = (value) => {
  const text = trimTrailingSlash(String(value || '').trim());
  if (!text) return '';
  return text.endsWith('/api') ? text : `${text}/api`;
};

const readRuntimeBaseUrl = () => {
  if (typeof uni === 'undefined' || typeof uni.getStorageSync !== 'function') return '';

  try {
    return String(uni.getStorageSync(RUNTIME_API_BASE_KEY) || '');
  } catch (error) {
    return '';
  }
};

const resolveEnvBaseUrl = () => {
  const env = typeof process !== 'undefined' && process && process.env ? process.env : {};
  const envUrl = env.UNI_APP_API_BASE_URL || env.VUE_APP_API_BASE_URL || '';
  return String(envUrl || '');
};

export const API_BASE_URL =
  normalizeBaseUrl(resolveEnvBaseUrl()) ||
  normalizeBaseUrl(readRuntimeBaseUrl()) ||
  DEFAULT_API_BASE_URL;

export const setRuntimeApiBaseUrl = (baseUrl) => {
  if (typeof uni === 'undefined' || typeof uni.setStorageSync !== 'function') return;

  const normalized = normalizeBaseUrl(baseUrl);
  if (!normalized) return;

  try {
    uni.setStorageSync(RUNTIME_API_BASE_KEY, normalized);
  } catch (error) {
    // ignore runtime storage failures
  }
};
