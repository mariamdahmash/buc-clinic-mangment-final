const ContractingCompany = require('./contractingCompany.model');
const { fail } = require('../../utils/errors');

const getAll = (clinicId) => ContractingCompany.find({ clinicIds: clinicId }).sort({ createdAt: 1 });

// الشركة بتتضاف على عيادة المستخدم الحالية.
// clinicIds قائمة، فلو العيادة اتحدد إنها مشتركة بين أكتر من عيادة، البيانات جاهزة من غير تغيير سكيما.
const create = (clinicId, data) => ContractingCompany.create({ ...data, clinicIds: [clinicId] });

async function findOwned(clinicId, companyId) {
  const company = await ContractingCompany.findOne({ _id: companyId, clinicIds: clinicId });
  if (!company) fail('الشركة غير موجودة', 404);
  return company;
}

async function update(clinicId, companyId, data) {
  const company = await findOwned(clinicId, companyId);
  Object.assign(company, data);
  return company.save();
}

// شركة مشتركة بين أكتر من عيادة: بنفصلها عن العيادة دي بس، ومش بنمسحها من العيادات التانية
async function remove(clinicId, companyId) {
  const company = await findOwned(clinicId, companyId);
  if (company.clinicIds.length > 1) {
    company.clinicIds = company.clinicIds.filter((id) => String(id) !== String(clinicId));
    await company.save();
    return { deleted: false, detached: true };
  }
  await ContractingCompany.deleteOne({ _id: companyId });
  return { deleted: true, detached: false };
}

async function setStatus(clinicId, companyId, isActive) {
  const company = await findOwned(clinicId, companyId);
  company.isActive = isActive;
  return company.save();
}

module.exports = { getAll, create, update, remove, setStatus };
