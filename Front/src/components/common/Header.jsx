import { useState } from 'react';
import { Menu, X, ArrowLeft, CalendarDays, House, Info, UsersRound, Layers3, Stethoscope } from 'lucide-react';

const links = [
  { label: 'الرئيسية', href: '#home', icon: House, active: true },
  { label: 'عن العيادة', href: '#about', icon: Info },
  { label: 'الأطباء', href: '#doctors', icon: UsersRound },
  { label: 'التخصصات', href: '#specialties', icon: Stethoscope },
  { label: 'الخدمات', href: '#services', icon: Layers3 },
];

export default function Header({ clinic, onBook }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const logo = clinic?.logo || '/buc-family-health-center-logo.jpg';
  return (
    <header className="public-header" dir="rtl">
      <a href="#home" className="public-brand" aria-label={clinic?.name || 'BUC Clinic Management'}>
        <img src={logo} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
      </a>
      <nav className="public-nav" aria-label="التنقل الرئيسي">
        {links.map(({ label, href, icon: Icon, active }) => <a key={href} href={href} className={active ? 'is-active' : ''}><Icon size={17} />{label}</a>)}
      </nav>
      <a href="#booking" className="public-booking-link" onClick={(event) => { event.preventDefault(); onBook?.(); }}><CalendarDays size={17} /> حجز موعد</a>
      <button type="button" className="public-menu-toggle" aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X /> : <Menu />}</button>
      {menuOpen && <nav className="public-mobile-nav" aria-label="قائمة الهاتف">{links.map(({ label, href, icon: Icon }) => <a key={href} href={href} onClick={() => setMenuOpen(false)}><Icon size={17} />{label}</a>)}<a href="#booking" onClick={(event) => { event.preventDefault(); setMenuOpen(false); onBook?.(); }}><CalendarDays size={17} />حجز موعد</a></nav>}
    </header>
  );
}
