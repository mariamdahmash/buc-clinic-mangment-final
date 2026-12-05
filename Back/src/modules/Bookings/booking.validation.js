const { z, text, id, active, time } = require("../../utils/validation");
const schema = z
  .object({
    // A booking may be sent without a schedule while the schedules are switched off:
    // then the clinic books on the doctor alone and no date/time is stored.
    scheduleId: id.optional(),
    doctorId: id.optional(),
    startTime: time.optional(),
    patientName: text,
    phone: z.string().regex(/^\+?[\d ()-]{8,20}$/),
    isActive: active,
  })
  .strict();
module.exports = { schema, publicBooking: schema.omit({ isActive: true }) };
