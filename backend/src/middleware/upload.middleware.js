const multer = require('multer');
const { env } = require('../../config');

const MAX_FILE_SIZE = Math.max(1, Number(env.uploadMaxFileSizeMb) || 5) * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  }
});

module.exports = {
  singleImage: upload.single('file')
};
