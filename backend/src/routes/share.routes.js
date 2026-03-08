const express = require('express');
const controller = require('../controllers/share.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/card', auth.optional, controller.getShareCard);
router.post('/sign', auth.optional, controller.reportShareSign);

module.exports = router;
