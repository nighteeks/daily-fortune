const success = (res, data, message = 'ok') => {
  res.json({ code: 0, message, data });
};

const httpError = (status, message, details) => {
  const error = new Error(message);
  error.status = status;
  if (details !== undefined) {
    error.details = details;
  }
  return error;
};

module.exports = {
  success,
  httpError
};
