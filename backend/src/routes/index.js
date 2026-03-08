const express = require('express');

const router = express.Router();

// PRD-aligned endpoints
router.use('/', require('./sign.routes'));
router.use('/', require('./auth.routes'));
router.use('/draw', require('./draw.routes'));
router.use('/calendar', require('./calendar.routes'));
router.use('/collection', require('./collection.routes'));
router.use('/ai', require('./ai.routes'));
router.use('/share', require('./share.routes'));
router.use('/points', require('./points.routes'));
router.use('/sign-systems', require('./sign-system.routes'));
router.use('/upload', require('./upload.routes'));
router.use('/event', require('./event.routes'));
router.use('/events', require('./event.routes'));

// Existing modules kept for compatibility during migration
router.use('/fortune', require('./fortune.routes'));
router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));

module.exports = router;
