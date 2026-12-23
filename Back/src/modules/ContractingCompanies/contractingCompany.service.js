const ContractingCompany = require('./contractingCompany.model');
const { fail } = require('../../utils/errors');

const getAll = (clinicId) => ContractingCompany.find({ clinicId }).sort({ createdAt: 1 });

// الشركة بتتضاف على عيادة المستخدم الحالية بس: مفيش مشاركة بين العيادات
const create = (clinicId, data) => ContractingCompany.create({ ...data, clinicId });

async function findOwned(clinicId, companyId) {
  const company = await ContractingCompany.findOne({ _id: companyId, clinicId });
  if (!company) fail('الشركة غير موجودة', 404);
  return company;
}

async function update(clinicId, companyId, data) {
  const company = await findOwned(clinicId, companyId);
  Object.assign(company, data);
  return company.save();
}

async function remove(clinicId, companyId) {
  await findOwned(clinicId, companyId);
  await ContractingCompany.deleteOne({ _id: companyId, clinicId });
  return { deleted: true };
}

async function setStatus(clinicId, companyId, isActive) {
  const company = await findOwned(clinicId, companyId);
  company.isActive = isActive;
  return company.save();
}

module.exports = { getAll, create, update, remove, setStatus };
