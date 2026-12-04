const service = require('./clinic.service');
const { clinic, clinicUpdate, clinicLogo, clinicLocation, clinicDelete } = require('./clinic.validation');
const { id, status } = require('../../utils/validation');
const createClinic = async (req, res) => {
  res.status(201).json({ success: true, data: await service.createClinicWithAdmin(clinic.parse(req.body)) });
};
const getAllClinics = async (req, res) => res.json({ success: true, data: await service.getAllClinics() });
const getMyClinic = async (req, res) => res.json({ success: true, data: await service.getMyClinic(req.user.clinicId) });
const setMyLogo = async (req, res) => {
  const { logo } = clinicLogo.parse(req.body);
  res.json({ success: true, data: await service.setMyLogo(req.user.clinicId, logo) });
};
const setMyLocation = async (req, res) => {
  const { googleMapsUrl } = clinicLocation.parse(req.body);
  res.json({ success: true, data: await service.setMyLocation(req.user.clinicId, googleMapsUrl) });
};
const updateClinic = async (req, res) => {
  const clinicId = id.parse(req.params.id);
  res.json({ success: true, data: await service.updateClinic(clinicId, clinicUpdate.parse(req.body)) });
};
const setStatus = async (req, res) => {
  const clinicId = id.parse(req.params.id);
  const { isActive } = status.parse(req.body);
  res.json({ success: true, data: await service.setStatus(clinicId, isActive) });
};
const deletePreview = async (req, res) => {
  res.json({ success: true, data: await service.getDeletePreview(id.parse(req.params.id)) });
};
const deleteClinic = async (req, res) => {
  const { password } = clinicDelete.parse(req.body);
  res.json({ success: true, data: await service.deleteClinic(id.parse(req.params.id), req.user.id, password) });
};
module.exports = { deletePreview, deleteClinic, createClinic, getAllClinics, getMyClinic, setMyLogo, setMyLocation, updateClinic, setStatus };
