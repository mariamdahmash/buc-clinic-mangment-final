const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
process.env.JWT_SECRET = 'test-only-secret-'.repeat(4);
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../.cache/mongodb');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const request = require('supertest');
const M = require('../config/models');
const app = require('../src/app');
let db, clinic, admin, root, adminToken, superToken;
const OLD = 'old-password-123456';
const auth = t => ({ Authorization: 'Bearer ' + t });
const patch = (url, body, token) => request(app).patch('/api/v1' + url).set(auth(token)).send(body);
const reload = async (id) => M.User.findById(id).select('+password');
before(async () => {
  fs.mkdirSync(path.resolve(__dirname, '../.cache'), { recursive: true });
  const dbPath = fs.mkdtempSync(path.resolve(__dirname, '../.cache/test-db-'));
  db = await MongoMemoryReplSet.create({ replSet: { count: 1 }, instanceOpts: [{ launchTimeout: 60000, dbPath }] });
  await mongoose.connect(db.getUri());
  await Promise.all(Object.values(M).map(m => m.init()));
  const hash = await bcrypt.hash(OLD, 4);
  clinic = await M.Clinic.create({ name: 'Clinic', slug: 'clinic', address: 'Cairo', phoneNumbers: ['01000000000'] });
  admin = await M.User.create({ name: 'Admin', email: 'a@example.com', nationalId: '11111111111111', password: hash, role: 'clinicadmin', clinicId: clinic.id });
  await M.User.create({ name: 'Other', email: 'o@example.com', nationalId: '33333333333333', password: hash, role: 'clinicadmin', clinicId: new mongoose.Types.ObjectId() });
  root = await M.User.create({ name: 'root', email: 'root@example.com', nationalId: '22222222222222', password: hash, role: 'superadmin' });
  adminToken = jwt.sign({ id: admin.id }, process.env.JWT_SECRET);
  superToken = jwt.sign({ id: root.id }, process.env.JWT_SECRET);
});
after(async () => { await mongoose.disconnect(); await db?.stop(); });

test('GET /auth/me returns the super admin national ID, and only to the super admin', async () => {
  const res = await request(app).get('/api/v1/auth/me').set(auth(superToken));
  assert.equal(res.status, 200);
  assert.equal(res.body.data.nationalId, '22222222222222');
  assert.equal(res.body.data.password, undefined);
  assert.equal((await request(app).get('/api/v1/auth/me').set(auth(adminToken))).status, 403);
  assert.equal((await request(app).get('/api/v1/auth/me')).status, 401);
});

test('credentials: rejects wrong current password, mismatch, weak password, bad ID, duplicate ID, no change', async () => {
  const base = { nationalId: '22222222222222', currentPassword: OLD };
  const url = '/auth/me/credentials';
  assert.equal((await patch(url, { ...base, currentPassword: 'nope-nope-nope', newPassword: 'brand-new-password-1', confirmPassword: 'brand-new-password-1' }, superToken)).status, 400);
  assert.equal((await patch(url, { ...base, newPassword: 'brand-new-password-1', confirmPassword: 'different-password-1' }, superToken)).status, 400);
  assert.equal((await patch(url, { ...base, newPassword: 'short', confirmPassword: 'short' }, superToken)).status, 400);
  assert.equal((await patch(url, { ...base, nationalId: '123' }, superToken)).status, 400);
  assert.equal((await patch(url, { ...base, nationalId: '11111111111111' }, superToken)).status, 400);
  assert.equal((await patch(url, base, superToken)).status, 400);
  assert.equal((await patch(url, { ...base, extra: 1 }, superToken)).status, 400);
  const after = await reload(root.id);
  assert.equal(after.nationalId, '22222222222222');
  assert.ok(await bcrypt.compare(OLD, after.password));
});

