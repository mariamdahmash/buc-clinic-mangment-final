import { useEffect, useMemo, useState } from 'react';
import { HeartPulse, RefreshCw, Stethoscope, ArrowRight, CalendarDays, ChevronDown, UsersRound, Layers3 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { fetchClinicDataBySlug } from '../api/publicApi';
import DoctorsSection from '../components/landing/DoctorsSection';
import { inquiryHref } from '../utils/inquiryLink';
import Footer from '../components/common/Footer';

const formatPrice = (value) => `${new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(Number(value) || 0)} جنيه`;
const sameId = (a, b) => String(a?._id || a || '') === String(b?._id || b || '');

// Phones: doctors and services start collapsed and open on tap.
function useIsPhone() {
  const query = '(max-width: 560px)';
  const read = () => typeof window !== 'undefined' && window.matchMedia(query).matches;
  const [phone, setPhone] = useState(read);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setPhone(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return phone;
}

function Toggle({ icon: Icon, title, count, open, onClick, controls }) {
  return <button type="button" className={`specialty-toggle${open ? ' is-open' : ''}`} onClick={onClick} aria-expanded={open} aria-controls={controls}>
    <span className="specialty-toggle__icon"><Icon size={20} /></span>
    <span className="specialty-toggle__text"><b>{title}</b><small>{count}</small></span>
    <span className="specialty-toggle__hint">{open ? 'إخفاء' : 'اضغط للعرض'}</span>
    <ChevronDown size={20} className="specialty-toggle__chevron" />
  </button>;
}

// One specialty: its doctors and the services linked to it.
export default function SpecialtyPage() {
  const { slug, specialtyId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const phone = useIsPhone();
  const [openDoctors, setOpenDoctors] = useState(false);
  const [openServices, setOpenServices] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    window.scrollTo(0, 0);
    fetchClinicDataBySlug(slug)
      .then((result) => { if (!cancelled) { setData(result); setError(''); } })
      .catch((requestError) => { if (!cancelled) setError(requestError.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug]);

  const specialty = data?.specialties?.find((item) => sameId(item._id, specialtyId));
  const doctors = useMemo(() => (data?.doctors || []).filter((doctor) => sameId(doctor.specialtyId, specialtyId)), [data, specialtyId]);
  // A service with no specialty of its own belongs to the whole clinic, so it is offered
  // on every specialty page; one that names a specialty appears only on that page.
  const belongsHere = (item) => !item.specialtyId || sameId(item.specialtyId, specialtyId);
  const groups = useMemo(() => {
    const list = (data?.serviceGroups || [])
      .map((group) => ({ id: group._id, name: group.name, items: (group.items || []).filter((item) => item.isActive !== false && belongsHere(item)) }))
      .filter((group) => group.items.length);
    const loose = (data?.services || []).filter((service) => belongsHere(service));
    if (loose.length) list.push({ id: 'loose', name: 'خدمات أخرى', items: loose });
    return list;
  }, [data, specialtyId]);
  const serviceCount = groups.reduce((sum, group) => sum + group.items.length, 0);
  const back = `/${slug}`;

  if (loading) return <main className="landing-state" dir="rtl"><span><HeartPulse size={28} /></span><b>جاري تحميل البيانات...</b><i /></main>;
  if (error || !data?.clinic) return <main className="landing-state landing-state--error" dir="rtl"><span><HeartPulse size={28} /></span><h1>تعذر تحميل الصفحة</h1><p>{error || 'العيادة غير متاحة حاليًا.'}</p><button onClick={() => window.location.reload()}><RefreshCw size={17} /> إعادة المحاولة</button></main>;
  if (!specialty) return <main className="landing-state landing-state--error" dir="rtl"><span><Stethoscope size={28} /></span><h1>التخصص غير موجود</h1><p>قد يكون التخصص غير متاح حاليًا.</p><Link to={back} className="specialty-back-link"><ArrowRight size={17} /> العودة لصفحة العيادة</Link></main>;

  const logo = data.clinic.logo || '/buc-family-health-center-logo.jpg';
  return <div className="landing-page landing-page--reference specialty-page">
    <header className="public-header" dir="rtl">
      <Link to={back} className="public-brand" aria-label={data.clinic.name}><img src={logo} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} /></Link>
      <Link to={back} className="specialty-back-link"><ArrowRight size={17} /> العودة لصفحة العيادة</Link>
      <Link to={`${back}#booking`} className="public-booking-link"><CalendarDays size={17} /> حجز موعد</Link>
    </header>
    <main dir="rtl">
      <section className="specialty-hero">
        <span><Stethoscope size={28} /></span>
        <div><small>{data.clinic.name}</small><h1>{specialty.name}</h1><p>{specialty.description || 'فحوصات واستشارات متخصصة.'}</p></div>
        <ul><li><b>{doctors.length}</b> طبيب</li><li><b>{serviceCount}</b> خدمة</li></ul>
      </section>
      {phone && <div className="specialty-toggle-wrap"><Toggle icon={UsersRound} title="الفريق الطبي" count={`${doctors.length} طبيب`} open={openDoctors} onClick={() => setOpenDoctors((value) => !value)} controls="specialty-doctors" /></div>}
      {(!phone || openDoctors) && <DoctorsSection id="specialty-doctors" doctors={doctors} hideHeading={phone} heading="الفريق الطبي" subtitle={`الأطباء المرتبطون بتخصص ${specialty.name}.`} showLink={false} emptyText="لا يوجد أطباء مرتبطون بهذا التخصص حاليًا." />}
      {phone && <div className="specialty-toggle-wrap"><Toggle icon={Layers3} title="خدمات العيادة" count={`${serviceCount} خدمة`} open={openServices} onClick={() => setOpenServices((value) => !value)} controls="specialty-services" /></div>}
      {(!phone || openServices) && <section id="specialty-services" className="specialty-services" dir="rtl">
        {!phone && <div className="landing-section-heading"><div><span>الخدمات</span><h2>خدمات العيادة</h2><p>خدمات العيادة المتاحة في تخصص {specialty.name}.</p></div></div>}
        {groups.length ? <div className="specialty-services-grid">{groups.map((group) => <article key={group.id} className="specialty-services-card">
          <h3>{group.name}<small>{group.items.length} خدمة</small></h3>
          <ul>{group.items.map((item, index) => <li key={item._id || index}><span>{item.name}</span><b>{Number(item.price) > 0 ? formatPrice(item.price) : (inquiryHref(data.clinic, item.name) ? <a href={inquiryHref(data.clinic, item.name)} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>اتصل للاستعلام</a> : 'اتصل للاستعلام')}</b></li>)}</ul>
        </article>)}</div> : <div className="landing-empty-line">لا توجد خدمات مرتبطة بهذا التخصص حاليًا.</div>}
      </section>}
      <div className="specialty-back-wrap"><Link to={back} className="specialty-back-link"><ArrowRight size={17} /> العودة لصفحة العيادة</Link></div>
    </main>
    <Footer clinic={data.clinic} />
  </div>;
}
