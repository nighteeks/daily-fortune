const express = require('express');
const controller = require('../controllers/upload.controller');
const auth = require('../middleware/auth.middleware');
const uploadMiddleware = require('../middleware/upload.middleware');

const router = express.Router();

const bindUploadType = (uploadType) => (req, res, next) => {
  req.body = req.body || {};
  req.body.upload_type = uploadType;
  next();
};

router.post('/', auth.optional, uploadMiddleware.singleImage, controller.uploadImage);
router.post(
  '/sign-card',
  auth.optional,
  uploadMiddleware.singleImage,
  bindUploadType('sign_card'),
  controller.uploadImage
);
router.post(
  '/share-card',
  auth.optional,
  uploadMiddleware.singleImage,
  bindUploadType('share_card'),
  controller.uploadImage
);

module.exports = router;
