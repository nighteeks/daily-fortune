module.exports = (err, req, res, next) => {
  const isMulterError = err && err.name === 'MulterError';
  const status = Number.isInteger(err.status) ? err.status : isMulterError ? 400 : 500;
  let message = err.message || 'Internal Server Error';

  if (isMulterError && err.code === 'LIMIT_FILE_SIZE') {
    message = 'File is too large';
  }

  const payload = {
    code: status,
    message
  };

  if (process.env.NODE_ENV !== 'production' && err.details !== undefined) {
    payload.details = err.details;
  }

  res.status(status).json(payload);
};
