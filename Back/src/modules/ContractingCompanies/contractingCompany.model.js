const mongoose = require('mongoose');

const contractingCompanySchema = new mongoose.Schema(
  {
    // الشركة ممكن تتعاقد مع عيادة واحدة أو أكتر:
    // قائمة العيادات اللي الشركة بتظهر في صفحتها العامة
    clinicIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Clinic' }],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'الشركة لازم تكون مربوطة بعيادة واحدة على الأقل',
      },
    },
    name: { type: String, required: true, trim: true },
    // شعار اختياري: صورة مضغوطة (data URL) أو رابط صورة
    logo: { type: String, default: '' },
    // وصف اختياري: بيتكتب تحت اسم الشركة في الصفحة العامة
    description: { type: String, default: '' },
    // شركة متوقفة تفضل في الداشبورد وتختفي من الصفحة العامة
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// البحث في الصفحة العامة بفلتر العيادة على طول
contractingCompanySchema.index({ clinicIds: 1 });

module.exports = mongoose.model('ContractingCompany', contractingCompanySchema);
