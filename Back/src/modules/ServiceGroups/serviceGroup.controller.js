const service = require('./serviceGroup.service');
const v = require('./serviceGroup.validation');
const { id } = require('../../utils/validation');

const send = (res, data, status = 200) => res.status(status).json({ success: true, data });

const getAll = async (req, res) => send(res, await service.getAll(req.user.clinicId));
const create = async (req, res) => send(res, await service.create(req.user.clinicId, v.group.parse(req.body)), 201);
const update = async (req, res) => send(res, await service.update(req.user.clinicId, id.parse(req.params.id), v.groupUpdate.parse(req.body)));
const remove = async (req, res) => send(res, await service.remove(req.user.clinicId, id.parse(req.params.id)));
const addItem = async (req, res) => send(res, await service.addItem(req.user.clinicId, id.parse(req.params.id), v.item.parse(req.body)), 201);
const updateItem = async (req, res) => send(res, await service.updateItem(req.user.clinicId, id.parse(req.params.id), id.parse(req.params.itemId), v.itemUpdate.parse(req.body)));
const removeItem = async (req, res) => send(res, await service.removeItem(req.user.clinicId, id.parse(req.params.id), id.parse(req.params.itemId)));

module.exports = { getAll, create, update, remove, addItem, updateItem, removeItem };
