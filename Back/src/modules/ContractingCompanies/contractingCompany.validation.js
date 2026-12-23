const { z, text } = require('../../utils/validation');

// نفس مسار شعار العيادة: صورة مضغوطة من المتصفح (PNG/JPEG/WebP) أو رابط https، أو فراغ
const logoValue = z
  .string()
  .max(450000)
  .refine(
    (value) => value === '' || /^https?:\/\//i.test(value) || /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value),
    'الشعار يجب أن يكون صورة PNG أو JPEG أو WebP صالحة',
  );
const descriptionValue = z.string().trim().max(2000);

const schema = z
  .object({
    name: text,
    logo: logoValue.default(''),
    description: descriptionValue.default(''),
    isActive: z.boolean().optional(),
  })
  .strict();

// التعديل الجزئي: أي حقل مش مبعوت بيفضل زي ما هو (الشعار والوصف مش بيتمسحوا)
const update = z
  .object({
    name: text.optional(),
    logo: logoValue.optional(),
    description: descriptionValue.optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'لا توجد بيانات للتعديل');

module.exports = { schema, update };
