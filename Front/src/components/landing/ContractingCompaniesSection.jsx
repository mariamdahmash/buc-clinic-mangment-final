import { Handshake } from 'lucide-react';

// شركات التعاقد: بتظهر بعد فريق الأطباء وقبل بيانات التواصل.
// الاسم بس كفاية، والشعار والوصف بيخلّوا الكارت أحلى. القسم كله بيختفي لو مفيش شركات.
export default function ContractingCompaniesSection({ companies = [] }) {
  const active = companies.filter((company) => company.isActive !== false && company.name);
  if (!active.length) return null;
  return (
    <section id="partners" className="landing-partners" dir="rtl">
      <div className="landing-section-heading">
        <div>
          <span>ثقة وشراكة</span>
          <h2>شركات متعاقدة معنا</h2>
          <p>جهات وصناديق بتتعامل مع المركز بتعاقد مباشر.</p>
        </div>
        <span className="landing-partners-count" aria-hidden="true"><Handshake size={16} />{active.length} جهة</span>
      </div>
      <div className="landing-partner-grid">
        {active.map((company) => (
          <article className="landing-partner-card" key={company._id}>
            <div className="landing-partner-logo">
              {company.logo
                ? <img src={company.logo} alt={company.name} onError={(event) => { event.currentTarget.style.display = 'none'; }} />
                : <span aria-hidden="true">{company.name.trim().charAt(0)}</span>}
            </div>
            <div className="landing-partner-copy">
              <b>{company.name}</b>
              {company.description && <small>{company.description}</small>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
