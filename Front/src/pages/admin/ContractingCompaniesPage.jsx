import { useRef, useState } from "react";
import { Building2, Handshake, ImagePlus, Pencil, Plus, Power, Trash2, Upload, X } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { compressImage } from "../../utils/compressImage";

const MAX_LOGO_SIZE = 450_000;
const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

// شركات التعاقد: تظهر في الصفحة العامة للعيادة. الاسم مطلوب، والشعار والوصف اختياريين.
export default function ContractingCompaniesPage() {
  const { data, loading, load, request } = useOutletContext();
  const companies = data.contractingCompanies || [];
  const inputRef = useRef(null);
  const [form, setForm] = useState(null); // { id?, name, description, logo }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(null); // { id, name }

  async function run(fn) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await fn();
      await load();
      return result;
    } catch (e) {
      setError(e?.message || "تعذر إتمام العملية.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!ACCEPTED_TYPES.has(file.type)) {
      setError("اختاري صورة بصيغة PNG أو JPG أو WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("حجم الصورة كبير. اختاري صورة أقل من 5 ميجابايت.");
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      if (dataUrl.length > MAX_LOGO_SIZE) {
        setError("حجم الشعار بعد ضغطه ما زال كبيرًا. جرّبي صورة أبسط أو أصغر.");
        return;
      }
      setForm((current) => ({ ...current, logo: dataUrl }));
    } catch {
      setError("تعذر قراءة الصورة. جرّبي ملف صورة آخر.");
    }
  }

  async function save(event) {
    event.preventDefault();
    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      logo: form.logo || "",
    };
    const result = await run(() =>
      request(form.id ? `/contracting-companies/${form.id}` : "/contracting-companies", {
        method: form.id ? "PUT" : "POST",
        body,
      })
    );
    if (result) {
      setForm(null);
      setNotice(form.id ? "تم حفظ تعديل الشركة." : "تمت إضافة الشركة.");
    }
  }

  async function toggle(company) {
    const result = await run(() =>
      request(`/contracting-companies/${company._id}/status`, {
        method: "PATCH",
        body: { isActive: company.isActive === false },
      })
    );
    if (result) setNotice(company.isActive === false ? "تم تفعيل الشركة." : "تم تعطيل الشركة.");
  }

  async function doDelete() {
    const target = confirm;
    const result = await run(() => request(`/contracting-companies/${target.id}`, { method: "DELETE" }));
    if (result) {
      setConfirm(null);
      setNotice(result.detached ? "تم فصل الشركة عن العيادة، وهي لسه متعاقدة مع عيادة تانية." : "تم حذف الشركة.");
    }
  }

  return (
    <div className="clinic-resource-page" dir="rtl">
      <section className="clinic-resource-hero clinic-resource-hero--partners">
        <div className="clinic-resource-hero__copy">
          <span>إدارة العيادة</span>
          <h2>شركات التعاقد</h2>
          <p>أضيفي الشركات والجهات المتعاقدة مع العيادة، وهتظهر في الصفحة العامة باسمها وشعارها.</p>
        </div>
      </section>

      {error && <div className="form-error" role="alert">{error}</div>}
      {notice && <div className="form-success" role="status">{notice}</div>}

      <section className="specialty-table-panel">
        <div className="specialty-panel-heading">
          <div>
            <span>الجهات المتعاقدة</span>
            <h2><Handshake size={21} /> كل الشركات</h2>
          </div>
          <button
            type="button"
            className="primary-button specialty-add-button"
            disabled={busy}
            onClick={() => { setConfirm(null); setNotice(""); setForm({ name: "", description: "", logo: "" }); }}
          >
            <Plus size={18} /> شركة جديدة
          </button>
        </div>

        {form && (
          <form className="company-form" onSubmit={save}>
            <div className="company-form-fields">
              <label className="field-label">
                <span>اسم الشركة <i>*</i></span>
                <input
                  required
                  maxLength={200}
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="مثال: شركة مصر للتأمين"
                />
              </label>

              <div className="company-logo-field">
                <div className={`company-logo-preview${form.logo ? " has-logo" : ""}`}>
                  {form.logo
                    ? <img src={form.logo} alt="معاينة شعار الشركة" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                    : <div><ImagePlus size={26} /><span>لا يوجد شعار</span></div>}
                </div>
                <div className="company-logo-controls">
                  <strong>شعار الشركة (اختياري)</strong>
                  <small>PNG أو JPG أو WebP، وأقل من 5 ميجابايت. هنضغطه تلقائيًا.</small>
                  <input
                    ref={inputRef}
                    className="clinic-logo-file-input"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFile}
                    aria-label="اختيار شعار الشركة"
                  />
                  <div className="clinic-logo-actions">
                    <button type="button" className="secondary-button" onClick={() => inputRef.current?.click()} disabled={busy}>
                      <Upload size={16} /> اختيار صورة
                    </button>
                    {form.logo && (
                      <button type="button" className="secondary-button clinic-logo-remove" onClick={() => setForm({ ...form, logo: "" })} disabled={busy}>
                        <Trash2 size={15} /> إزالة الشعار
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <label className="field-label company-form-wide">
                <span>وصف مختصر (اختياري)</span>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="مثال: خصم 20% على الكشف والتحاليل"
                />
              </label>
            </div>

            <div className="specialty-editor-actions">
              <button type="button" className="secondary-button" onClick={() => setForm(null)}>
                <X size={15} /> إلغاء
              </button>
              <button className="primary-button" disabled={busy}>
                {busy ? "جارٍ الحفظ..." : form.id ? "حفظ التعديل" : "إضافة الشركة"}
              </button>
            </div>
          </form>
        )}

        {loading && !companies.length ? (
          <div className="specialty-empty-state" role="status">جارٍ التحميل...</div>
        ) : companies.length === 0 ? (
          <div className="specialty-empty-state">
            <span><Building2 size={26} /></span>
            <h3>ابدئي بإضافة أول شركة تعاقد</h3>
            <p>اسم الشركة لوحده كفاية، والشعار والوصف بيخلّوا شكلها أحلى في الصفحة العامة.</p>
          </div>
        ) : (
          <div className="company-grid">
            {companies.map((company) => {
              const off = company.isActive === false;
              return (
                <article className={`company-card${off ? " is-off" : ""}`} key={company._id}>
                  <div className="company-card-logo">
                    {company.logo
                      ? <img src={company.logo} alt={company.name} onError={(event) => { event.currentTarget.style.display = "none"; }} />
                      : <span aria-hidden="true">{company.name.trim().charAt(0)}</span>}
                  </div>
                  <div className="company-card-copy">
                    <b>{company.name}</b>
                    {company.description ? <small>{company.description}</small> : <small className="company-card-empty">بدون وصف</small>}
                    {off && <em className="service-off-tag">معطّلة</em>}
                  </div>
                  <div className="specialty-row-actions">
                    <button
                      type="button"
                      className={`specialty-action ${off ? "activate" : "pause"}`}
                      disabled={busy}
                      aria-label={off ? `تفعيل ${company.name}` : `تعطيل ${company.name}`}
                      title={off ? "تفعيل الشركة" : "تعطيل الشركة"}
                      onClick={() => toggle(company)}
                    >
                      <Power size={16} />
                    </button>
                    <button
                      type="button"
                      className="specialty-action edit"
                      disabled={busy}
                      aria-label={`تعديل ${company.name}`}
                      onClick={() => {
                        setNotice("");
                        setForm({ id: company._id, name: company.name, description: company.description || "", logo: company.logo || "" });
                      }}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="specialty-action delete"
                      disabled={busy}
                      aria-label={`حذف ${company.name}`}
                      onClick={() => setConfirm({ id: company._id, name: company.name })}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {confirm && (
          <div className="service-group-confirm" role="alert">
            <span>حذف «{confirm.name}» نهائيًا؟ هتختفي من الصفحة العامة.</span>
            <button type="button" className="secondary-button" disabled={busy} onClick={() => setConfirm(null)}>رجوع</button>
            <button type="button" className="primary-button danger-bg" disabled={busy} onClick={doDelete}>
              {busy ? "جارٍ الحذف..." : "تأكيد الحذف"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
