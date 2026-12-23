const mongoose = require('mongoose');

const contractingCompanySchema = new mongoose.Schema(
  {
    // كل شركة تعاقد بتتضاف لعيادة واحدة بس: النظام ساس، فداشبورد بدر لوحده
    // وداشبورد الشروق لوحده، والشركة مش بتتشارك بين العيادات (قرارها ٢٣ ديسمبر)
    clinicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      required: true,
      index: true,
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

module.exports = mongoose.model('ContractingCompany', contractingCompanySchema);
