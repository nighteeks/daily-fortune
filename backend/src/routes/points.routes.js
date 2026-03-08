const express = require('express');
const controller = require('../controllers/points.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', auth.required, controller.getBalance);
router.post('/recharge', auth.required, controller.recharge);
router.post('/deduct', auth.required, controller.deduct);
router.get('/logs', auth.required, controller.getLogs);

module.exports = router;
