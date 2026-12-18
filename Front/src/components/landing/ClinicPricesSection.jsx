import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import { inquiryHref, labInquiryHref } from '../../utils/inquiryLink';

const formatPrice = (value) => `${new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(Number(value) || 0)} جنيه`;

// Cards come from the service groups the clinic admin creates in the dashboard.
// A group marked as a clinic (showInServices === false) stays out of this section and shows on its clinic page only.
export default function ClinicPricesSection({ serviceGroups = [], clinic: clinicInfo }) {
  const groups = useMemo(() => serviceGroups
    .filter((group) => group.isActive !== false && group.showInServices !== false && group.items?.length)
    .map((group) => ({ id: group._id, name: group.name, services: group.items })), [serviceGroups]);
  const [open, setOpen] = useState(null);
  const [query, setQuery] = useState('');
  const clinic = groups.find((item) => item.id === open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setOpen(null); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open]);

  const shown = useMemo(() => {
    if (!clinic) return [];
    const term = query.trim().toLowerCase();
    return term ? clinic.services.filter((service) => service.name.toLowerCase().includes(term)) : clinic.services;
  }, [clinic, query]);

  const close = () => { setOpen(null); setQuery(''); };
  const choose = (id) => { setQuery(''); setOpen(id); };

  if (!groups.length) return null;
  return (
    <section id="services" className="landing-prices" dir="rtl">
      <div className="landing-section-heading"><div><span>رعاية متكاملة</span><h2>خدمات المركز</h2><p>اضغط على المجموعة لعرض خدماتها وأسعارها.</p></div></div>
      <div className="landing-prices-grid">
        {groups.map((item) => <button type="button" key={item.id} className="landing-prices-chip" onClick={() => choose(item.id)}><b>{item.name}</b></button>)}
        <a className="landing-prices-chip" href={labInquiryHref()} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}><b>التحاليل الطبية</b></a>
      </div>
      {clinic && createPortal(<div className="landing-prices-overlay" dir="rtl" onClick={close}>
        <div className="landing-prices-modal" role="dialog" aria-modal="true" aria-label={clinic.name} onClick={(event) => event.stopPropagation()}>
          <header><h3>{clinic.name}</h3><button type="button" aria-label="إغلاق" onClick={close}><X size={18} /></button></header>
          {clinic.services.length > 12 && <label className="landing-prices-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن خدمة" /></label>}
          <ul>
            {shown.map((service, index) => <li key={service._id || index}>
              <span>{service.name}</span>
              <b>{Number(service.price) > 0 ? formatPrice(service.price) : (inquiryHref(clinicInfo, service.name) ? <a href={inquiryHref(clinicInfo, service.name)} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>اتصل للاستعلام</a> : 'اتصل للاستعلام')}</b>
            </li>)}
            {!shown.length && <li className="landing-prices-none">لا توجد نتائج.</li>}
          </ul>
        </div>
      </div>, document.body)}
    </section>
  );
}
