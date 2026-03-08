const express = require('express');
const controller = require('../controllers/sign-system.controller');

const router = express.Router();

router.get('/', controller.listSystems);
router.get('/:system_id/signs', controller.listSignsBySystem);

module.exports = router;
