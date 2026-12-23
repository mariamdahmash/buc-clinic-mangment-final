const { DateTime } = require('luxon');
const clinicService = require('../Clinics/clinic.service');
const bookingService = require('../Bookings/booking.service');
const Specialty = require('../Specialties/specialty.model');
const Doctor = require('../Doctors/doctor.model');
const Service = require('../Services/service.model');
const ServiceGroup = require('../ServiceGroups/serviceGroup.model');
const Schedule = require('../Schedules/schedule.model');
const ContractingCompany = require('../ContractingCompanies/contractingCompany.model');

async function getClinicBySlug(slug) {
  const clinic = await clinicService.getActiveBySlug(slug);
  const clinicId = clinic.id;

  const specialties = await Specialty.find({ clinicId, isActive: true });
  const ids = specialties.map(s => s._id);
  const doctors = await Doctor.find({ clinicId, isActive: true, specialtyId: { $in: ids } }).select('-email').populate('specialtyId', 'name');
  const services = await Service.find({ clinicId, isActive: true, $or: [{ specialtyId: null }, { specialtyId: { $in: ids } }] });
  const contractingCompanies = await ContractingCompany.find({ clinicIds: clinicId, isActive: true })
    .sort({ createdAt: 1 })
    .select('name logo description');
  const schedules = await Schedule.find({ clinicId, isActive: true, doctorId: { $in: doctors.map(d => d._id) }, date: { $gte: DateTime.now().setZone('Africa/Cairo').toISODate() } }).sort({ date: 1, startTime: 1 });

  const groupDocs = await ServiceGroup.find({ clinicId, isActive: true })
    .sort({ createdAt: 1 })
    .select('name showInServices items._id items.name items.price items.specialtyId items.isActive');
  // A disabled service is hidden from the public page, and an empty group is dropped
  const serviceGroups = groupDocs
    .map((group) => ({
      ...group.toObject(),
      items: group.items.filter((item) => item.isActive !== false),
    }))
    .filter((group) => group.items.length > 0);
  return { clinic, specialties, doctors, services, serviceGroups, contractingCompanies, schedules };
}
async function getSlots(slug, scheduleId) {
  const clinic = await clinicService.getActiveBySlug(slug);
  return bookingService.getAvailableSlots(clinic.id, scheduleId);
}
async function createBooking(slug, data) {
  const clinic = await clinicService.getActiveBySlug(slug);
  const booking = await bookingService.create(clinic.id, { ...data, isActive: true });
  return {
    booking,
    confirmation: { reference: booking.bookingNumber, date: booking.date, startTime: booking.startTime },
  };
}
module.exports = { getClinicBySlug, getSlots, createBooking };
