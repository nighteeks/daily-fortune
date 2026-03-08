const uploadService = require('../services/upload.service');
const { success, httpError } = require('./_helpers');

exports.uploadImage = async (req, res, next) => {
  try {
    const file = req.file;
    if (!file || !Buffer.isBuffer(file.buffer)) {
      throw httpError(400, 'file is required');
    }

    const uploadType = (req.body && req.body.upload_type) || '';

    const result = await uploadService.uploadImage({
      upload_type: uploadType,
      buffer: file.buffer,
      original_name: file.originalname,
      mime_type: file.mimetype
    });

    success(res, result);
  } catch (error) {
    next(error);
  }
};
