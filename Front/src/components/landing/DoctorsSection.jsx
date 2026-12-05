import { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Stethoscope, UserRound } from 'lucide-react';

const PER_PAGE = 8;

// Display only: degree without the داخل/خارج part, one spelling. Stored values are not changed.
function displayTitle(title) {
  const text = String(title || '').trim();
  if (!text) return '';
  if (/[اأإ]خصائ/.test(text)) return 'أخصائي';
  if (/[اأإ]ستشار/.test(text)) return 'استشاري';
  return text.replace(/\s*[-–]\s*(داخل|خارج)\s*$/, '').trim();
}

export default function DoctorsSection({ doctors = [], heading = 'أطباؤنا', subtitle = 'نخبة من الأطباء المتخصصين في رعايتك.', showLink = true, emptyText = 'سيتم عرض الأطباء المتاحين هنا قريبًا.', id = 'doctors', hideHeading = false }) {
  const active = doctors.filter((doctor) => doctor.isActive !== false);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(active.length / PER_PAGE));
  const current = Math.min(page, pages - 1);
  const shown = active.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE);
  return (
    <section id={id} className="landing-doctors" dir="rtl">
      {!hideHeading && <div className="landing-section-heading"><div>{heading !== 'الفريق الطبي' && <span>الفريق الطبي</span>}<h2>{heading}</h2><p>{subtitle}</p></div>{showLink && <a href="#contact">تعرف على الفريق <ArrowLeft size={17} /></a>}</div>}
      {active.length ? <><div className="landing-doctor-grid">{shown.map((doctor) => <article className="landing-doctor-card" key={doctor._id}><div className="landing-doctor-photo">{doctor.image ? <img src={doctor.image} alt={doctor.name} onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : <span aria-hidden="true"><UserRound size={42} /></span>}</div><div className="landing-doctor-copy"><b>{doctor.name}</b>{displayTitle(doctor.title) && <em className="landing-doctor-title">{displayTitle(doctor.title)}</em>}<span><Stethoscope size={14} />{doctor.specialtyId?.name || 'طبيب متخصص'}</span></div></article>)}</div>{pages > 1 && <div className="landing-doctor-pager"><button type="button" onClick={() => setPage(current - 1)} disabled={current === 0} aria-label="السابق"><ChevronRight size={22} /></button><b>{current + 1} / {pages}</b><button type="button" onClick={() => setPage(current + 1)} disabled={current >= pages - 1} aria-label="التالي"><ChevronLeft size={22} /></button></div>}</> : <div className="landing-empty-line">{emptyText}</div>}
    </section>
  );
}
