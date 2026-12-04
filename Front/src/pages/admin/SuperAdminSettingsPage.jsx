import { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, LoaderCircle, Save } from "lucide-react";
import AdminShell from "../../components/admin/AdminShell";
import { getMe, updateCredentials } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";

const emptyPasswords = { currentPassword: "", newPassword: "", confirmPassword: "" };

function PasswordField({ label, value, onChange, required = false, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <label className="field-label">
      <span className="field-caption">{label}{required && <i>*</i>}</span>
      <span className="password-input-wrap">
        <input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} required={required} autoComplete={autoComplete} />
        <button type="button" className="password-toggle" onClick={() => setShow((v) => !v)} aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
    </label>
  );
}

export default function SuperAdminSettingsPage() {
  const { token } = useAuth();
  const [savedId, setSavedId] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;
    getMe(token)
      .then((me) => { if (alive) { setSavedId(me.nationalId || ""); setNationalId(me.nationalId || ""); } })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [token]);

  const setPw = (key) => (value) => setPasswords((p) => ({ ...p, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    const id = nationalId.trim();
    if (!/^\d{14}$/.test(id)) return setError("الرقم القومي لازم يكون 14 رقم.");
    if (passwords.newPassword && passwords.newPassword !== passwords.confirmPassword) return setError("تأكيد كلمة المرور غير مطابق.");
    setSaving(true);
    try {
      const body = { nationalId: id, currentPassword: passwords.currentPassword };
      if (passwords.newPassword) { body.newPassword = passwords.newPassword; body.confirmPassword = passwords.confirmPassword; }
      const me = await updateCredentials(token, body);
      setSavedId(me.nationalId);
      setNationalId(me.nationalId);
      setPasswords(emptyPasswords);
      setNotice("تم حفظ بيانات الدخول. استخدم البيانات الجديدة في تسجيل الدخول القادم.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="ضبط الإعدادات" subtitle="تغيير الرقم القومي وكلمة المرور الخاصة بمدير النظام">
      <div className="clinic-resource-page clinic-settings-page" dir="rtl">
        <section className="clinic-settings-card" aria-labelledby="sa-credentials-title">
          <div className="clinic-settings-heading">
            <span><KeyRound size={22} /></span>
            <div>
              <h3 id="sa-credentials-title">بيانات الدخول</h3>
              <p>لتغيير أي بيانات لازم تكتب كلمة المرور الحالية. سيب كلمة المرور الجديدة فاضية لو هتغيّر الرقم القومي بس.</p>
            </div>
          </div>
          {loading ? (
            <p>جارٍ التحميل...</p>
          ) : (
            <form className="admin-form sa-settings-form" onSubmit={submit}>
              <div className="form-grid">
                <label className="field-label">
                  <span className="field-caption">الرقم القومي<i>*</i></span>
                  <input value={nationalId} onChange={(e) => setNationalId(e.target.value)} inputMode="numeric" maxLength={14} required autoComplete="username" />
                </label>
                <PasswordField label="كلمة المرور الحالية" value={passwords.currentPassword} onChange={setPw("currentPassword")} required autoComplete="current-password" />
                <PasswordField label="كلمة المرور الجديدة" value={passwords.newPassword} onChange={setPw("newPassword")} autoComplete="new-password" />
                <PasswordField label="تأكيد كلمة المرور الجديدة" value={passwords.confirmPassword} onChange={setPw("confirmPassword")} autoComplete="new-password" />
              </div>
              <small className="sa-settings-hint">كلمة المرور الجديدة 12 حرفًا على الأقل.</small>
              {error && <div className="form-error" role="alert">{error}</div>}
              {notice && <div className="form-success" role="status">{notice}</div>}
              <div className="clinic-settings-footer sa-settings-footer">
                <span>الرقم القومي الحالي: {savedId || "-"}</span>
                <button className="primary-button" disabled={saving}>
                  {saving ? <><LoaderCircle className="spin" size={16} /> جارٍ الحفظ...</> : <><Save size={17} /> حفظ</>}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
