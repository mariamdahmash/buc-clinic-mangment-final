import { ArrowLeft, HeartPulse, MapPin, ShieldCheck, Stethoscope, UsersRound } from 'lucide-react';

export default function HeroSection({ clinic }) {
  const phone = clinic?.phoneNumbers?.[0];
  const email = clinic?.email;
  const location = clinic?.address;
  // Both clinics use their own banner artwork as the background photo, with no intro text.
  const heroVariant = clinic?.slug === 'badr-clinic' ? ' landing-hero--badr' : clinic?.slug === 'shorouk-clinic' ? ' landing-hero--shorouk' : '';
  return (
    <>
      <section id="home" className={`landing-hero${heroVariant}`} dir="rtl">
        <div className="landing-hero__image" aria-hidden="true" />
        <div className="landing-hero__inner">
          <div className="landing-hero__copy">
            <span className="landing-hero__badge"><span /> رعاية متخصصة في جامعة بدر</span>
            <h1>{clinic?.name || 'عيادة طب الأسنان الجامعية'}</h1>
            <p>نقدم رعاية طبية متميزة في جميع التخصصات بأحدث التقنيات وبإشراف نخبة من الأطباء المتخصصين.</p>
            <div className="landing-contact-chips">
              {phone && <a href={`tel:${phone}`}><span dir="ltr">{phone}</span><HeartPulse size={17} /></a>}
              {email && <a href={`mailto:${email}`}><span dir="ltr">{email}</span><span className="landing-chip-letter">@</span></a>}
              {location && <a href={clinic?.location?.googleMapsUrl || "#contact"} target={clinic?.location?.googleMapsUrl ? "_blank" : undefined} rel={clinic?.location?.googleMapsUrl ? "noreferrer" : undefined}><span>{location}</span><MapPin size={17} /></a>}
            </div>
            <a href="#services" className="landing-hero__more">تعرّف على خدماتنا <ArrowLeft size={18} /></a>
          </div>
        </div>
      </section>
      <div className="landing-benefits" aria-label="مميزات العيادة" dir="rtl">
        <div><UsersRound size={26} /><b>أطباء متخصصون</b></div>
        <div><Stethoscope size={26} /><b>خدمات متكاملة</b></div>
        <div><HeartPulse size={26} /><b>أجهزة حديثة</b></div>
        <div><ShieldCheck size={26} /><b>رعاية آمنة وموثوقة</b></div>
      </div>
    </>
  );
}
