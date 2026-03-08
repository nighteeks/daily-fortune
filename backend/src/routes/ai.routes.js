const express = require('express');
const controller = require('../controllers/ai.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/explain', auth.required, controller.explain);

module.exports = router;
