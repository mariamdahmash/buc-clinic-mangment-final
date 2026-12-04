const { z, password } = require("../../utils/validation");
const login = z
  .object({
    nationalId: z.string().regex(/^\d{14}$/),
    password: z.string().min(1).max(72),
  })
  .strict();
const nationalId = z.string().trim().regex(/^\d{14}$/, 'الرقم القومي يجب أن يكون 14 رقمًا');
// Super admin changes their own national ID and/or password. The current password is always required.
const credentials = z
  .object({
    nationalId,
    currentPassword: z.string().min(1, 'اكتب كلمة المرور الحالية').max(72),
    newPassword: password.optional(),
    confirmPassword: z.string().max(72).optional(),
  })
  .strict()
  .refine((v) => v.newPassword === undefined || v.newPassword === v.confirmPassword, {
    message: 'تأكيد كلمة المرور غير مطابق',
    path: ['confirmPassword'],
  });
module.exports = { login, password, nationalId, credentials };
