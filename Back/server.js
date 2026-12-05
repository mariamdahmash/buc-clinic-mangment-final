require('dotenv').config();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 random characters');
const http = require('http');
const app = require('./src/app');
const { attachSocketServer } = require('./src/socket');
const connectDB = require('./config/db');
const seedSuperAdmin = require('./config/seed');
const Clinic = require('./src/modules/Clinics/clinic.model');
const Booking = require('./src/modules/Bookings/booking.model');
const Doctor = require('./src/modules/Doctors/doctor.model');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    // بريد الطبيب أصبح اختياريًا: الفهرس الفريد القديم كان يمنع أكثر من طبيب بدون بريد،
    // فنستبدله بفهرس فريد جزئي يتجاهل البريد الفارغ. يديره السيرفر مباشرة
    // لأن mongoose يرفض إنشاء فهرس بنفس الاسم بمواصفات مختلفة
    try {
      const doctorIndexes = await Doctor.collection.indexes();
      const legacyEmailIndex = doctorIndexes.find(
        (index) => index.key && index.key.email === 1 && !index.partialFilterExpression,
      );
      if (legacyEmailIndex) {
        await Doctor.collection.dropIndex(legacyEmailIndex.name);
        console.log('Dropped legacy unique index on doctor email');
      }
      await Doctor.collection.createIndex(
        { email: 1 },
        { unique: true, partialFilterExpression: { email: { $gt: '' } }, name: 'email_1' },
      );
    } catch (error) {
      console.error('Doctor email index setup skipped:', error.message);
    }
    // الحجز بدون ميعاد: الفهرس الفريد القديم (scheduleId + startTime) كان يمنع أكثر من
    // حجز بدون فترة زمنية، فنستبدله بفهرس فريد جزئي يتجاهل الحجوزات التي بلا فترة.
    // mongoose يرفض إنشاء فهرس بنفس الاسم بمواصفات مختلفة، فنحذف القديم أولًا.
    try {
      const bookingIndexes = await Booking.collection.indexes();
      const legacySlotIndex = bookingIndexes.find(
        (index) => index.key && index.key.scheduleId === 1 && index.key.startTime === 1
          && index.partialFilterExpression && !index.partialFilterExpression.scheduleId,
      );
      if (legacySlotIndex) {
        await Booking.collection.dropIndex(legacySlotIndex.name);
        console.log('Dropped legacy unique index on booking slot');
      }
    } catch (error) {
      console.error('Booking slot index setup skipped:', error.message);
    }
    await Promise.all(Object.values(require('./config/models')).map(model => model.init()));
    const clinics = await Clinic.find().select('+bookingSequence _id');
    await Promise.all(clinics.map(async (clinic) => {
      const latestBooking = await Booking.findOne({ clinicId: clinic._id, bookingNumber: { $type: 'number' } })
        .sort({ bookingNumber: -1 })
        .select('bookingNumber');
      await Clinic.updateOne(
        { _id: clinic._id },
        { $max: { bookingSequence: latestBooking?.bookingNumber || 0 } },
      );
    }));
    await seedSuperAdmin();

    console.log('Database connected successfully...');

    const server = http.createServer(app);
    const io = attachSocketServer(server);
    app.set('io', io);
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
    });
    process.on('unhandledRejection', (err) => {
      console.error('UNHANDLED REJECTION! 💥 Shutting down...', err);
      server.close(() => {
        process.exit(1);
      });
    });
  } catch (error) {
    console.error('Failed to connect to DB or start server:', error);
    process.exit(1);
  }
};

startServer();
