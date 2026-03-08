exports.success = (res, data, message = 'ok') => {
  res.json({ code: 0, message, data });
};

exports.fail = (res, code, message) => {
  res.status(code).json({ code, message });
};
