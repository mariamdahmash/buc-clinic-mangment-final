const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: (origin, done) => {
  const allowed = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',').map(s => s.trim());
  done(null, !origin || allowed.includes(origin));
} }));
app.use(express.json({ limit: '32kb', type: req => req.path !== '/api/v1/clinic/me/logo'
  && !(req.method === 'POST' && req.path === '/api/v1/contracting-companies')
  && !(req.method === 'PUT' && /^\/api\/v1\/contracting-companies\/[^/]+$/.test(req.path))
  && !(req.method === 'POST' && req.path === '/api/v1/clinics') && !(req.method === 'POST' && req.path === '/api/v1/doctors') && !(req.method === 'PUT' && /^\/api\/v1\/doctors\/[^/]+$/.test(req.path)) }));
app.use(rateLimit({ windowMs: 60000, limit: 200, standardHeaders: 'draft-8', legacyHeaders: false }));
app.use('/api/v1/auth', require('./modules/Auth/auth.routes'));
app.use('/api/v1/public', require('./modules/Public/public.routes'));
app.use('/api/v1', require('./modules/Clinics/clinic.routes'));
app.use('/api/v1/specialties', require('./modules/Specialties/specialty.routes'));
app.use('/api/v1/doctors', require('./modules/Doctors/doctor.routes'));
app.use('/api/v1/services', require('./modules/Services/service.routes'));
app.use('/api/v1/service-groups', require('./modules/ServiceGroups/serviceGroup.routes'));
app.use('/api/v1/contracting-companies', require('./modules/ContractingCompanies/contractingCompany.routes'));
app.use('/api/v1/schedules', require('./modules/Schedules/schedule.routes'));
app.use('/api/v1/bookings', require('./modules/Bookings/booking.routes'));
const { notFound, errorHandler } = require('../middlewares/error.middleware');
app.use(notFound);
app.use(errorHandler);
module.exports = app;
