const express = require('express');
const controller = require('../controllers/collection.controller');
const auth = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/', auth.required, controller.getCollection);

module.exports = router;
