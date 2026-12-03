const { z, text } = require('../../utils/validation');

const group = z.object({ name: text, isActive: z.boolean().optional() }).strict();
const item = z.object({ name: text, price: z.number().min(0).max(1000000) }).strict();

module.exports = { group, item, groupUpdate: group.partial().refine(v => Object.keys(v).length > 0), itemUpdate: item.partial().refine(v => Object.keys(v).length > 0) };
