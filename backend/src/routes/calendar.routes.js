const express = require('express');
const controller = require('../controllers/calendar.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', auth.required, controller.getCalendar);

module.exports = router;
