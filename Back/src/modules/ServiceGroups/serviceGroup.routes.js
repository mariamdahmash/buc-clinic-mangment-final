const router = require('express').Router();
const controller = require('./serviceGroup.controller');
const { protect, authorize } = require('../../../middlewares/auth.middleware');

router.use(protect, authorize('clinicadmin'));
router.get('/', controller.getAll);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.post('/:id/link-specialty', controller.linkSpecialty);
router.patch('/:id/status', controller.setStatus);
router.patch('/:id/services-section', controller.setServicesSection);
router.delete('/:id', controller.remove);
router.post('/:id/items', controller.addItem);
router.put('/:id/items/:itemId', controller.updateItem);
router.patch('/:id/items/:itemId/status', controller.setItemStatus);
router.delete('/:id/items/:itemId', controller.removeItem);

module.exports = router;
