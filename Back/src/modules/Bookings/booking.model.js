const mongoose = require("mongoose");
const ref = (name) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: name,
  required: true,
});
const bookingSchema = new mongoose.Schema(
  {
    clinicId: ref("Clinic"),
    bookingNumber: { type: Number, min: 1 },
    scheduleId: { type: mongoose.Schema.Types.ObjectId, ref: "Schedule" },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor" },
    patientName: String,
    phone: String,
    startTime: String,
    date: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
bookingSchema.index(
  { scheduleId: 1, startTime: 1 },
  {
    name: 'scheduleId_1_startTime_1_dated',
    unique: true,
    partialFilterExpression: { isActive: true, scheduleId: { $exists: true } },
  },
);
bookingSchema.index(
  { clinicId: 1, bookingNumber: 1 },
  { unique: true, partialFilterExpression: { bookingNumber: { $type: "number" } } },
);
module.exports = mongoose.model("Booking", bookingSchema);
