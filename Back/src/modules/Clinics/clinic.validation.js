const { z, text, password } = require('../../utils/validation');
const clinicLogoValue = z.string().max(450000).refine(
  value => value === '' || /^https?:\/\//i.test(value) || /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value),
  'الشعار يجب أن يكون صورة PNG أو JPEG أو WebP صالحة',
).default('');
const clinic = z.object({ name: text, slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).refine(v => !['login','clinic-admin','super-admin','api'].includes(v)), address: text, phoneNumbers: z.array(z.string().regex(/^\+?[\d ()-]{8,20}$/)).max(5), logo: clinicLogoValue,
  adminData: z.object({ name: text, email: z.email(), nationalId: z.string().regex(/^\d{14}$/), password, phone: z.string().max(20).default('') }).strict(),
}).strict();
const clinicUpdate = z.object({
  name: text.optional(),
  phoneNumbers: z.array(z.string().regex(/^\+?[\d ()-]{8,20}$/)).max(5).optional(),
  adminName: text.optional(),
  adminNationalId: z.string().trim().regex(/^\d{14}$/, 'الرقم القومي يجب أن يكون 14 رقمًا').optional(),
  adminPassword: password.optional(),
}).strict().refine(v => Object.keys(v).length > 0, 'لا توجد بيانات للتعديل');
const clinicLogo = z.object({ logo: clinicLogoValue }).strict();
const googleMapsUrl = z.string().max(2048).refine(value => {
  if (value === '') return true;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const isGoogleMapsHost = host === 'maps.app.goo.gl' || host === 'goo.gl'
      || host === 'google.com' || host.endsWith('.google.com')
      || host === 'google.com.eg' || host.endsWith('.google.com.eg');
    return url.protocol === 'https:' && isGoogleMapsHost;
  } catch {
    return false;
  }
}, 'أدخلي رابط Google Maps صحيحًا يبدأ بـ https://');
const clinicLocation = z.object({ googleMapsUrl }).strict();
const clinicDelete = z.object({ password: z.string().min(1).max(72) }).strict();
module.exports = { clinic, clinicUpdate, clinicLogo, clinicLocation, clinicDelete };
