import { useEffect, useState } from "react";
import {
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleCheck,
  CircleX,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import AdminShell from "../../components/admin/AdminShell";
import { createClinic, deleteClinic, getClinics, getDeletePreview, updateClinic } from "../../api/adminApi";
import { apiRequest } from "../../api/http";
import { useAuth } from "../../context/AuthContext";

const emptyForm = {
  name: "",
  slug: "",
  address: "",
  phoneNumbers: "",
  logo: "",
  adminName: "",
  adminEmail: "",
  adminNationalId: "",
  adminPassword: "",
  adminPhone: "",
};
const PAGE_SIZE = 8;

export default function SuperAdminDashboard() {
  const { token } = useAuth();
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [logoError, setLogoError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteInfo, setDeleteInfo] = useState(null);
  const [deleteName, setDeleteName] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [editForm, setEditForm] = useState({ name: "", phoneNumbers: "", adminName: "", adminNationalId: "", adminPassword: "" });

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getClinics(token);
      setClinics(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const updateEdit = (key, value) => setEditForm((prev) => ({ ...prev, [key]: value }));
  const selectClinicLogo = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLogoError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setLogoError("اختاري شعارًا بصيغة PNG أو JPG أو WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoError("حجم الصورة الأصلية يجب أن يكون أقل من 5 ميجابايت.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("تعذر تجهيز الصورة");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      let dataUrl = canvas.toDataURL("image/webp", 0.82);
      if (dataUrl.length > 450000) dataUrl = canvas.toDataURL("image/webp", 0.65);
      if (dataUrl.length > 450000) throw new Error("الصورة بعد الضغط ما زالت كبيرة. اختاري ملفًا أصغر.");
      update("logo", dataUrl);
    } catch (uploadError) {
      setLogoError(uploadError.message || "تعذر قراءة ملف الصورة.");
    }
  };
  const total = clinics.length;
  const active = clinics.filter((clinic) => clinic.isActive !== false).length;
  const inactive = total - active;
  const activeRatio = total ? Math.round((active / total) * 100) : 0;
  const filtered = clinics.filter((clinic) => {
    const matchesQuery = `${clinic.name} ${clinic.slug} ${clinic.address}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && clinic.isActive !== false) ||
      (statusFilter === "inactive" && clinic.isActive === false);
    return matchesQuery && matchesStatus;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleClinics = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
      setLogoError("");
    setNotice("");
    try {
      await createClinic(token, {
        name: form.name.trim(),
        slug: form.slug.trim().toLowerCase(),
        address: form.address.trim(),
        phoneNumbers: form.phoneNumbers
          .split(",")
          .map((phone) => phone.trim())
          .filter(Boolean),
        logo: form.logo.trim(),
        adminData: {
          name: form.adminName.trim(),
          email: form.adminEmail.trim(),
          nationalId: form.adminNationalId.trim(),
          password: form.adminPassword,
          phone: form.adminPhone.trim(),
        },
      });
      setModal(false);
      setForm(emptyForm);
      setNotice("تم إنشاء العيادة وحساب مديرها بنجاح.");
      setStatusFilter("all");
      setPage(1);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (clinic) => {
    setError("");
    setNotice("");
    setEditTarget(clinic);
    setEditForm({
      name: clinic.name || "",
      phoneNumbers: Array.isArray(clinic.phoneNumbers) ? clinic.phoneNumbers.join("، ") : "",
      adminName: clinic.adminName || "",
      adminNationalId: clinic.adminNationalId || "",
      adminPassword: "",
    });
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    setError("");
    setNotice("");
    const adminNationalId = editForm.adminNationalId.trim();
    if (!/^\d{14}$/.test(adminNationalId)) {
      setSaving(false);
      setError("الرقم القومي للمدير لازم يكون 14 رقم.");
      return;
    }
    try {
      await updateClinic(token, editTarget._id, {
        name: editForm.name.trim(),
        phoneNumbers: editForm.phoneNumbers
          .split(/[,,،]/)
          .map((phone) => phone.trim())
          .filter(Boolean),
        adminName: editForm.adminName.trim(),
        adminNationalId,
        ...(editForm.adminPassword ? { adminPassword: editForm.adminPassword } : {}),
      });
      setEditTarget(null);
      setNotice("تم حفظ تعديلات العيادة بنجاح.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const openDelete = async (clinic) => {
    setDeleteTarget(clinic);
    setDeleteInfo(null);
    setDeleteName("");
    setDeletePassword("");
    setDeleteError("");
    try {
      setDeleteInfo(await getDeletePreview(token, clinic._id));
    } catch (err) {
      setDeleteError(err.message);
    }
  };

  const closeDelete = () => { if (!saving) setDeleteTarget(null); };

  const submitDelete = async (event) => {
    event.preventDefault();
    if (!deleteTarget) return;
    setSaving(true);
    setDeleteError("");
    try {
      await deleteClinic(token, deleteTarget._id, { password: deletePassword });
      const name = deleteTarget.name;
      setDeleteTarget(null);
      setNotice(`تم حذف عيادة "${name}" وكل بياناتها نهائيًا.`);
      await load();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleClinicStatus = async (clinic) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/clinics/${clinic._id}/status`, {
        method: "PATCH",
        token,
        body: { isActive: clinic.isActive === false },
      });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      variant="super-admin"
      title="لوحة تحكم المدير العام"
      subtitle="إدارة العيادات وحسابات مديريها من مكان واحد."
    >
      <div className="super-admin-page">
        <section className="super-admin-hero" aria-label="مرحبًا بك في نظام إدارة العيادات">
          <div className="super-admin-hero__copy">
            <span>BUC CLINIC MANAGEMENT</span>
            <h2>مرحبًا بك في نظام إدارة العيادات</h2>
            <p>إدارة شاملة للعيادات وحسابات مديريها من مكان واحد.</p>
          </div>
        </section>

        <section className="super-admin-stats" aria-label="ملخص العيادات">
          <StatCard
            icon={<Building2 size={23} />}
            tone="blue"
            label="إجمالي العيادات"
            value={total}
            detail="عدد العيادات المسجلة"
          />
          <StatCard
            icon={<CircleCheck size={23} />}
            tone="green"
            label="عيادات نشطة"
            value={active}
            detail="متاحة على المنصة"
          />
          <StatCard
            icon={<CircleX size={23} />}
            tone="orange"
            label="عيادات غير نشطة"
            value={inactive}
            detail="موقوفة مؤقتًا"
          />
        </section>

        {notice && <div className="form-success" role="status">{notice}</div>}
        {error && !modal && !editTarget && <div className="form-error" role="alert">{error}</div>}

        <div className="super-admin-content-grid">
          <section className="super-clinics-panel">
            <div className="super-panel-heading">
              <div>
                <span className="super-panel-kicker">إدارة المنصة</span>
                <h2><Building2 size={22} /> إدارة العيادات</h2>
                <p>عرض العيادات المسجلة وإدارة حالتها.</p>
              </div>
              <button
                className="primary-button super-add-button"
                onClick={() => {
                  setError("");
                  setLogoError("");
                  setNotice("");
                  setModal(true);
                }}
              >
                <Plus size={18} /> إضافة عيادة ومدير
              </button>
            </div>

            <div className="super-clinics-toolbar">
              <label className="super-search-field">
                <Search size={18} aria-hidden="true" />
                <input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="ابحث باسم العيادة أو الرابط..."
                  aria-label="البحث عن عيادة"
                />
              </label>
              <label className="super-filter-field">
                <SlidersHorizontal size={17} aria-hidden="true" />
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setPage(1);
                  }}
                  aria-label="تصفية حسب الحالة"
                >
                  <option value="all">كل الحالات</option>
                  <option value="active">نشطة</option>
                  <option value="inactive">غير نشطة</option>
                </select>
              </label>
              <button
                className="secondary-button super-refresh-button"
                onClick={load}
                disabled={loading}
              >
                <RefreshCw size={16} className={loading ? "spin" : ""} /> تحديث
              </button>
            </div>

            {loading ? (
              <div className="super-empty-state" role="status">جارٍ تحميل العيادات...</div>
            ) : filtered.length === 0 ? (
              <div className="super-empty-state">
                <span className="super-empty-icon"><Building2 size={27} /></span>
                <h3>{clinics.length ? "لا توجد نتائج مطابقة" : "لا توجد عيادات مسجلة بعد"}</h3>
                <p>
                  {clinics.length
                    ? "جرّب تغيير كلمات البحث أو حالة العيادة."
                    : "أضف أول عيادة وحساب مديرها للبدء."}
                </p>
                {!clinics.length && (
                  <button className="primary-button" onClick={() => setModal(true)}>
                    <Plus size={17} /> إضافة أول عيادة
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="super-clinic-table-wrap">
                  <table className="super-clinic-table">
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">اسم العيادة</th>
                        <th scope="col">العنوان</th>
                        <th scope="col">رقم التواصل</th>
                        <th scope="col">تاريخ الإنشاء</th>
                        <th scope="col">الحالة</th>
                        <th scope="col">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleClinics.map((clinic, index) => (
                        <tr key={clinic._id}>
                          <td className="super-row-index">{(page - 1) * PAGE_SIZE + index + 1}</td>
                          <td>
                            <div className="super-clinic-name-cell">
                              <span className="super-clinic-avatar">
                                {clinic.logo ? (
                                  <img src={clinic.logo} alt="" />
                                ) : (
                                  <Building2 size={20} />
                                )}
                              </span>
                              <span>
                                <strong>{clinic.name}</strong>
                                <small dir="ltr">/{clinic.slug}</small>
                              </span>
                            </div>
                          </td>
                          <td className="super-clinic-address">
                            <MapPin size={15} /> {clinic.address || "لا يوجد عنوان"}
                          </td>
                          <td className="super-clinic-phone">
                            <Phone size={15} />
                            {Array.isArray(clinic.phoneNumbers) && clinic.phoneNumbers.length
                              ? clinic.phoneNumbers.join("، ")
                              : "—"}
                          </td>
                          <td>{formatDate(clinic.createdAt)}</td>
                          <td>
                            <span className={`super-status-pill ${clinic.isActive === false ? "is-inactive" : "is-active"}`}>
                              <span /> {clinic.isActive === false ? "غير نشطة" : "نشطة"}
                            </span>
                          </td>
                          <td>
                            <div className="super-row-actions">
                              <a
                                className="super-icon-action"
                                href={`/${clinic.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`عرض موقع ${clinic.name}`}
                                title="عرض الموقع"
                              >
                                <ExternalLink size={17} />
                              </a>
                              <button
                                className="super-icon-action edit"
                                type="button"
                                disabled={saving}
                                onClick={() => openEdit(clinic)}
                                aria-label={`تعديل ${clinic.name}`}
                                title="تعديل العيادة"
                              >
                                <Pencil size={17} />
                              </button>
                              <button
                                className={`super-icon-action ${clinic.isActive === false ? "activate" : "deactivate"}`}
                                type="button"
                                disabled={saving}
                                onClick={() => toggleClinicStatus(clinic)}
                                aria-label={clinic.isActive === false ? `تفعيل ${clinic.name}` : `تعطيل ${clinic.name}`}
                                title={clinic.isActive === false ? "تفعيل العيادة" : "تعطيل العيادة"}
                              >
                                <Power size={17} />
                              </button>
                              <button
                                className="super-icon-action delete"
                                type="button"
                                disabled={saving}
                                onClick={() => openDelete(clinic)}
                                aria-label={`حذف ${clinic.name} نهائيًا`}
                                title="حذف العيادة نهائيًا"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="super-table-footer">
                  <span>عرض {visibleClinics.length} من {filtered.length} عيادة</span>
                  {pageCount > 1 && (
                    <nav className="super-pagination" aria-label="صفحات العيادات">
                      <button type="button" onClick={() => setPage(1)} disabled={page === 1} aria-label="أول صفحة"><ChevronsRight size={17} /></button>
                      <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} aria-label="الصفحة السابقة"><ChevronRight size={17} /></button>
                      <span>{page} / {pageCount}</span>
                      <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount} aria-label="الصفحة التالية"><ChevronLeft size={17} /></button>
                      <button type="button" onClick={() => setPage(pageCount)} disabled={page === pageCount} aria-label="آخر صفحة"><ChevronsLeft size={17} /></button>
                    </nav>
                  )}
                </div>
              </>
            )}
          </section>

          <aside className="super-admin-rail">
            <section className="super-status-card">
              <div className="super-rail-heading">
                <span className="super-rail-icon"><SlidersHorizontal size={18} /></span>
                <div><h3>توزيع حالة العيادات</h3><p>حسب الحالة الحالية</p></div>
              </div>
              <div className="super-status-summary">
                <div
                  className="super-status-ring"
                  style={{ background: `conic-gradient(#2caf7c ${activeRatio}%, #f3a449 ${activeRatio}% 100%)` }}
                  role="img"
                  aria-label={`${active} عيادة نشطة و${inactive} عيادة غير نشطة`}
                >
                  <div><strong>{total}</strong><span>عيادة</span></div>
                </div>
                <div className="super-status-legend">
                  <span><i className="legend-dot active" /> نشطة <b>{active}</b></span>
                  <span><i className="legend-dot inactive" /> غير نشطة <b>{inactive}</b></span>
                </div>
              </div>
            </section>

            <section className="super-quick-actions">
              <div className="super-rail-heading">
                <span className="super-rail-icon lightning">✦</span>
                <div><h3>إجراءات سريعة</h3><p>إدارة أسرع للمنصة</p></div>
              </div>
              <button
                className="super-quick-action primary"
                onClick={() => {
                  setError("");
                  setNotice("");
                  setModal(true);
                }}
              >
                <Plus size={18} /> إضافة عيادة جديدة
              </button>
              <button className="super-quick-action" onClick={load} disabled={loading}>
                <RefreshCw size={17} /> تحديث بيانات العيادات
              </button>
              <div className="super-quick-note"><Check size={16} /> بيانات الحالة محدثة من النظام</div>
            </section>
          </aside>
        </div>
      </div>

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setModal(false);
          }}
        >
          <div className="admin-modal" dir="rtl" role="dialog" aria-modal="true" aria-labelledby="new-clinic-title">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">NEW CLINIC</span>
                <h2 id="new-clinic-title">إضافة عيادة جديدة</h2>
                <p>سيتم إنشاء حساب مدير مرتبط بالعيادة تلقائيًا. كلمة المرور 12 حرفًا على الأقل.</p>
              </div>
              <button className="icon-button" type="button" onClick={() => setModal(false)} disabled={saving} aria-label="إغلاق">
                <X />
              </button>
            </div>
            <form className="admin-form modal-form" onSubmit={submit}>
              <h3>بيانات العيادة</h3>
              <div className="form-grid">
                <Field label="اسم العيادة" value={form.name} onChange={(value) => update("name", value)} required />
                <Field label="الرابط المختصر (Slug)" value={form.slug} onChange={(value) => update("slug", value)} placeholder="مثال: shorouk-clinic" required />
                <Field label="العنوان" value={form.address} onChange={(value) => update("address", value)} required />
                <Field label="أرقام الهاتف" value={form.phoneNumbers} onChange={(value) => update("phoneNumbers", value)} placeholder="افصل بين الأرقام بفاصلة" />
                <div className="super-logo-field">
                  <span>شعار العيادة <small>(اختياري)</small></span>
                  <div className="super-logo-control">
                    <div className="super-logo-preview">{form.logo ? <img src={form.logo} alt="معاينة شعار العيادة" /> : <ImagePlus size={25} />}</div>
                    <label className="secondary-button super-logo-upload"><Upload size={15} /> اختيار شعار<input type="file" accept="image/png,image/jpeg,image/webp" onChange={selectClinicLogo} /></label>
                    {form.logo && <button type="button" className="text-button danger" onClick={() => update("logo", "")}>إزالة</button>}
                  </div>
                  {logoError && <small className="super-logo-error" role="alert">{logoError}</small>}
                  <small className="super-logo-hint">PNG أو JPG أو WebP، حتى 5 ميجابايت. سيتم ضغطه تلقائيًا.</small>
                </div>
              </div>
              <h3>حساب مدير العيادة</h3>
              <div className="form-grid">
                <Field label="اسم المدير" value={form.adminName} onChange={(value) => update("adminName", value)} required />
                <Field label="البريد الإلكتروني" type="email" value={form.adminEmail} onChange={(value) => update("adminEmail", value)} required />
                <Field label="الرقم القومي" value={form.adminNationalId} onChange={(value) => update("adminNationalId", value)} required />
                <Field label="كلمة المرور" type="password" value={form.adminPassword} onChange={(value) => update("adminPassword", value)} required />
                <Field label="رقم الهاتف" value={form.adminPhone} onChange={(value) => update("adminPhone", value)} />
              </div>
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setModal(false)} disabled={saving}>إلغاء</button>
                <button className="primary-button" disabled={saving}>
                  {saving ? "جارٍ الإنشاء..." : "إنشاء العيادة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editTarget && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setEditTarget(null);
          }}
        >
          <div className="admin-modal" dir="rtl" role="dialog" aria-modal="true" aria-labelledby="edit-clinic-title">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">EDIT CLINIC</span>
                <h2 id="edit-clinic-title">تعديل بيانات العيادة</h2>
                <p>تعديل بيانات العيادة وبيانات مدير العيادة (الاسم والرقم القومي وكلمة المرور).</p>
              </div>
              <button className="icon-button" type="button" onClick={() => setEditTarget(null)} disabled={saving} aria-label="إغلاق">
                <X />
              </button>
            </div>
            <form className="admin-form modal-form" onSubmit={submitEdit}>
              <div className="form-grid">
                <Field label="اسم العيادة" value={editForm.name} onChange={(value) => updateEdit("name", value)} required />
                <Field label="أرقام الهاتف" value={editForm.phoneNumbers} onChange={(value) => updateEdit("phoneNumbers", value)} placeholder="افصل بين الأرقام بفاصلة" />
                <Field label="اسم المدير" value={editForm.adminName} onChange={(value) => updateEdit("adminName", value)} required />
                <Field label="الرقم القومي للمدير" value={editForm.adminNationalId} onChange={(value) => updateEdit("adminNationalId", value)} required />
                <Field label="كلمة مرور جديدة للمدير (اختياري)" type="password" value={editForm.adminPassword} onChange={(value) => updateEdit("adminPassword", value)} placeholder="سيبها فاضية لو مش عايز تغيّرها" />
              </div>
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setEditTarget(null)} disabled={saving}>إلغاء</button>
                <button className="primary-button" disabled={saving}>
                  {saving ? "جارٍ الحفظ..." : "حفظ التعديلات"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {deleteTarget && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDelete(); }}>
          <div className="admin-modal" dir="rtl" role="dialog" aria-modal="true" aria-labelledby="delete-clinic-title">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">DELETE CLINIC</span>
                <h2 id="delete-clinic-title">حذف العيادة نهائيًا</h2>
                <p>الحذف نهائي ومفيش رجوع فيه. لو عايز بس توقف العيادة استخدم زرار التعطيل.</p>
              </div>
              <button className="icon-button" type="button" onClick={closeDelete} disabled={saving} aria-label="إغلاق"><X /></button>
            </div>
            <form className="admin-form modal-form" onSubmit={submitDelete}>
              <div className="delete-clinic-summary">
                <strong>هيتحذف مع العيادة "{deleteTarget.name}":</strong>
                {deleteInfo ? (
                  <ul>
                    <li>حساب مدير العيادة: {deleteInfo.counts.admins}</li>
                    <li>التخصصات: {deleteInfo.counts.specialties}</li>
                    <li>الدكاترة: {deleteInfo.counts.doctors}</li>
                    <li>مجموعات الخدمات: {deleteInfo.counts.serviceGroups} والخدمات: {deleteInfo.counts.services}</li>
                    <li>جداول العمل: {deleteInfo.counts.schedules}</li>
                    <li>الحجوزات: {deleteInfo.counts.bookings}</li>
                  </ul>
                ) : (
                  !deleteError && <p>جارٍ تحميل التفاصيل...</p>
                )}
              </div>
              <div className="form-grid">
                <Field label="اكتب اسم العيادة للتأكيد" value={deleteName} onChange={setDeleteName} placeholder={deleteTarget.name} required />
                <Field label="كلمة مرور المدير العام" type="password" value={deletePassword} onChange={setDeletePassword} required />
              </div>
              {deleteError && <div className="form-error" role="alert">{deleteError}</div>}
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={closeDelete} disabled={saving}>إلغاء</button>
                <button className="primary-button danger-button" disabled={saving || !deleteInfo || deleteName.trim() !== deleteTarget.name.trim() || !deletePassword}>
                  {saving ? "جارٍ الحذف..." : "حذف نهائي"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

function StatCard({ icon, tone, label, value, detail }) {
  return (
    <article className={`super-stat-card tone-${tone}`}>
      <span className="super-stat-icon">{icon}</span>
      <span className="super-stat-label">{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function Field({ label, value, onChange, type = "text", required = false, placeholder = "" }) {
  const [showPassword, setShowPassword] = useState(false);
  const input = (
    <input
      type={type === "password" && showPassword ? "text" : type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      required={required}
    />
  );
  return (
    <label className="field-label">
      <span className="field-caption">{label}{required && <i>*</i>}</span>
      {type === "password" ? (
        <span className="password-input-wrap">
          {input}
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
            title={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </span>
      ) : (
        input
      )}
    </label>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
