const {
  z,
  text,
  optional,
  id,
  active,
} = require("../../utils/validation");

const doctorImage = z.string().max(450000).refine(value => {
  if (value === '') return true;
  if (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}, 'الصورة يجب أن تكون PNG أو JPEG أو WebP صالحة');

// البريد الإلكتروني اختياري: الفراغ أو المسافات تعني "بدون بريد"،
// وأي بريد مكتوب يجب أن يكون صحيحًا
const optionalEmail = z.preprocess(
  (value) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  },
  z.string().email('البريد الإلكتروني غير صحيح').max(254).optional(),
);

const schema = z
  .object({
    name: text,
    title: text,
    email: optionalEmail,
    specialtyId: id,
    bio: optional,
    image: doctorImage.optional().default(''),
    isActive: active.optional(),
  })
  .strict();

module.exports = { schema };
