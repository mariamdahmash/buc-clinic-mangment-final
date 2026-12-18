import { Mail, MapPin, Clock3, Phone } from 'lucide-react';

export default function ClinicInfoStrip({ clinic }) {
  return <section id="about" className="landing-info-strip" dir="rtl" aria-label="معلومات عن العيادة">
    {clinic?.address && (clinic?.location?.googleMapsUrl
      ? <a href={clinic.location.googleMapsUrl} target="_blank" rel="noreferrer"><span><MapPin size={22} /></span><section><b>موقع العيادة</b><small className="landing-info-strip__wrap">{clinic.address} · افتح على Google Maps</small></section></a>
      : <div><span><MapPin size={22} /></span><section><b>موقع متميز</b><small className="landing-info-strip__wrap">{clinic.address}</small></section></div>)}
    <div><span><Clock3 size={22} /></span><section><b>مواعيد العمل</b><small className="landing-info-strip__wrap">طوال أيام الأسبوع من ٨:٣٠ صباحاً حتى ١١ مساءً، والإجازات الرسمية من ٢:٣٠ ظهراً حتى ١٠:٣٠ مساءً · بتوقيت القاهرة</small></section></div>
    {clinic?.email && <a href={`mailto:${clinic.email}`}><span><Mail size={22} /></span><section><b>تواصل معنا</b><small dir="ltr">{clinic.email}</small></section></a>}
    {clinic?.phoneNumbers?.[0] && <a href={`tel:${clinic.phoneNumbers[0]}`}><span><Phone size={22} /></span><section><b>اتصل بنا</b><small dir="ltr">{clinic.phoneNumbers[0]}</small></section></a>}
  </section>;
}
