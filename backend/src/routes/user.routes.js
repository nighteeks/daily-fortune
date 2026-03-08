const express = require('express');
const controller = require('../controllers/user.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/profile', auth.required, controller.getProfile);

module.exports = router;
