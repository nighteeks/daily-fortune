const express = require('express');
const controller = require('../controllers/event.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/', auth.optional, controller.track);

module.exports = router;
