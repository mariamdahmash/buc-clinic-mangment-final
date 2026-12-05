const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0, default: 0 },
    // Optional link to one of the clinic's specialties.
    specialtyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Specialty', default: null },
    // A disabled service stays in the admin but is hidden from the public page.
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const serviceGroupSchema = new mongoose.Schema(
  {
    clinicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic', required: true, index: true },
    name: { type: String, required: true, trim: true },
    items: [itemSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('ServiceGroup', serviceGroupSchema);
