const OSS = require('ali-oss');
const { env } = require('../../../config');

let cachedClient = null;

const stripTrailingSlash = (value) => String(value || '').replace(/\/+$/, '');
const stripProtocol = (value) => String(value || '').replace(/^https?:\/\//i, '');

const ensureProtocol = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
};

const assertConfig = () => {
  const missing = [];

  if (!env.ossRegion) missing.push('OSS_REGION');
  if (!env.ossBucket) missing.push('OSS_BUCKET');
  if (!env.ossAccessKeyId) missing.push('OSS_ACCESS_KEY_ID');
  if (!env.ossAccessKeySecret) missing.push('OSS_ACCESS_KEY_SECRET');

  if (missing.length > 0) {
    const error = new Error(`Missing OSS config: ${missing.join(', ')}`);
    error.status = 500;
    throw error;
  }
};

const getClient = () => {
  if (cachedClient) return cachedClient;

  assertConfig();

  const options = {
    region: env.ossRegion,
    bucket: env.ossBucket,
    accessKeyId: env.ossAccessKeyId,
    accessKeySecret: env.ossAccessKeySecret
  };

  if (env.ossEndpoint) {
    options.endpoint = ensureProtocol(env.ossEndpoint);
  }

  if (env.ossStsToken) {
    options.stsToken = env.ossStsToken;
  }

  cachedClient = new OSS(options);
  return cachedClient;
};

const encodeObjectKey = (key) =>
  String(key || '')
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');

const buildPublicUrl = (objectKey) => {
  const encodedKey = encodeObjectKey(objectKey);

  if (env.ossCustomDomain) {
    return `${stripTrailingSlash(ensureProtocol(env.ossCustomDomain))}/${encodedKey}`;
  }

  if (env.ossEndpoint) {
    const endpointWithProtocol = stripTrailingSlash(ensureProtocol(env.ossEndpoint));
    const endpointHost = stripProtocol(endpointWithProtocol);
    const bucketPrefix = `${env.ossBucket}.`;
    const hostWithBucket = endpointHost.startsWith(bucketPrefix)
      ? endpointHost
      : `${bucketPrefix}${endpointHost}`;
    return `https://${hostWithBucket}/${encodedKey}`;
  }

  return `https://${env.ossBucket}.${env.ossRegion}.aliyuncs.com/${encodedKey}`;
};

const uploadBuffer = async ({ key, buffer, contentType = 'application/octet-stream' }) => {
  if (!key) {
    const error = new Error('Object key is required');
    error.status = 500;
    throw error;
  }

  if (!Buffer.isBuffer(buffer)) {
    const error = new Error('Buffer payload is required');
    error.status = 500;
    throw error;
  }

  const client = getClient();

  const result = await client.put(key, buffer, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000'
    }
  });

  if (result && /^https?:\/\//i.test(result.url || '')) {
    return result.url;
  }

  return buildPublicUrl(key);
};

module.exports = {
  uploadBuffer
};
