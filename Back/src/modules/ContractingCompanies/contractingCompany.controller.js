const service = require('./contractingCompany.service');
const { schema, update } = require('./contractingCompany.validation');
const { id, status } = require('../../utils/validation');

const send = (res, data, code = 200) => res.status(code).json({ success: true, data });

const getAll = async (req, res) => send(res, await service.getAll(req.user.clinicId));
const create = async (req, res) => send(res, await service.create(req.user.clinicId, schema.parse(req.body)), 201);
const edit = async (req, res) => send(res, await service.update(req.user.clinicId, id.parse(req.params.id), update.parse(req.body)));
const setStatus = async (req, res) => send(res, await service.setStatus(req.user.clinicId, id.parse(req.params.id), status.parse(req.body).isActive));
const remove = async (req, res) => send(res, await service.remove(req.user.clinicId, id.parse(req.params.id)));

module.exports = { getAll, create, edit, setStatus, remove };
