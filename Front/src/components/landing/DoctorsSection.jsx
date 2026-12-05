import { ArrowLeft, Stethoscope, UserRound } from 'lucide-react';

export default function DoctorsSection({ doctors = [] }) {
  const active = doctors.filter((doctor) => doctor.isActive !== false);
  return (
    <section id="doctors" className="landing-doctors" dir="rtl">
      <div className="landing-section-heading"><div><span>الفريق الطبي</span><h2>أطباؤنا</h2><p>نخبة من الأطباء المتخصصين في رعايتك.</p></div><a href="#contact">تعرف على الفريق <ArrowLeft size={17} /></a></div>
      {active.length ? <div className="landing-doctor-grid">{active.map((doctor) => <article className="landing-doctor-card" key={doctor._id}><div className="landing-doctor-photo">{doctor.image ? <img src={doctor.image} alt={doctor.name} onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : <span aria-hidden="true"><UserRound size={42} /></span>}</div><div className="landing-doctor-copy"><b>{doctor.name}</b><span><Stethoscope size={14} />{doctor.specialtyId?.name || doctor.title || 'طبيب متخصص'}</span></div></article>)}</div> : <div className="landing-empty-line">سيتم عرض الأطباء المتاحين هنا قريبًا.</div>}
    </section>
  );
}
