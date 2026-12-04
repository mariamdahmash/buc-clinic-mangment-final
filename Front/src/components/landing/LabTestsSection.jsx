import { FlaskConical } from 'lucide-react';

// Simple lab tests block: no list and no prices. The button fills the WhatsApp inquiry form below.
export default function LabTestsSection() {
  const ask = () => {
    window.dispatchEvent(new CustomEvent('inquiry:select', { detail: { service: 'التحاليل' } }));
    document.getElementById('inquiry-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => document.getElementById('name')?.focus({ preventScroll: true }), 400);
  };

  return (
    <section id="lab-tests" className="scroll-mt-24 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-extrabold text-brand-600">خدمات المعمل</span>
          <h2 className="mt-3 text-3xl font-extrabold text-brand-950 sm:text-4xl">التحاليل</h2>
        </div>

        <div className="mx-auto mt-10 max-w-md rounded-3xl border border-slate-100 bg-brand-50/40 p-6 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
            <FlaskConical size={28} />
          </div>
          <h3 className="mt-4 text-xl font-extrabold text-brand-950">التحاليل الطبية</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">جميع أنواع التحاليل الطبية متاحة.</p>
          <button type="button" onClick={ask} className="mt-5 w-full rounded-xl bg-brand-700 px-5 py-3 font-extrabold text-white shadow-lg shadow-brand-700/20 transition hover:bg-brand-800 sm:w-auto sm:px-10">استفسار</button>
        </div>
      </div>
    </section>
  );
}
