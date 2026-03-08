const { env } = require('../../../config');
const ossProvider = require('./oss.provider');
const localProvider = require('./local.provider');

const hasMeaningfulValue = (value) => {
  const text = String(value || '').trim();
  if (!text) return false;

  return !/^your[_-]/i.test(text);
};

const hasOssConfig = () => {
  return Boolean(
    hasMeaningfulValue(env.ossRegion) &&
      hasMeaningfulValue(env.ossBucket) &&
      hasMeaningfulValue(env.ossAccessKeyId) &&
      hasMeaningfulValue(env.ossAccessKeySecret)
  );
};

const uploadBuffer = async (options) => {
  if (hasOssConfig()) {
    return ossProvider.uploadBuffer(options);
  }

  return localProvider.uploadBuffer(options);
};

module.exports = {
  uploadBuffer
};
