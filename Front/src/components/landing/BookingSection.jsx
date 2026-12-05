import { useEffect, useRef, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, UserRound, Phone } from 'lucide-react';
import { apiRequest } from '../../api/http';
import { connectPublicSocket } from '../../api/socket';

// Temporary: the day choice and the available-times part of the booking are switched off
// while the schedules are being rebuilt. Flip this back to true to restore them.
const SCHEDULE_ENABLED = false;

export default function BookingSection({ clinic, doctors = [], schedules = [] }) {
  const [specialty, setSpecialty] = useState('');
  const [doctor, setDoctor] = useState('');
  const [schedule, setSchedule] = useState('');
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [form, setForm] = useState({ patientName: '', phone: '', startTime: '' });
  const selectedTimeRef = useRef('');
  const base = `/public/clinics/${encodeURIComponent(clinic.slug)}`;
  const specialties = [...new Map(doctors.map((item) => item.specialtyId).filter((item) => item && typeof item === 'object').map((item) => [item._id, item])).values()];
  const listedDoctors = doctors.filter((item) => !specialty || String(item.specialtyId?._id || item.specialtyId) === specialty);

  useEffect(() => {
    let cancelled = false;
    setSlots([]);
    setForm((current) => ({ ...current, startTime: '' }));
    if (!schedule) { setLoading(false); return undefined; }
    setLoading(true);
    setError('');
    apiRequest(`${base}/slots/${schedule}`)
      .then((available) => { if (!cancelled) setSlots(available); })
      .catch((requestError) => { if (!cancelled) setError(requestError.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [schedule, base, refresh]);

  useEffect(() => {
    selectedTimeRef.current = form.startTime;
  }, [form.startTime]);

  useEffect(() => {
    const socket = connectPublicSocket(clinic.slug);
    socket.on('booking:slot-taken', ({ scheduleId: bookedScheduleId, startTime }) => {
      if (String(bookedScheduleId) !== String(schedule)) return;
      setSlots((current) => current.filter((time) => time !== startTime));
      if (selectedTimeRef.current === startTime) {
        selectedTimeRef.current = '';
        setForm((current) => ({ ...current, startTime: '' }));
        setError('تم حجز هذا الموعد للتو. اختاري وقتًا متاحًا آخر.');
      }
    });
    return () => socket.disconnect();
  }, [clinic.slug, schedule]);

  const doctorSchedules = schedules.filter((item) => String(item.doctorId?._id || item.doctorId) === doctor && item.isActive !== false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = SCHEDULE_ENABLED
        ? { ...form, scheduleId: schedule }
        : { patientName: form.patientName, phone: form.phone, doctorId: doctor };
      const result = await apiRequest(`${base}/bookings`, { method: 'POST', body });
      setSuccess(result);
      setForm({ patientName: '', phone: '', startTime: '' });
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
      if (requestError.status === 409) setRefresh((value) => value + 1);
    } finally { setBusy(false); }
  }

  return (
    <section id="booking" className="landing-booking-card" aria-labelledby="booking-title" dir="rtl">
      {success ? (
        <div className="landing-booking-success" role="status"><span><CheckCircle2 size={28} /></span><h3 id="booking-title">تم تسجيل حجزك</h3>{success.date && <p>{success.date} · الساعة {success.startTime}</p>}<small>رقم الحجز: {success.reference}</small><p>احتفظ برقم الحجز وتواصل مع العيادة عند الرغبة في تغييره.</p><button type="button" onClick={() => setSuccess(null)}>حجز موعد آخر</button></div>
      ) : (
        <form onSubmit={submit}>
          <div className="landing-booking-heading"><span><CalendarDays size={22} /></span><div><h2 id="booking-title">حجز موعد</h2><p>احجز موعدك بسهولة في خطوات بسيطة</p></div></div>
          <label>اختر التخصص
            <select value={specialty} disabled={busy} onChange={(event) => { setSpecialty(event.target.value); setDoctor(''); setSchedule(''); }}><option value="">كل التخصصات</option>{specialties.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select>
          </label>
          <label>اختر الطبيب
            <select required value={doctor} disabled={busy} onChange={(event) => { setDoctor(event.target.value); setSchedule(''); }}><option value="">اختر الطبيب</option>{listedDoctors.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select>
          </label>
          {SCHEDULE_ENABLED && (
            <>
              <label>اختر موعدًا متاحًا
                <select required value={schedule} disabled={!doctor || busy} onChange={(event) => setSchedule(event.target.value)}><option value="">اختر اليوم</option>{doctorSchedules.map((item) => <option key={item._id} value={item._id}>{formatDate(item.date)} · {item.startTime}–{item.endTime}</option>)}</select>
              </label>
              <div className="landing-available-title"><Clock3 size={16} /> المواعيد المتاحة</div>
              {loading ? <p className="landing-slot-note">جارٍ تحميل الأوقات...</p> : <div className="landing-time-slots">{slots.map((time) => <button type="button" key={time} className={form.startTime === time ? 'selected' : ''} onClick={() => setForm((current) => ({ ...current, startTime: time }))}>{time}</button>)}{schedule && !slots.length && !error && <p className="landing-slot-note">لا توجد أوقات متاحة في هذه الفترة.</p>}</div>}
            </>
          )}
          <input type="hidden" value={form.startTime} />
          <div className="landing-booking-fields"><label><UserRound size={15} /> الاسم<input autoComplete="name" required maxLength={200} placeholder="اكتب اسمك" value={form.patientName} onChange={(event) => setForm((current) => ({ ...current, patientName: event.target.value }))} /></label><label><Phone size={15} /> رقم التواصل<input type="tel" autoComplete="tel" required pattern="[+0-9 ()\\-]{8,20}" maxLength={20} placeholder="01xxxxxxxxx" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} /></label></div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button className="landing-booking-submit" disabled={busy || loading || (SCHEDULE_ENABLED && !form.startTime)}>{busy ? 'جارٍ تأكيد الحجز...' : 'تأكيد الحجز'} <CalendarDays size={18} /></button>
        </form>
      )}
    </section>
  );
}

function formatDate(value) {
  if (!value) return 'اختر التاريخ';
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}
