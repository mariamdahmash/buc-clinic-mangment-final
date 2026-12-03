import { useEffect, useState } from 'react';
import { HeartPulse, RefreshCw } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { fetchClinicDataBySlug } from '../api/publicApi';
import Header from '../components/common/Header';
import HeroSection from '../components/landing/HeroSection';
import ServicesSection from '../components/landing/ServicesSection';
import DoctorsSection from '../components/landing/DoctorsSection';
import ClinicPricesSection from '../components/landing/ClinicPricesSection';
import SpecialtiesSection from '../components/landing/SpecialtiesSection';
import ContactForm from '../components/landing/ContactForm';
import ClinicInfoStrip from '../components/landing/ClinicInfoStrip';
import Footer from '../components/common/Footer';

export default function ClinicLandingPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchClinicDataBySlug(slug)
      .then((result) => { if (!cancelled) { setData(result); setError(''); } })
      .catch((requestError) => { if (!cancelled) setError(requestError.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug]);

  if (loading) return <main className="landing-state" dir="rtl"><span><HeartPulse size={28} /></span><b>جاري تحميل بيانات العيادة...</b><i /></main>;
  if (error || !data?.clinic) return <main className="landing-state landing-state--error" dir="rtl"><span><HeartPulse size={28} /></span><h1>تعذر تحميل صفحة العيادة</h1><p>{error || 'العيادة غير متاحة حاليًا.'}</p><button onClick={() => window.location.reload()}><RefreshCw size={17} /> إعادة المحاولة</button></main>;

  const { clinic, specialties = [], services = [], serviceGroups = [], doctors = [], schedules = [] } = data;
  return <div className="landing-page landing-page--reference">
    <Header clinic={clinic} />
    <main>
      <HeroSection clinic={clinic} doctors={doctors} schedules={schedules} />
      <ServicesSection services={services} />
      <ClinicPricesSection serviceGroups={serviceGroups} />
      <SpecialtiesSection specialties={specialties} />
      <DoctorsSection doctors={doctors} />
      <ClinicInfoStrip clinic={clinic} />
      <ContactForm clinic={clinic} specialties={specialties} />
    </main>
    <Footer clinic={clinic} />
  </div>;
}
