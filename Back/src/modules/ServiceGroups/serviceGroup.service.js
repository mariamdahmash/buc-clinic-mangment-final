const ServiceGroup = require('./serviceGroup.model');
const Specialty = require('../Specialties/specialty.model');
const { fail } = require('../../utils/errors');

async function checkSpecialty(clinicId, data) {
  if (data.specialtyId && !(await Specialty.exists({ _id: data.specialtyId, clinicId }))) fail('التخصص المختار غير تابع لهذه العيادة', 400);
}

async function findOwned(clinicId, groupId) {
  const group = await ServiceGroup.findOne({ _id: groupId, clinicId });
  if (!group) fail('المجموعة غير موجودة', 404);
  return group;
}

const getAll = (clinicId) => ServiceGroup.find({ clinicId }).sort({ createdAt: 1 });
const create = (clinicId, data) => ServiceGroup.create({ ...data, clinicId });

async function update(clinicId, groupId, data) {
  const group = await findOwned(clinicId, groupId);
  Object.assign(group, data);
  return group.save();
}

async function remove(clinicId, groupId) {
  await findOwned(clinicId, groupId);
  await ServiceGroup.deleteOne({ _id: groupId, clinicId });
  return { deleted: true };
}

async function addItem(clinicId, groupId, data) {
  const group = await findOwned(clinicId, groupId);
  await checkSpecialty(clinicId, data);
  group.items.push(data);
  return group.save();
}

async function updateItem(clinicId, groupId, itemId, data) {
  const group = await findOwned(clinicId, groupId);
  const item = group.items.id(itemId);
  if (!item) fail('الخدمة غير موجودة', 404);
  await checkSpecialty(clinicId, data);
  Object.assign(item, data);
  return group.save();
}

async function removeItem(clinicId, groupId, itemId) {
  const group = await findOwned(clinicId, groupId);
  const item = group.items.id(itemId);
  if (!item) fail('الخدمة غير موجودة', 404);
  item.deleteOne();
  return group.save();
}

// ربط كل الخدمات في المجموعة بتخصص واحد، وإرجاع عدد اللي اتغيّر فعلاً
async function linkSpecialty(clinicId, groupId, specialtyId) {
  const group = await findOwned(clinicId, groupId);
  await checkSpecialty(clinicId, { specialtyId });
  let linked = 0;
  group.items.forEach((item) => {
    if (String(item.specialtyId || '') !== String(specialtyId)) linked += 1;
    item.specialtyId = specialtyId;
  });
  await group.save();
  return { group, linked, total: group.items.length };
}

async function setStatus(clinicId, groupId, isActive) {
  const group = await findOwned(clinicId, groupId);
  group.isActive = isActive;
  return group.save();
}

// تخلي خدمات المجموعة تظهر في صفحة العيادة بس، ومش في «خدمات المركز»
async function setServicesSection(clinicId, groupId, showInServices) {
  const group = await findOwned(clinicId, groupId);
  group.showInServices = showInServices;
  return group.save();
}

async function setItemStatus(clinicId, groupId, itemId, isActive) {
  const group = await findOwned(clinicId, groupId);
  const item = group.items.id(itemId);
  if (!item) fail('الخدمة غير موجودة', 404);
  item.isActive = isActive;
  return group.save();
}

module.exports = { getAll, create, update, remove, addItem, updateItem, removeItem, linkSpecialty, setStatus, setServicesSection, setItemStatus };
