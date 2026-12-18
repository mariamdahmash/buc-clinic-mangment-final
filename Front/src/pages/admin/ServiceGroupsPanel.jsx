import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Layers3, Link2, Pencil, Plus, Power, Trash2, X } from "lucide-react";
import { useOutletContext } from "react-router-dom";

const hasPrice = (value) => value !== null && value !== undefined && value !== "";
const money = (value) => (hasPrice(value) ? `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(Number(value) || 0)} جنيه` : "—");

// Service groups panel inside the Services page: she creates a group (e.g. "خدمات عيادات النساء"), opens it, and adds rows of name + price.
export default function ServiceGroupsPanel() {
  // `data.services` is the clinic's service groups (loaded once by the admin layout from /service-groups).
  const { data, loading, load, request } = useOutletContext();
  const specialties = data.specialties || [];
  const specialtyName = (value) => specialties.find((item) => item._id === (value?._id || value))?.name || "";
  const groups = data.services || [];
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [groupForm, setGroupForm] = useState(null); // { id?, name }
  const [itemForm, setItemForm] = useState(null); // { id?, name, price }
  const [linkForm, setLinkForm] = useState(null); // { specialtyId } - ربط كل خدمات المجموعة بتخصص واحد
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(null); // { type: 'group'|'item', id, label }

  const open = groups.find((group) => group._id === openId);

  async function run(fn) {
    setBusy(true);
    setError("");
    try { await fn(); await load(); return true; }
    catch (e) { setError(e?.message || "تعذر إتمام العملية."); return false; }
    finally { setBusy(false); }
  }

  async function saveGroup(event) {
    event.preventDefault();
    const body = { name: groupForm.name.trim() };
    const ok = await run(() => request(groupForm.id ? `/service-groups/${groupForm.id}` : "/service-groups", { method: groupForm.id ? "PUT" : "POST", body }));
    if (ok) setGroupForm(null);
  }

  async function saveItem(event) {
    event.preventDefault();
    const body = { name: itemForm.name.trim(), price: itemForm.price === "" ? null : Number(itemForm.price), specialtyId: itemForm.specialtyId || null };
    const base = `/service-groups/${openId}/items`;
    const ok = await run(() => request(itemForm.id ? `${base}/${itemForm.id}` : base, { method: itemForm.id ? "PUT" : "POST", body }));
    if (ok) setItemForm(null);
  }

  async function linkAll(event) {
    event.preventDefault();
    if (!linkForm?.specialtyId) return;
    const specialty = specialties.find((item) => item._id === linkForm.specialtyId);
    setNotice("");
    const ok = await run(async () => {
      const result = await request(`/service-groups/${openId}/link-specialty`, { method: "POST", body: { specialtyId: linkForm.specialtyId } });
      setNotice(`تم ربط ${result.linked} خدمة من ${result.total} بتخصص ${specialty?.name || ""}.`);
    });
    if (ok) setLinkForm(null);
  }

  async function toggleGroup(group) {
    await run(() => request(`/service-groups/${group._id}/status`, { method: "PATCH", body: { isActive: group.isActive === false } }));
  }

  // مجموعة العيادة: خدماتها تظهر في صفحة العيادة بس، ومش في «خدمات المركز»
  async function toggleServices(group) {
    await run(() => request(`/service-groups/${group._id}/services-section`, { method: "PATCH", body: { showInServices: group.showInServices === false } }));
  }

  async function toggleItem(item) {
    await run(() => request(`/service-groups/${openId}/items/${item._id}/status`, { method: "PATCH", body: { isActive: item.isActive === false } }));
  }

  async function doDelete() {
    const target = confirm;
    const path = target.type === "group" ? `/service-groups/${target.id}` : `/service-groups/${openId}/items/${target.id}`;
    const ok = await run(() => request(path, { method: "DELETE" }));
    if (ok) { setConfirm(null); if (target.type === "group") setOpenId(null); }
  }

  return (
    <div dir="rtl">
      {error && <div className="form-error" role="alert">{error}</div>}

      {!open ? (
        <section className="specialty-table-panel">
          <div className="specialty-panel-heading"><div><span>المجموعات</span><h2><Layers3 size={21} /> كل المجموعات</h2></div><button className="primary-button specialty-add-button" disabled={busy} onClick={() => setGroupForm({ name: "" })}><Plus size={18} /> مجموعة جديدة</button></div>
          {groupForm && <GroupForm form={groupForm} setForm={setGroupForm} onSubmit={saveGroup} busy={busy} />}
          {loading ? <div className="specialty-empty-state" role="status">جارٍ التحميل...</div>
            : groups.length === 0 ? <div className="specialty-empty-state"><span><Layers3 size={26} /></span><h3>ابدئي بإنشاء أول مجموعة</h3><p>مثال: خدمات عيادات النساء، خدمات الأسنان.</p></div>
            : <div className="service-groups-grid">{groups.map((group) => {
              const off = group.isActive === false;
              const hidden = group.showInServices === false;
              return (
              <article key={group._id} className={`service-group-card${off ? " is-off" : ""}`}>
                <button type="button" className="service-group-open" onClick={() => setOpenId(group._id)}><b>{group.name}</b><small>{group.items.length} خدمة{off ? " · معطّلة" : ""}{hidden ? " · خارج خدمات المركز" : ""}</small></button>
                <div className="specialty-row-actions">
                  <button type="button" className={`specialty-action ${off ? "activate" : "pause"}`} disabled={busy} aria-label={off ? `تفعيل ${group.name}` : `تعطيل ${group.name}`} title={off ? "تفعيل المجموعة" : "تعطيل المجموعة"} onClick={() => toggleGroup(group)}><Power size={16} /></button>
                  <button type="button" className="specialty-action" disabled={busy} aria-label={hidden ? `إظهار ${group.name} في خدمات المركز` : `إخفاء ${group.name} من خدمات المركز`} title={hidden ? "إظهارها في خدمات المركز" : "إخفاؤها من خدمات المركز (تظهر في صفحة العيادة بس)"} onClick={() => toggleServices(group)}>{hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                  <button type="button" className="specialty-action edit" aria-label={`تعديل ${group.name}`} onClick={() => setGroupForm({ id: group._id, name: group.name })}><Pencil size={16} /></button>
                  <button type="button" className="specialty-action delete" aria-label={`حذف ${group.name}`} onClick={() => setConfirm({ type: "group", id: group._id, label: group.name })}><Trash2 size={16} /></button>
                </div>
              </article>);
            })}</div>}
          {confirm?.type === "group" && <ConfirmBar confirm={confirm} busy={busy} onCancel={() => setConfirm(null)} onConfirm={doDelete} extra="هتتمسح كل خدمات المجموعة معاها." />}
        </section>
      ) : (
        <section className="specialty-table-panel">
          <div className="specialty-panel-heading"><div><button type="button" className="secondary-button" onClick={() => { setOpenId(null); setItemForm(null); setLinkForm(null); setNotice(""); setConfirm(null); }}><ArrowRight size={16} /> كل المجموعات</button><h2>{open.name}{open.isActive === false ? " · معطّلة" : ""}{open.showInServices === false ? " · خارج خدمات المركز" : ""}</h2></div><div className="specialty-row-actions"><button type="button" className="secondary-button" disabled={busy} onClick={() => toggleServices(open)}>{open.showInServices === false ? <EyeOff size={16} /> : <Eye size={16} />} {open.showInServices === false ? "إظهار في خدمات المركز" : "إخفاء من خدمات المركز"}</button><button type="button" className={`secondary-button ${open.isActive === false ? "" : "danger-bg"}`} disabled={busy} onClick={() => toggleGroup(open)}><Power size={16} /> {open.isActive === false ? "تفعيل المجموعة" : "تعطيل المجموعة"}</button><button type="button" className="secondary-button" disabled={busy || open.items.length === 0} onClick={() => { setItemForm(null); setLinkForm({ specialtyId: "" }); setNotice(""); }}><Link2 size={16} /> ربط كل الخدمات بتخصص</button><button className="primary-button specialty-add-button" disabled={busy} onClick={() => { setLinkForm(null); setNotice(""); setItemForm({ name: "", price: "", specialtyId: "" }); }}><Plus size={18} /> إضافة خدمة</button></div></div>
          {itemForm && (
            <form className="service-group-item-form" onSubmit={saveItem}>
              <label className="field-label">اسم الخدمة <i>*</i><input required value={itemForm.name} onChange={(event) => setItemForm({ ...itemForm, name: event.target.value })} placeholder="مثال: سونار حمل" /></label>
              <label className="field-label">السعر بالجنيه (اختياري)<input type="number" min={0} max={1000000} step="0.01" value={itemForm.price} onChange={(event) => setItemForm({ ...itemForm, price: event.target.value })} placeholder="اتركيه فاضي لو السعر مش معلن" /></label>
              <label className="field-label">التخصص (اختياري)
                <select value={itemForm.specialtyId} onChange={(event) => setItemForm({ ...itemForm, specialtyId: event.target.value })}><option value="">بدون تخصص</option>{specialties.map((specialty) => <option key={specialty._id} value={specialty._id}>{specialty.name}</option>)}</select>
              </label>
              <div className="specialty-editor-actions"><button type="button" className="secondary-button" onClick={() => setItemForm(null)}><X size={15} /> إلغاء</button><button className="primary-button" disabled={busy}>{busy ? "جارٍ الحفظ..." : itemForm.id ? "حفظ التعديل" : "إضافة"}</button></div>
            </form>)}
          {linkForm && (
            <form className="service-group-item-form" onSubmit={linkAll}>
              <label className="field-label">التخصص اللي هتتربط بيه كل خدمات المجموعة <i>*</i>
                <select required value={linkForm.specialtyId} onChange={(event) => setLinkForm({ specialtyId: event.target.value })}><option value="">اختاري التخصص</option>{specialties.map((specialty) => <option key={specialty._id} value={specialty._id}>{specialty.name}</option>)}</select>
              </label>
              <p>هيتربط {open.items.length} خدمة في «{open.name}» بالتخصص المختار، وأي خدمة ليها تخصص تاني هيتغيّر.</p>
              <div className="specialty-editor-actions"><button type="button" className="secondary-button" onClick={() => setLinkForm(null)}><X size={15} /> إلغاء</button><button className="primary-button" disabled={busy || !linkForm.specialtyId}>{busy ? "جارٍ الربط..." : "ربط الكل"}</button></div>
            </form>)}
          {notice && <div className="form-success" role="status">{notice}</div>}
          {open.items.length === 0 ? <div className="specialty-empty-state"><h3>لسه مفيش خدمات في المجموعة</h3><p>اضغطي «إضافة خدمة».</p></div>
            : <div className="service-table-wrap"><table className="service-table"><thead><tr><th>#</th><th>الخدمة</th><th>التخصص</th><th>السعر</th><th>الإجراءات</th></tr></thead><tbody>
              {open.items.map((item, index) => {
                const off = item.isActive === false;
                return (
                <tr key={item._id} className={off ? "is-off" : ""}><td className="specialty-row-index">{index + 1}</td><td><strong>{item.name}</strong>{off && <span className="service-off-tag">معطّلة</span>}</td><td>{specialtyName(item.specialtyId) || "—"}</td><td><strong className="service-price-cell">{money(item.price)}</strong></td>
                  <td><div className="specialty-row-actions">
                    <button type="button" className={`specialty-action ${off ? "activate" : "pause"}`} disabled={busy} aria-label={off ? `تفعيل ${item.name}` : `تعطيل ${item.name}`} title={off ? "تفعيل الخدمة" : "تعطيل الخدمة"} onClick={() => toggleItem(item)}><Power size={16} /></button>
                    <button type="button" className="specialty-action edit" aria-label={`تعديل ${item.name}`} onClick={() => setItemForm({ id: item._id, name: item.name, price: hasPrice(item.price) ? item.price : "", specialtyId: item.specialtyId || "" })}><Pencil size={16} /></button>
                    <button type="button" className="specialty-action delete" aria-label={`حذف ${item.name}`} onClick={() => setConfirm({ type: "item", id: item._id, label: item.name })}><Trash2 size={16} /></button>
                  </div></td></tr>);
              })}
            </tbody></table></div>}
          {confirm?.type === "item" && <ConfirmBar confirm={confirm} busy={busy} onCancel={() => setConfirm(null)} onConfirm={doDelete} />}
        </section>
      )}
    </div>
  );
}

function GroupForm({ form, setForm, onSubmit, busy }) {
  return (
    <form className="service-group-item-form" onSubmit={onSubmit}>
      <label className="field-label">اسم المجموعة <i>*</i><input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="مثال: خدمات عيادات النساء" /></label>
      <div className="specialty-editor-actions"><button type="button" className="secondary-button" onClick={() => setForm(null)}>إلغاء</button><button className="primary-button" disabled={busy}>{busy ? "جارٍ الحفظ..." : form.id ? "حفظ" : "إنشاء المجموعة"}</button></div>
    </form>
  );
}

function ConfirmBar({ confirm, busy, onCancel, onConfirm, extra }) {
  return (
    <div className="service-group-confirm" role="alert"><span>حذف «{confirm.label}» نهائيًا؟ {extra}</span><button type="button" className="secondary-button" disabled={busy} onClick={onCancel}>رجوع</button><button type="button" className="primary-button danger-bg" disabled={busy} onClick={onConfirm}>{busy ? "جارٍ الحذف..." : "تأكيد الحذف"}</button></div>
  );
}
