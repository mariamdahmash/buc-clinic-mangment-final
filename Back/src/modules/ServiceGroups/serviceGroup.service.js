const ServiceGroup = require('./serviceGroup.model');
const { fail } = require('../../utils/errors');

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
  group.items.push(data);
  return group.save();
}

async function updateItem(clinicId, groupId, itemId, data) {
  const group = await findOwned(clinicId, groupId);
  const item = group.items.id(itemId);
  if (!item) fail('الخدمة غير موجودة', 404);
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

module.exports = { getAll, create, update, remove, addItem, updateItem, removeItem };
