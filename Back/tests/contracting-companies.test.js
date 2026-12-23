const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
process.env.JWT_SECRET = 'test-only-secret-'.repeat(4);
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../.cache/mongodb');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const M = require('../config/models');
const app = require('../src/app');
let db, clinic, adminToken, superToken, otherClinic, otherToken;
const auth = t => ({ Authorization: 'Bearer ' + t });
const api = (m, url, token, body) => { const r = request(app)[m]('/api/v1' + url); if (token) r.set(auth(token)); return body ? r.send(body) : r; };
const LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';

before(async () => {
  fs.mkdirSync(path.resolve(__dirname, '../.cache'), { recursive: true });
  const dbPath = fs.mkdtempSync(path.resolve(__dirname, '../.cache/test-db-'));
  db = await MongoMemoryReplSet.create({ replSet: { count: 1 }, instanceOpts: [{ launchTimeout: 60000, dbPath }] });
  await mongoose.connect(db.getUri());
  await Promise.all(Object.values(M).map(m => m.init()));
  clinic = await M.Clinic.create({ name: 'Partners clinic', slug: 'partners-clinic', address: 'Cairo', phoneNumbers: ['01000000000'] });
  const admin = await M.User.create({ name: 'Partners admin', email: 'pa@example.com', nationalId: '11111111111111', password: 'unused-hash', role: 'clinicadmin', clinicId: clinic.id });
  const root = await M.User.create({ name: 'root', email: 'proot@example.com', nationalId: '22222222222222', password: 'unused-hash', role: 'superadmin' });
  otherClinic = await M.Clinic.create({ name: 'Other partners', slug: 'other-partners', address: 'Giza', phoneNumbers: ['01000000009'] });
  const otherAdmin = await M.User.create({ name: 'Other admin', email: 'poa@example.com', nationalId: '33333333333333', password: 'unused-hash', role: 'clinicadmin', clinicId: otherClinic.id });
  adminToken = jwt.sign({ id: admin.id }, process.env.JWT_SECRET);
  superToken = jwt.sign({ id: root.id }, process.env.JWT_SECRET);
  otherToken = jwt.sign({ id: otherAdmin.id }, process.env.JWT_SECRET);
});
after(async () => { await mongoose.disconnect(); await db?.stop(); });

test('contracting companies: add, edit, delete, public page, other clinics blocked', async () => {
  // مطلوب تسجيل الدخول
  assert.equal((await api('get', '/contracting-companies')).status, 401);

  const created = await api('post', '/contracting-companies', adminToken, { name: 'شركة مصر للتأمين', description: 'خصم 20% على الكشف', logo: LOGO });
  assert.equal(created.status, 201);
  const id = created.body.data._id;
  assert.equal(created.body.data.isActive, true);
  assert.equal(String(created.body.data.clinicId), clinic.id);

  // الاسم مطلوب، والشعار لازم يكون صورة صالحة
  assert.equal((await api('post', '/contracting-companies', adminToken, { description: 'بدون اسم' })).status, 400);
  assert.equal((await api('post', '/contracting-companies', adminToken, { name: 'شركة', logo: 'javascript:alert(1)' })).status, 400);
  // مفيش حقول زيادة
  assert.equal((await api('post', '/contracting-companies', adminToken, { name: 'شركة', clinicIds: ['0'.repeat(24)] })).status, 400);

  // تظهر في الصفحة العامة
  let pub = await api('get', '/public/clinics/partners-clinic');
  assert.equal(pub.body.data.contractingCompanies.length, 1);
  assert.equal(pub.body.data.contractingCompanies[0].name, 'شركة مصر للتأمين');
  assert.equal(pub.body.data.contractingCompanies[0].description, 'خصم 20% على الكشف');
  assert.equal(pub.body.data.contractingCompanies[0].logo, LOGO);

  // تعديل الاسم بس بيسيب الشعار والوصف زي ما هما
  const renamed = await api('put', `/contracting-companies/${id}`, adminToken, { name: 'مصر للتأمين' });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.data.name, 'مصر للتأمين');
  assert.equal(renamed.body.data.logo, LOGO);
  assert.equal(renamed.body.data.description, 'خصم 20% على الكشف');
  assert.equal((await api('put', `/contracting-companies/${id}`, adminToken, {})).status, 400);

  // التعطيل بيخفيها من الصفحة العامة وبيسيبها في الداشبورد
  const off = await api('patch', `/contracting-companies/${id}/status`, adminToken, { isActive: false });
  assert.equal(off.status, 200);
  pub = await api('get', '/public/clinics/partners-clinic');
  assert.equal(pub.body.data.contractingCompanies.length, 0);
  assert.equal((await api('get', '/contracting-companies', adminToken)).body.data.length, 1);
  assert.equal((await api('get', '/public/clinics/other-partners')).body.data.contractingCompanies.length, 0);

  // عيادة تانية ممنوعة
  assert.equal((await api('put', `/contracting-companies/${id}`, otherToken, { name: 'hack' })).status, 404);
  assert.equal((await api('patch', `/contracting-companies/${id}/status`, otherToken, { isActive: true })).status, 404);
  assert.equal((await api('delete', `/contracting-companies/${id}`, otherToken)).status, 404);
  assert.equal((await api('get', '/contracting-companies', otherToken)).body.data.length, 0);

  // الحذف
  const removed = await api('delete', `/contracting-companies/${id}`, adminToken);
  assert.equal(removed.status, 200);
  assert.equal(removed.body.data.deleted, true);
  assert.equal((await api('get', '/contracting-companies', adminToken)).body.data.length, 0);
  assert.equal((await api('get', '/public/clinics/partners-clinic')).body.data.contractingCompanies.length, 0);

  // مدير النظام مش بيدخل مسارات العيادة
  assert.equal((await api('get', '/contracting-companies', superToken)).status, 403);
});

test('contracting companies: each clinic has its own companies, nothing is shared', async () => {
  // نفس الاسم في عيادتين = شركتين مستقلتين، لأن النظام ساس وكل عيادة لوحدها
  const mine = await api('post', '/contracting-companies', adminToken, { name: 'شركة بنفس الاسم' });
  const theirs = await api('post', '/contracting-companies', otherToken, { name: 'شركة بنفس الاسم' });
  assert.equal(mine.status, 201);
  assert.equal(theirs.status, 201);
  assert.notEqual(mine.body.data._id, theirs.body.data._id);
  assert.equal(String(theirs.body.data.clinicId), otherClinic.id);

  assert.equal((await api('get', '/contracting-companies', adminToken)).body.data.length, 1);
  assert.equal((await api('get', '/contracting-companies', otherToken)).body.data.length, 1);

  // حذف شركة عيادة مبيأثرش على شركة العيادة التانية
  const removed = await api('delete', `/contracting-companies/${mine.body.data._id}`, adminToken);
  assert.equal(removed.body.data.deleted, true);
  assert.equal((await api('get', '/public/clinics/partners-clinic')).body.data.contractingCompanies.length, 0);
  const otherPub = await api('get', '/public/clinics/other-partners');
  assert.equal(otherPub.body.data.contractingCompanies.length, 1);
  assert.equal(otherPub.body.data.contractingCompanies[0].name, 'شركة بنفس الاسم');
  await M.contractingCompanies.deleteMany({ name: 'شركة بنفس الاسم' });
});
