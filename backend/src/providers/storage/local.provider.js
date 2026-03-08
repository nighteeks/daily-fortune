const fs = require('fs/promises');
const path = require('path');
const { env } = require('../../../config');

const STORAGE_ROOT = path.resolve(__dirname, '../../../storage_uploads');

const ensureProtocol = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
};

const stripTrailingSlash = (value) => String(value || '').replace(/\/+$/, '');

const getBaseUrl = () => {
  const fromEnv = ensureProtocol(env.publicBaseUrl);
  if (fromEnv) return stripTrailingSlash(fromEnv);
  return `http://localhost:${env.port}`;
};

const sanitizeKey = (key) => {
  const raw = String(key || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!raw || raw.includes('..')) {
    const error = new Error('Invalid object key');
    error.status = 500;
    throw error;
  }
  return raw;
};

const encodeObjectKey = (key) =>
  String(key || '')
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');

const uploadBuffer = async ({ key, buffer }) => {
  if (!Buffer.isBuffer(buffer)) {
    const error = new Error('Buffer payload is required');
    error.status = 500;
    throw error;
  }

  const safeKey = sanitizeKey(key);
  const fullPath = path.join(STORAGE_ROOT, safeKey);
  const fullDir = path.dirname(fullPath);

  await fs.mkdir(fullDir, { recursive: true });
  await fs.writeFile(fullPath, buffer);

  return `${getBaseUrl()}/static/uploads/${encodeObjectKey(safeKey)}`;
};

module.exports = {
  uploadBuffer
};
