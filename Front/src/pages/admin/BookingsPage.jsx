import { Fragment, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  CircleX,
  Clock3,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useAdminResource } from "../../hooks/useAdminResource";

export default function BookingsPage() {
  const { items, allData, loading, load, busy, error, setError, notice, setNotice, createItem, updateItem, toggleStatus, deleteItem } = useAdminResource("bookings");
  const doctors = allData.doctors || [];
  const schedules = allData.schedules || [];
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [doctorFilter, setDoctorFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [scheduleId, setScheduleId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [isActive, setIsActive] = useState(true);

  const doctorById = useMemo(() => new Map(doctors.map((doctor) => [idOf(doctor), doctor])), [doctors]);
  const scheduleById = useMemo(() => new Map(schedules.map((schedule) => [idOf(schedule), schedule])), [schedules]);
  const getDoctor = (value) => doctorById.get(idOf(value)) || (value && typeof value === "object" ? value : null);
  const getDoctorName = (value) => getDoctor(value)?.name || "طبيب";
  const getSchedule = (booking) => scheduleById.get(idOf(booking.scheduleId)) || null;
  const getServiceName = (booking) => {
    const doctor = getDoctor(booking.doctorId);
    const specialty = doctor?.specialtyId;
    return specialty && typeof specialty === "object" ? specialty.name || "" : (allData.specialties || []).find((item) => idOf(item) === idOf(specialty))?.name || "";
  };
  const bookingDate = (booking) => booking.date || getSchedule(booking)?.date || "";
  const bookingTime = (booking) => booking.startTime || "";
  const today = cairoDateKey(new Date());
  const nowTime = cairoTime(new Date());
  const totalActive = items.filter((item) => item.isActive !== false).length;
  const canceled = items.length - totalActive;
  const todayCount = items.filter((item) => bookingDate(item) === today).length;
  const filtered = items.filter((item) => {
    const date = bookingDate(item);
    const haystack = `${item.patientName || ""} ${item.phone || ""} ${date} ${getDoctorName(item.doctorId)} ${getServiceName(item)}`.toLowerCase();
    const statusOk = statusFilter === "all" || (statusFilter === "active" ? item.isActive !== false : item.isActive === false);
    return haystack.includes(query.trim().toLowerCase()) && statusOk && (doctorFilter === "all" || idOf(item.doctorId) === doctorFilter) && (!dateFrom || date >= dateFrom) && (!dateTo || date <= dateTo);
  }).sort((a, b) => `${bookingDate(b)} ${bookingTime(b)}`.localeCompare(`${bookingDate(a)} ${bookingTime(a)}`));

  function getAvailableSlots() {
    const schedule = scheduleById.get(scheduleId);
    if (!schedule) return [];
    const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    const slots = [];
    for (let minute = toMinutes(schedule.startTime); minute + schedule.slotMinutes <= toMinutes(schedule.endTime); minute += schedule.slotMinutes) {
      const formatted = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
      const taken = items.some((booking) => idOf(booking._id) !== editingId && booking.isActive !== false && idOf(booking.scheduleId) === scheduleId && booking.startTime === formatted);
      if (!taken) slots.push(formatted);
    }
    return slots;
  }
  function openNew() {
    setEditingId(null); setPatientName(""); setPhone(""); setScheduleId(""); setStartTime(""); setIsActive(true); setError(""); setNotice(""); setIsFormOpen(true);
  }
  function openEdit(item) {
    setEditingId(item._id); setPatientName(item.patientName || ""); setPhone(item.phone || ""); setScheduleId(idOf(item.scheduleId)); setStartTime(item.startTime || ""); setIsActive(item.isActive !== false); setError(""); setNotice(""); setIsFormOpen(true);
  }
  async function handleSubmit(event) {
    event.preventDefault();
    const payload = { patientName, phone, scheduleId, startTime, isActive };
    const ok = editingId ? await updateItem(editingId, payload) : await createItem(payload);
    if (ok) setIsFormOpen(false);
  }
  function exportCsv() {
    const rows = [["المريض", "رقم التواصل", "الطبيب", "التخصص", "التاريخ", "الوقت", "الحالة"], ...filtered.map((item) => [item.patientName, item.phone, getDoctorName(item.doctorId), getServiceName(item), bookingDate(item), bookingTime(item), item.isActive === false ? "ملغى" : "نشط"])];
    const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "buc-bookings.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="clinic-resource-page">
      <section className="clinic-resource-hero clinic-resource-hero--bookings"><div className="clinic-resource-hero__copy"><span>إدارة العيادة</span><h2>إدارة الحجوزات</h2><p>تابع مواعيد المرضى وحدّث حالتها بسهولة.</p></div></section>
      <section className="schedule-stat-grid booking-stat-grid" aria-label="ملخص الحجوزات">
        <BookingStat icon={<CalendarCheck size={22} />} label="إجمالي الحجوزات" value={items.length} tone="blue" />
        <BookingStat icon={<CheckCircle2 size={22} />} label="حجوزات نشطة" value={totalActive} tone="green" />
        <BookingStat icon={<CheckCircle2 size={22} />} label="حجوزات مكتملة" value={items.filter((item) => item.isActive !== false && isPast(item, bookingDate(item), bookingTime(item), today, nowTime)).length} tone="amber" />
        <BookingStat icon={<CircleX size={22} />} label="حجوزات ملغاة" value={canceled} tone="rose" />
      </section>
      {(error || notice) && <div className="specialty-feedback-stack">{error && <div className="form-error" role="alert">{error}</div>}{notice && <div className="form-success" role="status">{notice}</div>}</div>}

      {isFormOpen && <section className="specialty-editor-card schedule-editor-card"><div className="specialty-editor-heading"><div><span>{editingId ? "تحديث البيانات" : "حجز جديد"}</span><h3>{editingId ? "تعديل الحجز" : "إضافة حجز"}</h3></div><button className="icon-button" type="button" onClick={() => setIsFormOpen(false)} disabled={busy} aria-label="إغلاق النموذج"><X size={19} /></button></div>
        <form onSubmit={handleSubmit} className="admin-form"><div className="schedule-form-grid booking-form-grid">
          <label className="field-label">اسم المريض <i>*</i><input type="text" required value={patientName} onChange={(event) => setPatientName(event.target.value)} /></label>
          <label className="field-label">رقم التواصل <i>*</i><input type="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
          <label className="field-label">فترة العمل <i>*</i><select required value={scheduleId} onChange={(event) => { setScheduleId(event.target.value); setStartTime(""); }}><option value="">اختر فترة العمل</option>{schedules.filter((schedule) => schedule.isActive !== false || idOf(schedule) === scheduleId).map((schedule) => <option key={schedule._id} value={schedule._id}>{getDoctorName(schedule.doctorId)} · {schedule.date} · {schedule.startTime}–{schedule.endTime}</option>)}</select></label>
          <label className="field-label">وقت الكشف <i>*</i><select required value={startTime} onChange={(event) => setStartTime(event.target.value)} disabled={!scheduleId}><option value="">اختر الوقت المتاح</option>{getAvailableSlots().map((slot) => <option key={slot} value={slot}>{slot}</option>)}</select></label>
        </div><div className="specialty-editor-actions"><button type="button" className="secondary-button" disabled={busy} onClick={() => setIsFormOpen(false)}>إلغاء</button><button className="primary-button" disabled={busy || !schedules.length}>{busy ? "جارٍ الحفظ..." : "تأكيد الحجز"}</button></div></form>
      </section>}

      <section className="specialty-table-panel booking-table-panel">
        <div className="specialty-panel-heading"><div><span>قائمة المرضى</span><h2><CalendarDays size={21} /> سجلات الحجوزات</h2></div><button className="primary-button specialty-add-button" disabled={busy || loading || !schedules.length} onClick={openNew}><Plus size={18} /> إضافة حجز جديد</button></div>
        <div className="booking-toolbar">
          <label className="specialty-search"><Search size={18} /><input placeholder="ابحث باسم المريض أو الرقم أو الطبيب..." value={query} onChange={(event) => setQuery(event.target.value)} aria-label="البحث في الحجوزات" /></label>
          <label className="specialty-filter"><SlidersHorizontal size={17} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="حالة الحجز"><option value="all">كل الحالات</option><option value="active">نشطة</option><option value="inactive">ملغاة</option></select></label>
          <label className="specialty-filter"><Stethoscope size={17} /><select value={doctorFilter} onChange={(event) => setDoctorFilter(event.target.value)} aria-label="تصفية حسب الطبيب"><option value="all">كل الأطباء</option>{doctors.map((doctor) => <option key={doctor._id} value={doctor._id}>{doctor.name}</option>)}</select></label>
          <label className="booking-date-filter"><span>من</span><input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} aria-label="من تاريخ" /></label>
          <label className="booking-date-filter"><span>إلى</span><input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} aria-label="إلى تاريخ" /></label>
          <button className="specialty-refresh" disabled={loading || busy} onClick={load}><RefreshCw size={16} className={loading ? "spin" : ""} /> تحديث</button>
          <button className="booking-export" onClick={exportCsv} disabled={!filtered.length}><Download size={16} /> تصدير البيانات</button>
        </div>
        {loading ? <div className="specialty-empty-state">جارٍ تحميل الحجوزات...</div> : filtered.length === 0 ? <div className="specialty-empty-state"><span><CalendarCheck size={25} /></span><h3>{query || dateFrom || dateTo ? "لا توجد نتائج مطابقة" : "لا توجد حجوزات مسجلة بعد"}</h3><p>غيّر البحث أو عوامل التصفية، أو أضف حجزًا جديدًا.</p></div> : <div className="specialty-table-wrap"><table className="booking-table"><thead><tr><th>#</th><th>المريض</th><th>رقم التواصل</th><th>الطبيب</th><th>التخصص</th><th>التاريخ</th><th>الوقت</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>{filtered.map((item, index) => { const doctor = getDoctor(item.doctorId); const date = bookingDate(item); const time = bookingTime(item); const done = isPast(item, date, time, today, nowTime); return <Fragment key={item._id}><tr>
          <td className="booking-index">{index + 1}</td><td><div className="booking-person-cell"><span>{doctor?.image ? <img src={doctor.image} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <UserRound size={17} />}</span><strong>{item.patientName}</strong></div></td><td dir="ltr" className="booking-phone">{item.phone}</td><td>{getDoctorName(item.doctorId)}</td><td>{getServiceName(item) || "—"}</td><td dir="ltr">{date || "بدون ميعاد"}</td><td dir="ltr">{time || "—"}</td><td><span className={`booking-state ${item.isActive === false ? "is-canceled" : done ? "is-done" : "is-active"}`}><i />{item.isActive === false ? "ملغاة" : done ? "مكتملة" : "نشطة"}</span></td><td><div className="specialty-row-actions"><button className="specialty-action more" title="تعديل" aria-label="تعديل الحجز" disabled={busy} onClick={() => openEdit(item)}><Pencil size={15} /></button><button className={`specialty-action ${item.isActive === false ? "activate" : "pause"}`} title={item.isActive === false ? "إعادة التفعيل" : "إلغاء الحجز"} aria-label={item.isActive === false ? "إعادة تفعيل الحجز" : "إلغاء الحجز"} disabled={busy} onClick={() => toggleStatus(item)}>{item.isActive === false ? <CheckCircle2 size={15} /> : <CircleX size={15} />}</button><button className="specialty-action delete" title="حذف" aria-label="حذف سجل الحجز" disabled={busy} onClick={() => setDeletingId(item._id)}><Trash2 size={15} /></button></div>
          </td>
        </tr>{deletingId === item._id && <tr className="booking-delete-row"><td colSpan={9}><div className="booking-delete-confirm" role="alert"><strong>حذف سجل الحجز نهائيًا؟</strong><button className="secondary-button" disabled={busy} onClick={() => setDeletingId(null)}>رجوع</button><button className="primary-button danger-bg" disabled={busy} onClick={async () => { const ok = await deleteItem(item._id); if (ok) setDeletingId(null); }}>{busy ? "جارٍ الحذف..." : "تأكيد الحذف"}</button></div></td></tr>}</Fragment>; })}</tbody></table></div>}
        <div className="booking-table-footer"><span>عرض {filtered.length} من {items.length} حجز</span><span><Clock3 size={14} /> {todayCount} حجز اليوم</span></div>
      </section>
    </div>
  );
}

function BookingStat({ icon, label, value, tone }) { return <article className={`specialty-stat-card tone-${tone}`}><span>{icon}</span><small>{label}</small><strong>{value}</strong></article>; }
function idOf(value) { return String(value && typeof value === "object" ? value._id || value.id || "" : value || ""); }
function cairoDateKey(date) { const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date); const values = Object.fromEntries(parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value])); return `${values.year}-${values.month}-${values.day}`; }
function cairoTime(date) { return new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date); }
function isPast(item, date, time, today, nowTime) { return item.isActive !== false && date && time && (date < today || (date === today && time < nowTime)); }
