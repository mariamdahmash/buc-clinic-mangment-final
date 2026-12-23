const express = require('express');
const router = express.Router();
const controller = require('./contractingCompany.controller');
const { protect, authorize } = require('../../../middlewares/auth.middleware');

router.use(protect, authorize('clinicadmin'));
router.get('/', controller.getAll);
// الشعار صورة مضغوطة (data URL) فمحتاج body أكبر من الحد الافتراضي
router.post('/', express.json({ limit: '512kb' }), controller.create);
router.put('/:id', express.json({ limit: '512kb' }), controller.edit);
router.patch('/:id/status', controller.setStatus);
router.delete('/:id', controller.remove);

module.exports = router;
