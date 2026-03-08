const express = require('express');
const controller = require('../controllers/fortune.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/today', auth.optional, controller.getTodayFortune);

module.exports = router;
