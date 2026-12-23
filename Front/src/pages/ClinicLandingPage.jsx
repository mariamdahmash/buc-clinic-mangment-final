import { useEffect, useState } from 'react';
import { HeartPulse, RefreshCw } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { fetchClinicDataBySlug } from '../api/publicApi';
import Header from '../components/common/Header';
import HeroSection from '../components/landing/HeroSection';
import DoctorsSection from '../components/landing/DoctorsSection';
import ContractingCompaniesSection from '../components/landing/ContractingCompaniesSection';
import ClinicPricesSection from '../components/landing/ClinicPricesSection';
import SpecialtiesSection from '../components/landing/SpecialtiesSection';
import ContactForm from '../components/landing/ContactForm';
import BookingDialog from '../components/landing/BookingDialog';
import ClinicInfoStrip from '../components/landing/ClinicInfoStrip';
import Footer from '../components/common/Footer';

export default function ClinicLandingPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchClinicDataBySlug(slug)
      .then((result) => { if (!cancelled) { setData(result); setError(''); } })
      .catch((requestError) => { if (!cancelled) setError(requestError.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    const openFromHash = () => { if (window.location.hash === '#booking') setBookingOpen(true); };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  const closeBooking = () => {
    setBookingOpen(false);
    if (window.location.hash === '#booking') window.history.replaceState(null, '', window.location.pathname + window.location.search);
  };

  if (loading) return <main className="landing-state" dir="rtl"><span><HeartPulse size={28} /></span><b>جاري تحميل بيانات العيادة...</b><i /></main>;
  if (error || !data?.clinic) return <main className="landing-state landing-state--error" dir="rtl"><span><HeartPulse size={28} /></span><h1>تعذر تحميل صفحة العيادة</h1><p>{error || 'العيادة غير متاحة حاليًا.'}</p><button onClick={() => window.location.reload()}><RefreshCw size={17} /> إعادة المحاولة</button></main>;

  const { clinic, specialties = [], serviceGroups = [], doctors = [], contractingCompanies = [], schedules = [] } = data;
  return <div className="landing-page landing-page--reference">
    <Header clinic={clinic} onBook={() => setBookingOpen(true)} />
    <main>
      <HeroSection clinic={clinic} />
      <ClinicPricesSection serviceGroups={serviceGroups} clinic={clinic} />
      <SpecialtiesSection specialties={specialties} />
      <DoctorsSection doctors={doctors} />
      <ContractingCompaniesSection companies={contractingCompanies} />
      <ClinicInfoStrip clinic={clinic} />
      <ContactForm clinic={clinic} specialties={specialties} />
    </main>
    <Footer clinic={clinic} />
    <BookingDialog open={bookingOpen} onClose={closeBooking} clinic={clinic} doctors={doctors} schedules={schedules} />
  </div>;
}
