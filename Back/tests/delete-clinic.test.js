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
let db, clinic, other, admin, root, adminToken, superToken;
const OLD = 'old-password-123456';
const auth = t => ({ Authorization: 'Bearer ' + t });
const del = (url, body, token) => request(app).delete('/api/v1' + url).set(auth(token)).send(body);
const patch = (url, body, token) => request(app).patch('/api/v1' + url).set(auth(token)).send(body);
const reload = async (id) => M.User.findById(id).select('+password');
before(async () => {
  fs.mkdirSync(path.resolve(__dirname, '../.cache'), { recursive: true });
  const dbPath = fs.mkdtempSync(path.resolve(__dirname, '../.cache/test-db-'));
  db = await MongoMemoryReplSet.create({ replSet: { count: 1 }, instanceOpts: [{ launchTimeout: 60000, dbPath }] });
  await mongoose.connect(db.getUri());
  await Promise.all(Object.values(M).map(m => m.init()));
  const hash = await bcrypt.hash(OLD, 4);
  other = await M.Clinic.create({ name: 'Other clinic', slug: 'other-clinic', address: 'Giza', phoneNumbers: ['01000000001'] });
  clinic = await M.Clinic.create({ name: 'Clinic', slug: 'clinic', address: 'Cairo', phoneNumbers: ['01000000000'] });
  admin = await M.User.create({ name: 'Admin', email: 'a@example.com', nationalId: '11111111111111', password: hash, role: 'clinicadmin', clinicId: clinic.id });
  await M.User.create({ name: 'Other', email: 'o@example.com', nationalId: '33333333333333', password: hash, role: 'clinicadmin', clinicId: other.id });
  root = await M.User.create({ name: 'root', email: 'root@example.com', nationalId: '22222222222222', password: hash, role: 'superadmin' });
  adminToken = jwt.sign({ id: admin.id }, process.env.JWT_SECRET);
  superToken = jwt.sign({ id: root.id }, process.env.JWT_SECRET);
});
after(async () => { await mongoose.disconnect(); await db?.stop(); });

const seed = (cid) => Promise.all(['specialties', 'doctors', 'services', 'serviceGroups', 'schedules', 'bookings'].map(k => M[k].collection.insertOne({ clinicId: new mongoose.Types.ObjectId(cid), email: `${k}-${new mongoose.Types.ObjectId()}@x.test`, slug: `s-${new mongoose.Types.ObjectId()}`, bookingNumber: `${new mongoose.Types.ObjectId()}` })));

test('delete clinic: preview shows counts, wrong password and wrong roles change nothing', async () => {
  await seed(clinic.id); await seed(clinic.id); await seed(other.id);
  const prev = await request(app).get(`/api/v1/clinics/${clinic.id}/delete-preview`).set(auth(superToken));
  assert.equal(prev.status, 200);
  assert.equal(prev.body.data.counts.doctors, 2);
  assert.equal(prev.body.data.counts.admins, 1);
  assert.equal((await request(app).get(`/api/v1/clinics/${clinic.id}/delete-preview`).set(auth(adminToken))).status, 403);
  assert.equal((await del('/clinics/' + clinic.id, { password: 'wrong-password-123' }, superToken)).status, 400);
  assert.equal((await del('/clinics/' + clinic.id, { password: OLD }, adminToken)).status, 403);
  assert.equal((await request(app).delete('/api/v1/clinics/' + clinic.id).send({ password: OLD })).status, 401);
  assert.equal((await del('/clinics/' + clinic.id, {}, superToken)).status, 400);
  assert.ok(await M.Clinic.findById(clinic.id));
  assert.equal(await M.doctors.countDocuments({ clinicId: clinic.id }), 2);
});

test('delete clinic: removes the clinic, its admin and all its data, and nothing else', async () => {
  const res = await del('/clinics/' + clinic.id, { password: OLD }, superToken);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.deleted.doctors, 2);
  assert.equal(await M.Clinic.findById(clinic.id), null);
  for (const k of ['specialties', 'doctors', 'services', 'serviceGroups', 'schedules', 'bookings'])
    assert.equal(await M[k].countDocuments({ clinicId: clinic.id }), 0, k);
  assert.equal(await M.User.findById(admin.id), null);
  const login = await request(app).post('/api/v1/auth/login').send({ nationalId: '11111111111111', password: OLD });
  assert.notEqual(login.status, 200);
  // other clinic and the super admin are untouched
  assert.ok(await M.Clinic.findById(other.id));
  assert.equal(await M.doctors.countDocuments({ clinicId: other.id }), 1);
  assert.equal(await M.bookings.countDocuments({ clinicId: other.id }), 1);
  assert.equal(await M.User.countDocuments({ clinicId: other.id }), 1);
  assert.ok(await M.User.findById(root.id));
  assert.equal((await del('/clinics/' + clinic.id, { password: OLD }, superToken)).status, 404);
});
