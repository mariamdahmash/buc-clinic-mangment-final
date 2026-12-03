import { useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleSlash2,
  Coins,
  Layers3,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import { useAdminResource } from "../../hooks/useAdminResource";
import ServiceGroupsPanel from "./ServiceGroupsPanel";

const PAGE_SIZE = 7;

// The Services page has two tabs: service groups (name + price rows, shown on the landing page) and the original single-services list.
export default function ServicesPage() {
  const [tab, setTab] = useState("groups");
  return (
    <div className="clinic-resource-page">
      <section className="clinic-resource-hero clinic-resource-hero--services">
        <div className="clinic-resource-hero__copy">
          <span>إدارة العيادة</span>
          <h2>الخدمات</h2>
          <p>أنشئي مجموعات الخدمات بأسعارها، أو أدِيري الخدمات المفردة.</p>
        </div>
      </section>
      <div className="services-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "groups"} className={tab === "groups" ? "is-active" : ""} onClick={() => setTab("groups")}>مجموعات الخدمات</button>
        <button type="button" role="tab" aria-selected={tab === "list"} className={tab === "list" ? "is-active" : ""} onClick={() => setTab("list")}>الخدمات المفردة</button>
      </div>
      {tab === "groups" ? <ServiceGroupsPanel /> : <ServicesList />}
    </div>
  );
}

function ServicesList() {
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
  } = useAdminResource("services");
  const specialties = allData.specialties || [];

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [specialtyId, setSpecialtyId] = useState("");
  const [isActive, setIsActive] = useState(true);

  function openNew() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setPrice(0);
    setSpecialtyId("");
    setIsActive(true);
    setError("");
    setNotice("");
    setIsFormOpen(true);
  }

  function openEdit(item) {
    setEditingId(item._id);
    setTitle(item.title || "");
    setDescription(item.description || "");
    setPrice(item.price ?? 0);
    setSpecialtyId(idOf(item.specialtyId));
    setIsActive(item.isActive ?? true);
    setError("");
    setNotice("");
    setIsFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = {
      title,
      description,
      price: Number(price),
      specialtyId: specialtyId || null,
      isActive,
    };
    const ok = editingId
      ? await updateItem(editingId, payload)
      : await createItem(payload);
    if (ok) setIsFormOpen(false);
  }

  const getSpecialtyName = (specialty) => {
    if (!specialty) return "عام / بدون تخصص";
    if (typeof specialty === "object") return specialty.name || "عام / بدون تخصص";
    return specialties.find((item) => idOf(item) === String(specialty))?.name || "عام / بدون تخصص";
  };

  const activeCount = items.filter((item) => item.isActive !== false).length;
  const inactiveCount = items.length - activeCount;
  const filtered = items.filter((item) => {
    const searchable = `${item.title || ""} ${item.description || ""}`.toLowerCase();
    const matchesQuery = searchable.includes(query.trim().toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && item.isActive !== false) ||
      (statusFilter === "inactive" && item.isActive === false);
    const matchesSpecialty = specialtyFilter === "all" ||
      (specialtyFilter === "general" && !item.specialtyId) ||
      (specialtyFilter !== "general" && idOf(item.specialtyId) === specialtyFilter);
    return matchesQuery && matchesStatus && matchesSpecialty;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="clinic-resource-page">

      <section className="service-stat-grid" aria-label="ملخص الخدمات">
        <ServiceStat icon={<Layers3 size={22} />} label="إجمالي الخدمات" value={items.length} tone="blue" />
        <ServiceStat icon={<CheckCircle2 size={22} />} label="خدمات نشطة" value={activeCount} tone="green" />
        <ServiceStat icon={<CircleSlash2 size={22} />} label="خدمات غير نشطة" value={inactiveCount} tone="rose" />
      </section>

      {(error || notice) && <div className="specialty-feedback-stack">{error && <div className="form-error" role="alert">{error}</div>}{notice && <div className="form-success" role="status">{notice}</div>}</div>}

      {isFormOpen && (
        <section className="specialty-editor-card service-editor-card">
          <div className="specialty-editor-heading"><div><span>{editingId ? "تحديث البيانات" : "خدمة جديدة"}</span><h3>{editingId ? "تعديل بيانات الخدمة" : "إضافة خدمة جديدة"}</h3></div><button className="icon-button" type="button" onClick={() => setIsFormOpen(false)} disabled={busy} aria-label="إغلاق النموذج"><X size={19} /></button></div>
          <form onSubmit={handleSubmit} className="admin-form service-form">
            <div className="service-form-grid">
              <label className="field-label">اسم الخدمة <i>*</i><input type="text" required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="مثال: تنظيف الأسنان" /></label>
              <label className="field-label">السعر بالجنيه <i>*</i><span className="service-price-input"><Coins size={17} /><input type="number" required min={0} max={1000000} step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} /></span></label>
              <label className="field-label">التخصص (اختياري)
                <select value={specialtyId} onChange={(event) => setSpecialtyId(event.target.value)}><option value="">عام / بدون تخصص محدد</option>{specialties.map((specialty) => <option key={specialty._id} value={specialty._id}>{specialty.name}{specialty.isActive === false ? " (متوقف)" : ""}</option>)}</select>
              </label>
              <label className="field-label service-description-field">وصف الخدمة<textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="أضف تفاصيل مختصرة عن الخدمة" /></label>
            </div>
            <div className="specialty-editor-actions"><button type="button" className="secondary-button" disabled={busy} onClick={() => setIsFormOpen(false)}>إلغاء</button><button className="primary-button" disabled={busy}>{busy ? "جارٍ الحفظ..." : editingId ? "حفظ التعديلات" : "إضافة الخدمة"}</button></div>
          </form>
        </section>
      )}

      <section className="specialty-table-panel service-table-panel">
        <div className="specialty-panel-heading"><div><span>بيانات العيادة</span><h2><Layers3 size={21} /> الخدمات المسجلة</h2></div><button className="primary-button specialty-add-button" disabled={busy || loading} onClick={openNew}><Plus size={18} /> إضافة خدمة جديدة</button></div>

        <div className="service-toolbar">
          <label className="specialty-search"><Search size={18} aria-hidden="true" /><input placeholder="البحث باسم الخدمة أو الوصف..." value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} aria-label="البحث عن خدمة" /></label>
          <label className="specialty-filter service-specialty-filter"><Stethoscope size={17} aria-hidden="true" /><select value={specialtyFilter} onChange={(event) => { setSpecialtyFilter(event.target.value); setPage(1); }} aria-label="تصفية حسب التخصص"><option value="all">كل التخصصات</option><option value="general">عام / بدون تخصص</option>{specialties.map((specialty) => <option key={specialty._id} value={specialty._id}>{specialty.name}</option>)}</select></label>
          <label className="specialty-filter"><SlidersHorizontal size={17} aria-hidden="true" /><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} aria-label="تصفية حسب الحالة"><option value="all">كل الحالات</option><option value="active">نشطة</option><option value="inactive">غير نشطة</option></select></label>
          <button className="secondary-button specialty-refresh" disabled={loading || busy} onClick={load}><RefreshCw size={16} className={loading ? "spin" : ""} /> تحديث</button>
        </div>

        {loading ? (
          <div className="specialty-empty-state" role="status">جارٍ تحميل الخدمات...</div>
        ) : filtered.length === 0 ? (
          <div className="specialty-empty-state"><span><Layers3 size={26} /></span><h3>{items.length ? "لا توجد نتائج مطابقة" : "ابدأ بإضافة أول خدمة"}</h3><p>{items.length ? "غيّر كلمات البحث أو فلاتر التخصص والحالة." : "أضف خدمات العيادة لتنظيمها وربطها بالتخصصات."}</p>{!items.length && <button className="primary-button" onClick={openNew}><Plus size={17} /> إضافة خدمة</button>}</div>
        ) : (
          <>
            <div className="service-table-wrap"><table className="service-table"><thead><tr><th>#</th><th>اسم الخدمة</th><th>التخصص</th><th>السعر</th><th>الحالة</th><th>تاريخ الإضافة</th><th>الإجراءات</th></tr></thead><tbody>
              {visibleItems.map((item, index) => <ServiceRow key={item._id} item={item} index={(page - 1) * PAGE_SIZE + index + 1} specialtyName={getSpecialtyName(item.specialtyId)} busy={busy} deleting={deletingId === item._id} onEdit={() => openEdit(item)} onToggle={() => toggleStatus(item)} onDeleteRequest={() => setDeletingId(item._id)} onDeleteCancel={() => setDeletingId(null)} onDelete={async () => { const ok = await deleteItem(item._id); if (ok) setDeletingId(null); }} />)}
            </tbody></table></div>
            <div className="specialty-table-footer"><span>عرض {visibleItems.length} من {filtered.length} خدمة</span>{pageCount > 1 && <nav className="specialty-pagination" aria-label="صفحات الخدمات"><button type="button" onClick={() => setPage(1)} disabled={page === 1} aria-label="أول صفحة"><ChevronsRight size={17} /></button><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} aria-label="الصفحة السابقة"><ChevronRight size={17} /></button><span>{page} / {pageCount}</span><button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount} aria-label="الصفحة التالية"><ChevronLeft size={17} /></button><button type="button" onClick={() => setPage(pageCount)} disabled={page === pageCount} aria-label="آخر صفحة"><ChevronsLeft size={17} /></button></nav>}</div>
          </>
        )}
      </section>
    </div>
  );
}

