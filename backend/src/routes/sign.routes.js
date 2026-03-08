const express = require('express');
const controller = require('../controllers/sign.controller');

const router = express.Router();

router.get('/systems', controller.listSystems);
router.get('/sign/:id', controller.getSignById);

module.exports = router;