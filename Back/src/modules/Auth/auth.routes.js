const router = require('express').Router();
const controller = require('./auth.controller');
const { protect, authorize } = require('../../../middlewares/auth.middleware');
const { limit } = require('../../../middlewares/rate-limit.middleware');
router.post('/login', limit(15), controller.login);
router.get('/me', protect, authorize('superadmin'), controller.me);
router.patch('/me/credentials', protect, authorize('superadmin'), limit(10), controller.updateCredentials);
router.post('/register', controller.register);
module.exports = router;
