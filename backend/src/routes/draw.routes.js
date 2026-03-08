const express = require('express');
const controller = require('../controllers/draw.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/', auth.required, controller.draw);
router.post('/paid', auth.required, controller.drawPaid);
router.post('/resign', auth.required, controller.drawResign);

module.exports = router;
