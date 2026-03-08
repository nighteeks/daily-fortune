const path = require('path');
const crypto = require('crypto');
const { env } = require('../../config');
const storageProvider = require('../providers/storage');

const ALLOWED_UPLOAD_TYPES = Object.freeze({
  SIGN_CARD: 'sign_card',
  SHARE_CARD: 'share_card'
});

const UPLOAD_TYPE_ALIASES = Object.freeze({
  sign_card: ALLOWED_UPLOAD_TYPES.SIGN_CARD,
  sign_image: ALLOWED_UPLOAD_TYPES.SIGN_CARD,
  share_card: ALLOWED_UPLOAD_TYPES.SHARE_CARD,
  share_image: ALLOWED_UPLOAD_TYPES.SHARE_CARD
});

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

const MIME_TO_EXT = Object.freeze({
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp'
});

const normalizeUploadType = (value) => {
  const raw = String(value || '').trim().toLowerCase();
  return UPLOAD_TYPE_ALIASES[raw] || raw;
};

const createHttpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getDatePart = () => {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

const cleanPrefix = (value, fallback) => {
  const raw = String(value || fallback || '').trim();
  return raw.replace(/^\/+|\/+$/g, '') || fallback;
};

const getPrefixByUploadType = (uploadType) => {
  if (uploadType === ALLOWED_UPLOAD_TYPES.SIGN_CARD) {
    return cleanPrefix(env.uploadSignCardPrefix, 'sign-cards');
  }

  if (uploadType === ALLOWED_UPLOAD_TYPES.SHARE_CARD) {
    return cleanPrefix(env.uploadShareCardPrefix, 'share-cards');
  }

  throw createHttpError(400, 'upload_type must be sign_card or share_card');
};

const resolveExtension = ({ originalName, mimeType }) => {
  const extByName = String(path.extname(String(originalName || ''))).toLowerCase();
  const extByMime = MIME_TO_EXT[String(mimeType || '').toLowerCase()] || '';

  const ext = ALLOWED_EXTENSIONS.has(extByName) ? extByName : extByMime;

  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    throw createHttpError(400, 'Only png/jpg/jpeg/webp images are supported');
  }

  return ext;
};

const resolveContentType = ({ mimeType, extension }) => {
  const mime = String(mimeType || '').toLowerCase();
  if (MIME_TO_EXT[mime]) {
    return mime === 'image/jpg' ? 'image/jpeg' : mime;
  }

  if (extension === '.png') return 'image/png';
  if (extension === '.webp') return 'image/webp';
  return 'image/jpeg';
};

const buildObjectKey = ({ uploadType, extension }) => {
  const prefix = getPrefixByUploadType(uploadType);
  const datePart = getDatePart();
  const randomPart = crypto.randomBytes(4).toString('hex');
  return `${prefix}/${datePart}/${uploadType}-${Date.now()}-${randomPart}${extension}`;
};

const uploadImage = async ({ upload_type, buffer, original_name, mime_type }) => {
  const uploadType = normalizeUploadType(upload_type);
  if (!uploadType) {
    throw createHttpError(400, 'upload_type is required');
  }

  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    throw createHttpError(400, 'file is required');
  }

  const extension = resolveExtension({
    originalName: original_name,
    mimeType: mime_type
  });

  const objectKey = buildObjectKey({
    uploadType,
    extension
  });

  const url = await storageProvider.uploadBuffer({
    key: objectKey,
    buffer,
    contentType: resolveContentType({
      mimeType: mime_type,
      extension
    })
  });

  return {
    upload_type: uploadType,
    object_key: objectKey,
    url
  };
};

module.exports = {
  ALLOWED_UPLOAD_TYPES,
  uploadImage
};
