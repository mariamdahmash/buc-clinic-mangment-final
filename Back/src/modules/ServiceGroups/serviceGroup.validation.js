const { z, text, id } = require('../../utils/validation');

const group = z.object({ name: text, isActive: z.boolean().optional(), showInServices: z.boolean().optional() }).strict();
// السعر اختياري: الفراغ أو غيابه يعني بدون سعر، وأي رقم مكتوب يجب أن يكون صحيحًا
const price = z.preprocess(
  (value) => (value === '' || value === undefined || value === null ? null : value),
  z.number().min(0).max(1000000).nullable(),
);
const item = z.object({ name: text, price, specialtyId: id.nullable().optional(), isActive: z.boolean().optional() }).strict();

// ربط كل خدمات المجموعة بتخصص واحد من قائمة تخصصات العيادة
const linkSpecialty = z.object({ specialtyId: id }).strict();

// إظهار/إخفاء مجموعة العيادة في قسم «خدمات المركز»
const servicesSection = z.object({ showInServices: z.boolean() }).strict();

module.exports = { group, item, linkSpecialty, servicesSection, groupUpdate: group.partial().refine(v => Object.keys(v).length > 0), itemUpdate: item.partial().refine(v => Object.keys(v).length > 0) };
