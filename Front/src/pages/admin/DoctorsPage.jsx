import { useRef, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleSlash2,
  ImagePlus,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useAdminResource } from "../../hooks/useAdminResource";

const PAGE_SIZE = 7;

export default function DoctorsPage() {
  const {
    items,
    allData,
    loading,
    load,
    busy,
    error,
    setError,
    notice,
    setNotice,
    createItem,
    updateItem,
    toggleStatus,
    deleteItem,
  } = useAdminResource("doctors");

  const specialties = allData.specialties || [];
  const schedules = allData.schedules || [];
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [specialtyId, setSpecialtyId] = useState("");
  const [image, setImage] = useState("");
  const [bio, setBio] = useState("");
  const [isActive, setIsActive] = useState(true);
  const imageInputRef = useRef(null);

  function openNew() {
    setEditingId(null);
    setName("");
    setTitle("");
    setEmail("");
    setSpecialtyId("");
    setImage("");
    setBio("");
    setIsActive(true);
    setError("");
    setNotice("");
    setIsFormOpen(true);
  }

  function openEdit(item) {
    setEditingId(item._id);
    setName(item.name || "");
    setTitle(item.title || "");
    setEmail(item.email || "");
    setSpecialtyId(idOf(item.specialtyId));
    setImage(item.image || "");
    setBio(item.bio || "");
    setIsActive(item.isActive ?? true);
    setError("");
    setNotice("");
    setIsFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = { name, title, email, specialtyId, image, bio, isActive };
    const ok = editingId
      ? await updateItem(editingId, payload)
      : await createItem(payload);
    if (ok) setIsFormOpen(false);
  }

  async function handleImageFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("اختاري صورة بصيغة PNG أو JPG أو WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("حجم الصورة كبير. اختاري صورة أقل من 5 ميجابايت.");
      return;
    }
    try {
      const dataUrl = await compressDoctorImage(file);
      if (dataUrl.length > MAX_DOCTOR_IMAGE_SIZE) {
        setError("حجم الصورة بعد ضغطها ما زال كبيرًا. اختاري صورة أصغر.");
        return;
      }
      setImage(dataUrl);
    } catch {
      setError("تعذر قراءة الصورة. جرّبي ملف صورة آخر.");
    }
  }

  const getSpecialtyName = (specialty) => {
    if (!specialty) return "";
    if (typeof specialty === "object") return specialty.name || "";
    return specialties.find((item) => idOf(item) === String(specialty))?.name || "";
  };

  const activeCount = items.filter((item) => item.isActive !== false).length;
  const inactiveCount = items.length - activeCount;
  const activeScheduleCount = schedules.filter((item) => item.isActive !== false).length;
  const filtered = items.filter((item) => {
    const text = `${item.name || ""} ${item.title || ""} ${item.email || ""}`.toLowerCase();
    const matchesQuery = text.includes(query.trim().toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && item.isActive !== false) ||
      (statusFilter === "inactive" && item.isActive === false);
    const matchesSpecialty = specialtyFilter === "all" || idOf(item.specialtyId) === specialtyFilter;
    return matchesQuery && matchesStatus && matchesSpecialty;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="clinic-resource-page">
      <section className="clinic-resource-hero clinic-resource-hero--doctors">
        <div className="clinic-resource-hero__copy">
          <span>إدارة العيادة</span>
          <h2>إدارة الأطباء</h2>
          <p>اعرض بيانات أطباء العيادة، واربط كل طبيب بتخصصه.</p>
        </div>
      </section>

      <section className="doctor-stat-grid" aria-label="ملخص الأطباء">
        <DoctorStat icon={<Users size={22} />} label="إجمالي الأطباء" value={items.length} tone="blue" />
        <DoctorStat icon={<CheckCircle2 size={22} />} label="أطباء نشطون" value={activeCount} tone="green" />
        <DoctorStat icon={<CircleSlash2 size={22} />} label="أطباء غير نشطين" value={inactiveCount} tone="rose" />
        <DoctorStat icon={<CalendarDays size={22} />} label="جلسات عمل نشطة" value={activeScheduleCount} tone="amber" />
      </section>

      {(error || notice) && (
        <div className="specialty-feedback-stack">
          {error && <div className="form-error" role="alert">{error}</div>}
          {notice && <div className="form-success" role="status">{notice}</div>}
        </div>
      )}

      {isFormOpen && (
        <section className="specialty-editor-card doctor-editor-card">
          <div className="specialty-editor-heading">
            <div><span>{editingId ? "تحديث البيانات" : "طبيب جديد"}</span><h3>{editingId ? "تعديل بيانات الطبيب" : "إضافة طبيب جديد"}</h3></div>
            <button className="icon-button" type="button" onClick={() => setIsFormOpen(false)} disabled={busy} aria-label="إغلاق النموذج"><X size={19} /></button>
          </div>
          <form onSubmit={handleSubmit} className="admin-form doctor-form">
            <div className="doctor-form-grid">
              <label className="field-label">اسم الطبيب <i>*</i><input type="text" required value={name} onChange={(event) => setName(event.target.value)} placeholder="الاسم كما سيظهر للمرضى" /></label>
              <label className="field-label">الدرجة / المسمى الوظيفي <i>*</i><input type="text" required placeholder="مثال: استشاري جراحة" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
              <label className="field-label">البريد الإلكتروني (اختياري)<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="doctor@example.com" dir="ltr" /></label>
              <label className="field-label">التخصص <i>*</i>
                <select required value={specialtyId} onChange={(event) => setSpecialtyId(event.target.value)}>
                  <option value="">اختر التخصص</option>
                  {specialties.map((specialty) => <option key={specialty._id} value={specialty._id}>{specialty.name}{specialty.isActive === false ? " (متوقف)" : ""}</option>)}
                </select>
              </label>
              <div className="field-label doctor-image-field">صورة الطبيب (اختياري)
                <input ref={imageInputRef} className="doctor-image-file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageFile} aria-label="اختيار صورة الطبيب" />
                <div className="doctor-image-upload-row">
                  <div className="doctor-image-preview" aria-label="معاينة صورة الطبيب">
                    <span><UserRound size={23} /></span>
                    {image && <img src={image} alt="معاينة صورة الطبيب" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                    <small>{image ? "معاينة الصورة" : "لم يتم اختيار صورة"}</small>
                  </div>
                  <div className="doctor-image-upload-actions">
                    <button type="button" className="secondary-button" onClick={() => imageInputRef.current?.click()} disabled={busy}><ImagePlus size={16} /> رفع صورة</button>
                    {image && <button type="button" className="secondary-button doctor-image-remove" onClick={() => setImage("")} disabled={busy}>إزالة الصورة</button>}
                    <small>PNG أو JPG أو WebP · حتى 5 ميجابايت</small>
                  </div>
                </div>
              </div>
              <label className="field-label doctor-bio-field">نبذة عن الطبيب<textarea rows={3} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="نبذة قصيرة عن الخبرة ومجال العمل" /></label>
            </div>
            {!specialties.length && <p className="doctor-form-hint">أضف تخصصًا واحدًا على الأقل قبل إضافة طبيب.</p>}
            <div className="specialty-editor-actions">
              <button type="button" className="secondary-button" disabled={busy} onClick={() => setIsFormOpen(false)}>إلغاء</button>
              <button className="primary-button" disabled={busy || !specialties.length}>{busy ? "جارٍ الحفظ..." : editingId ? "حفظ التعديلات" : "إضافة الطبيب"}</button>
            </div>
          </form>
        </section>
      )}

      <section className="specialty-table-panel doctor-table-panel">
        <div className="specialty-panel-heading">
          <div><span>بيانات العيادة</span><h2><Users size={21} /> الأطباء المسجلون</h2></div>
          <button className="primary-button specialty-add-button" disabled={busy || loading} onClick={openNew}><Plus size={18} /> إضافة طبيب جديد</button>
        </div>

        <div className="doctor-toolbar">
          <label className="specialty-search"><Search size={18} aria-hidden="true" /><input placeholder="البحث باسم الطبيب أو المسمى..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} aria-label="البحث عن طبيب" /></label>
          <label className="specialty-filter doctor-specialty-filter"><Stethoscope size={17} aria-hidden="true" /><select value={specialtyFilter} onChange={(event) => { setSpecialtyFilter(event.target.value); setPage(1); }} aria-label="تصفية حسب التخصص"><option value="all">كل التخصصات</option>{specialties.map((specialty) => <option key={specialty._id} value={specialty._id}>{specialty.name}</option>)}</select></label>
          <label className="specialty-filter"><SlidersHorizontal size={17} aria-hidden="true" /><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} aria-label="تصفية حسب الحالة"><option value="all">كل الحالات</option><option value="active">نشط</option><option value="inactive">غير نشط</option></select></label>
          <button className="secondary-button specialty-refresh" disabled={loading || busy} onClick={load}><RefreshCw size={16} className={loading ? "spin" : ""} /> تحديث</button>
        </div>

        {loading ? (
          <div className="specialty-empty-state" role="status">جارٍ تحميل الأطباء...</div>
        ) : filtered.length === 0 ? (
          <div className="specialty-empty-state"><span><Users size={26} /></span><h3>{items.length ? "لا توجد نتائج مطابقة" : "ابدأ بإضافة أول طبيب"}</h3><p>{items.length ? "غيّر كلمات البحث أو فلاتر التخصص والحالة." : specialties.length ? "أضف أطباء العيادة لربطهم بالتخصصات والجلسات." : "أضف تخصصًا أولًا، ثم أضف الأطباء."}</p>{!items.length && specialties.length > 0 && <button className="primary-button" onClick={openNew}><Plus size={17} /> إضافة طبيب</button>}</div>
        ) : (
          <>
            <div className="doctor-table-wrap">
              <table className="doctor-table">
                <thead><tr><th>#</th><th>الطبيب</th><th>التخصص</th><th>البريد الإلكتروني</th><th>الحالة</th><th>تاريخ الإضافة</th><th>الإجراءات</th></tr></thead>
                <tbody>
                  {visibleItems.map((item, index) => (
                    <DoctorRow
                      key={item._id}
                      item={item}
                      index={(page - 1) * PAGE_SIZE + index + 1}
                      specialtyName={getSpecialtyName(item.specialtyId)}
                      busy={busy}
                      deleting={deletingId === item._id}
                      onEdit={() => openEdit(item)}
                      onToggle={() => toggleStatus(item)}
                      onDeleteRequest={() => setDeletingId(item._id)}
                      onDeleteCancel={() => setDeletingId(null)}
                      onDelete={async () => { const ok = await deleteItem(item._id); if (ok) setDeletingId(null); }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <div className="specialty-table-footer"><span>عرض {visibleItems.length} من {filtered.length} طبيب</span>{pageCount > 1 && <nav className="specialty-pagination" aria-label="صفحات الأطباء"><button type="button" onClick={() => setPage(1)} disabled={page === 1} aria-label="أول صفحة"><ChevronsRight size={17} /></button><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} aria-label="الصفحة السابقة"><ChevronRight size={17} /></button><span>{page} / {pageCount}</span><button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount} aria-label="الصفحة التالية"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={page === pageCount} aria-label="آخر صفحة"><ChevronsLeft size={17} /></button></nav>}</div>
          </>
        )}
      </section>
    </div>
  );
}

function DoctorStat({ icon, label, value, tone }) {
  return <article className={`specialty-stat-card tone-${tone}`}><span>{icon}</span><small>{label}</small><strong>{value}</strong></article>;
}

function DoctorRow({ item, index, specialtyName, busy, deleting, onEdit, onToggle, onDeleteRequest, onDeleteCancel, onDelete }) {
  return (
    <>
      <tr>
        <td className="specialty-row-index">{index}</td>
        <td><div className="doctor-name-cell"><span className="doctor-avatar"><UserRound size={20} />{item.image && <img src={item.image} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />}</span><span><strong>{item.name}</strong><small>{item.title || "طبيب"}</small></span></div></td>
        <td><span className="doctor-specialty-cell"><Stethoscope size={15} />{specialtyName || "—"}</span></td>
        <td><span className="doctor-email-cell" dir="ltr"><Mail size={14} />{item.email || "—"}</span></td>
        <td><span className={`specialty-status ${item.isActive === false ? "is-inactive" : "is-active"}`}><i />{item.isActive === false ? "غير نشط" : "نشط"}</span></td>
        <td>{formatDate(item.createdAt)}</td>
        <td><div className="specialty-row-actions"><button type="button" className="specialty-action edit" disabled={busy} onClick={onEdit} aria-label={`تعديل ${item.name}`} title="تعديل"><Pencil size={16} /></button><button type="button" className={`specialty-action ${item.isActive === false ? "activate" : "pause"}`} disabled={busy} onClick={onToggle} aria-label={item.isActive === false ? `تفعيل ${item.name}` : `تعطيل ${item.name}`} title={item.isActive === false ? "تفعيل" : "تعطيل"}><CircleSlash2 size={16} /></button><button type="button" className="specialty-action delete" disabled={busy} onClick={onDeleteRequest} aria-label={`حذف ${item.name}`} title="حذف"><Trash2 size={16} /></button></div></td>
      </tr>
      {deleting && <tr className="specialty-delete-row"><td colSpan={7}><div role="alert"><span>حذف الطبيب «{item.name}» نهائيًا؟</span><small>قد يمنع النظام الحذف إذا كان الطبيب مرتبطًا بجلسات عمل أو حجوزات.</small><button type="button" className="secondary-button" disabled={busy} onClick={onDeleteCancel}>رجوع</button><button type="button" className="primary-button danger-bg" disabled={busy} onClick={onDelete}>{busy ? "جارٍ الحذف..." : "تأكيد الحذف"}</button></div></td></tr>}
    </>
  );
}

function idOf(value) {
  return String(value && typeof value === "object" ? value._id || value.id || "" : value || "");
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", { year: "numeric", month: "short", day: "numeric" }).format(date);
}

const MAX_DOCTOR_IMAGE_SIZE = 450_000;

async function compressDoctorImage(file) {
  const bitmap = await createImageBitmap(file);
  const maxSide = 640;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let dataUrl = canvas.toDataURL("image/webp", 0.82);
  if (dataUrl.length > MAX_DOCTOR_IMAGE_SIZE) dataUrl = canvas.toDataURL("image/webp", 0.62);
  return dataUrl;
}