function ServiceStat({ icon, label, value, tone }) {
  return <article className={`specialty-stat-card tone-${tone}`}><span>{icon}</span><small>{label}</small><strong>{value}</strong></article>;
}

function ServiceRow({ item, index, specialtyName, busy, deleting, onEdit, onToggle, onDeleteRequest, onDeleteCancel, onDelete }) {
  return (
    <>
      <tr>
        <td className="specialty-row-index">{index}</td>
        <td><div className="service-name-cell"><span className="service-row-icon"><Layers3 size={18} /></span><span><strong>{item.title}</strong><small>{item.description || "بدون وصف"}</small></span></div></td>
        <td><span className="doctor-specialty-cell"><Stethoscope size={15} />{specialtyName}</span></td>
        <td><strong className="service-price-cell">{formatPrice(item.price)}</strong></td>
        <td><span className={`specialty-status ${item.isActive === false ? "is-inactive" : "is-active"}`}><i />{item.isActive === false ? "غير نشطة" : "نشطة"}</span></td>
        <td>{formatDate(item.createdAt)}</td>
        <td><div className="specialty-row-actions"><button type="button" className="specialty-action edit" disabled={busy} onClick={onEdit} aria-label={`تعديل ${item.title}`} title="تعديل"><Pencil size={16} /></button><button type="button" className={`specialty-action ${item.isActive === false ? "activate" : "pause"}`} disabled={busy} onClick={onToggle} aria-label={item.isActive === false ? `تفعيل ${item.title}` : `تعطيل ${item.title}`} title={item.isActive === false ? "تفعيل" : "تعطيل"}><CircleSlash2 size={16} /></button><button type="button" className="specialty-action delete" disabled={busy} onClick={onDeleteRequest} aria-label={`حذف ${item.title}`} title="حذف"><Trash2 size={16} /></button></div></td>
      </tr>
      {deleting && <tr className="specialty-delete-row"><td colSpan={7}><div role="alert"><span>حذف الخدمة «{item.title}» نهائيًا؟</span><small>لن يمكن استرجاعها بعد الحذف.</small><button type="button" className="secondary-button" disabled={busy} onClick={onDeleteCancel}>رجوع</button><button type="button" className="primary-button danger-bg" disabled={busy} onClick={onDelete}>{busy ? "جارٍ الحذف..." : "تأكيد الحذف"}</button></div></td></tr>}
    </>
  );
}

function idOf(value) {
  return String(value && typeof value === "object" ? value._id || value.id || "" : value || "");
}

function formatPrice(value) {
  const price = Number(value);
  return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(Number.isFinite(price) ? price : 0)} جنيه`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", { year: "numeric", month: "short", day: "numeric" }).format(date);
}
