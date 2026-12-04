const User = require('./user.model');
const Clinic = require('../Clinics/clinic.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { fail } = require('../../utils/errors');
async function login(data) {
  const user = await User.findOne({ nationalId: data.nationalId }).select('+password');
  if (!user || !await bcrypt.compare(data.password, user.password)) fail('بيانات الدخول غير صحيحة', 401);
  if (user.role === 'clinicadmin' && !await Clinic.exists({ _id: user.clinicId, isActive: true })) fail('العيادة غير متاحة', 403);
  if (!['clinicadmin', 'superadmin'].includes(user.role)) fail('غير مصرح بالدخول', 403);
  return { token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '8h', algorithm: 'HS256' }), user: { _id: user.id, name: user.name, role: user.role, clinicId: user.clinicId } };
}
async function getMe(user) {
  return { _id: user.id, name: user.name, role: user.role, nationalId: user.nationalId };
}
async function updateCredentials(userId, { nationalId, currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password');
  if (!user) fail('الجلسة غير صالحة', 401);
  if (!await bcrypt.compare(currentPassword, user.password)) fail('كلمة المرور الحالية غير صحيحة', 400);
  const idChanged = nationalId !== user.nationalId;
  if (!idChanged && newPassword === undefined) fail('لا توجد تغييرات للحفظ', 400);
  if (idChanged && await User.exists({ nationalId, _id: { $ne: user._id } })) fail('الرقم القومي مستخدم بالفعل', 400);
  if (idChanged) user.nationalId = nationalId;
  if (newPassword !== undefined) user.password = await bcrypt.hash(newPassword, 12);
  try { await user.save(); } catch (e) { if (e?.code === 11000) fail('الرقم القومي مستخدم بالفعل', 400); throw e; }
  return getMe(user);
}
module.exports = { login, getMe, updateCredentials };
