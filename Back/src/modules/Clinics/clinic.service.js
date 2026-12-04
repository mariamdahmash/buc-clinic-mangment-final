const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Clinic = require("./clinic.model");
const User = require("../Auth/user.model"); // 👈 تعديل مسار الموديل هنا
const { fail } = require("../../utils/errors");
const M = require("../../../config/models");

async function createClinicWithAdmin({ adminData, ...data }) {
  // 1. التحقق من عدم تكرار البريد أو الرقم القومي للمدير مسبقاً
  const existingUser = await User.findOne({
    $or: [{ email: adminData.email }, { nationalId: adminData.nationalId }],
  });
  if (existingUser) {
    fail("البريد الإلكتروني أو الرقم القومي للمدير مستخدم بالفعل", 400);
  }

  // 2. التحقق من عدم تكرار الـ Slug للعيادة
  const existingClinic = await Clinic.findOne({ slug: data.slug });
  if (existingClinic) {
    fail("رابط العيادة (Slug) مستخدم بالفعل، اختر رابطًا آخر", 400);
  }

  // 3. تشفير كلمة المرور
  const password = await bcrypt.hash(adminData.password, 12);

  // 4. إنشاء العيادة
  const clinic = await Clinic.create(data);

  try {
    // 5. إنشاء حساب المدير وربطه بالعيادة
    await User.create({
      ...adminData,
      password,
      role: "clinicadmin", // حسب المعتمد في user.model عندك
      clinicId: clinic._id,
    });

    return clinic;
  } catch (error) {
    // في حال فشل إنشاء المستخدم، نلغي العيادة لعدم ترك داتا معلقة
    await Clinic.findByIdAndDelete(clinic._id);
    throw error;
  }
}

const getAllClinics = async () => {
  const clinics = await Clinic.find().sort({ createdAt: -1 }).lean();
  const admins = await User.find({ role: "clinicadmin", clinicId: { $in: clinics.map((c) => c._id) } }).select("name nationalId clinicId").lean();
  const adminsByClinic = new Map(admins.map((a) => [String(a.clinicId), a]));
  return clinics.map((c) => {
    const admin = adminsByClinic.get(String(c._id));
    return { ...c, adminName: admin?.name || "", adminNationalId: admin?.nationalId || "" };
  });
};

const getMyClinic = (clinicId) => Clinic.findById(clinicId);

async function setMyLogo(clinicId, logo) {
  const clinic = await Clinic.findByIdAndUpdate(
    clinicId,
    { $set: { logo }, $inc: { mutationVersion: 1 } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!clinic) fail('العيادة غير موجودة', 404);
  return clinic;
}

async function setMyLocation(clinicId, googleMapsUrl) {
  const clinic = await Clinic.findByIdAndUpdate(
    clinicId,
    { $set: { 'location.googleMapsUrl': googleMapsUrl }, $inc: { mutationVersion: 1 } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!clinic) fail('العيادة غير موجودة', 404);
  return clinic;
}

async function updateClinic(clinicId, { name, phoneNumbers, adminName, adminNationalId, adminPassword }) {
  const existing = await Clinic.findById(clinicId);
  if (!existing) fail("العيادة غير موجودة", 404);
  const wantsAdminChange = adminName !== undefined || adminNationalId !== undefined || adminPassword !== undefined;
  // Check everything about the admin first, so a failure changes nothing.
  let admin = await User.findOne({ clinicId, role: "clinicadmin" });
  if (wantsAdminChange) {
    if (!admin) fail("حساب مدير العيادة غير موجود", 404);
    if (adminNationalId !== undefined && adminNationalId !== admin.nationalId
      && await User.exists({ nationalId: adminNationalId, _id: { $ne: admin._id } })) {
      fail("الرقم القومي مستخدم بالفعل", 400);
    }
  }
  const $set = {};
  if (name !== undefined) $set.name = name;
  if (phoneNumbers !== undefined) $set.phoneNumbers = phoneNumbers;
  let clinic = existing;
  if (wantsAdminChange) {
    if (adminName !== undefined) admin.name = adminName;
    if (adminNationalId !== undefined) admin.nationalId = adminNationalId;
    if (adminPassword !== undefined) admin.password = await bcrypt.hash(adminPassword, 12);
    try { await admin.save(); } catch (e) { if (e?.code === 11000) fail("الرقم القومي مستخدم بالفعل", 400); throw e; }
  }
  if (Object.keys($set).length) {
    clinic = await Clinic.findByIdAndUpdate(
      clinicId,
      { $set, $inc: { mutationVersion: 1 } },
      { returnDocument: "after", runValidators: true },
    );
  }
  return { ...clinic.toObject(), adminName: admin?.name || "", adminNationalId: admin?.nationalId || "" };
}

async function getActiveBySlug(slug) {
  const clinic = await Clinic.findOne({ slug, isActive: true });
  if (!clinic) fail("العيادة غير موجودة أو متوقفة", 404);
  return clinic;
}

async function setStatus(clinicId, isActive) {
  const clinic = await Clinic.findByIdAndUpdate(
    clinicId,
    { $set: { isActive }, $inc: { mutationVersion: 1 } },
    { returnDocument: "after" }
  );
  if (!clinic) fail("العيادة غير موجودة", 404);
  return clinic;
}

// Every collection that belongs to a clinic. Users are limited to clinic admins so a super admin is never touched.
const relatedFilters = (clinicId) => [
  ["bookings", M.bookings, { clinicId }],
  ["schedules", M.schedules, { clinicId }],
  ["doctors", M.doctors, { clinicId }],
  ["serviceGroups", M.serviceGroups, { clinicId }],
  ["services", M.services, { clinicId }],
  ["specialties", M.specialties, { clinicId }],
  ["admins", M.User, { clinicId, role: "clinicadmin" }],
];

async function getDeletePreview(clinicId) {
  const clinic = await Clinic.findById(clinicId).select("name");
  if (!clinic) fail("العيادة غير موجودة", 404);
  const counts = {};
  for (const [key, model, filter] of relatedFilters(clinic._id)) counts[key] = await model.countDocuments(filter);
  return { name: clinic.name, counts };
}

// Permanent delete. Related data goes first and the clinic last, so a failure midway can simply be retried.
async function deleteClinic(clinicId, superAdminId, password) {
  const root = await User.findById(superAdminId).select("+password");
  if (!root || !(await bcrypt.compare(password, root.password))) fail("كلمة المرور غير صحيحة", 400);
  const clinic = await Clinic.findById(clinicId).select("name");
  if (!clinic) fail("العيادة غير موجودة", 404);
  const deleted = {};
  for (const [key, model, filter] of relatedFilters(clinic._id)) deleted[key] = (await model.deleteMany(filter)).deletedCount;
  await Clinic.deleteOne({ _id: clinic._id });
  return { name: clinic.name, deleted };
}

module.exports = {
  getDeletePreview,
  deleteClinic,
  createClinicWithAdmin,
  getAllClinics,
  getMyClinic,
  setMyLogo,
  setMyLocation,
  updateClinic,
  getActiveBySlug,
  setStatus,
};
