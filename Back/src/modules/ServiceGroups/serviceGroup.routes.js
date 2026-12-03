const router = require('express').Router();
const controller = require('./serviceGroup.controller');
const { protect, authorize } = require('../../../middlewares/auth.middleware');

router.use(protect, authorize('clinicadmin'));
router.get('/', controller.getAll);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);
router.post('/:id/items', controller.addItem);
router.put('/:id/items/:itemId', controller.updateItem);
router.delete('/:id/items/:itemId', controller.removeItem);

module.exports = router;