test('credentials: only the super admin can use it', async () => {
  const body = { nationalId: '99999999999999', currentPassword: OLD };
  assert.equal((await patch('/auth/me/credentials', body, adminToken)).status, 403);
  assert.equal((await request(app).patch('/api/v1/auth/me/credentials').send(body)).status, 401);
  assert.equal((await reload(admin.id)).nationalId, '11111111111111');
});

test('credentials: changes the national ID and password, hashed, and login works with the new ones', async () => {
  const NEW = 'brand-new-password-1';
  const res = await patch('/auth/me/credentials', { nationalId: '44444444444444', currentPassword: OLD, newPassword: NEW, confirmPassword: NEW }, superToken);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.nationalId, '44444444444444');
  const saved = await reload(root.id);
  assert.notEqual(saved.password, NEW);
  assert.ok(await bcrypt.compare(NEW, saved.password));
  const ok = await request(app).post('/api/v1/auth/login').send({ nationalId: '44444444444444', password: NEW });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.user.role, 'superadmin');
  assert.equal((await request(app).post('/api/v1/auth/login').send({ nationalId: '22222222222222', password: OLD })).status, 401);
});

test('credentials: can change only the password, or only the ID', async () => {
  const PW1 = 'brand-new-password-1', PW2 = 'another-new-password-2';
  let res = await patch('/auth/me/credentials', { nationalId: '44444444444444', currentPassword: PW1, newPassword: PW2, confirmPassword: PW2 }, superToken);
  assert.equal(res.status, 200);
  res = await patch('/auth/me/credentials', { nationalId: '55555555555555', currentPassword: PW2 }, superToken);
  assert.equal(res.status, 200);
  const saved = await reload(root.id);
  assert.equal(saved.nationalId, '55555555555555');
  assert.ok(await bcrypt.compare(PW2, saved.password));
});

test('clinic edit: super admin changes admin national ID, name and password; clinic fields too', async () => {
  const NEW = 'clinic-admin-new-pass-1';
  const res = await patch('/clinics/' + clinic.id, { name: 'Renamed', adminName: 'New Admin', adminNationalId: '66666666666666', adminPassword: NEW }, superToken);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.name, 'Renamed');
  assert.equal(res.body.data.adminName, 'New Admin');
  assert.equal(res.body.data.adminNationalId, '66666666666666');
  assert.equal(res.body.data.adminPassword, undefined);
  const saved = await reload(admin.id);
  assert.equal(saved.nationalId, '66666666666666');
  assert.notEqual(saved.password, NEW);
  assert.ok(await bcrypt.compare(NEW, saved.password));
  const login = await request(app).post('/api/v1/auth/login').send({ nationalId: '66666666666666', password: NEW });
  assert.equal(login.status, 200);
  assert.equal(login.body.data.user.role, 'clinicadmin');
  const list = await request(app).get('/api/v1/clinics').set(auth(superToken));
  const row = list.body.data.find(c => c._id === clinic.id);
  assert.equal(row.adminNationalId, '66666666666666');
  assert.equal(row.adminPassword, undefined);
});

test('clinic edit: no password change when adminPassword is not sent; bad or duplicate ID changes nothing', async () => {
  const before = await reload(admin.id);
  let res = await patch('/clinics/' + clinic.id, { adminName: 'Only name' }, superToken);
  assert.equal(res.status, 200);
  assert.equal((await reload(admin.id)).password, before.password);
  res = await patch('/clinics/' + clinic.id, { name: 'Should not apply', adminNationalId: '33333333333333' }, superToken);
  assert.equal(res.status, 400);
  assert.equal((await patch('/clinics/' + clinic.id, { adminNationalId: '12' }, superToken)).status, 400);
  assert.equal((await patch('/clinics/' + clinic.id, { adminPassword: 'short' }, superToken)).status, 400);
  assert.notEqual((await M.Clinic.findById(clinic.id)).name, 'Should not apply');
  assert.equal((await reload(admin.id)).nationalId, '66666666666666');
  assert.equal((await patch('/clinics/' + clinic.id, { adminNationalId: '77777777777777' }, adminToken)).status, 403);
});
