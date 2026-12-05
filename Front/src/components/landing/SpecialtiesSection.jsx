import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Stethoscope } from 'lucide-react';

// Cards per row follows the screen: 4 on large, 2 on tablets, 1 on phones. Two rows are shown at a time.
function useColumns() {
  const read = () => {
    if (typeof window === 'undefined') return 4;
    if (window.matchMedia('(min-width: 1024px)').matches) return 4;
    if (window.matchMedia('(min-width: 640px)').matches) return 2;
    return 1;
  };
  const [columns, setColumns] = useState(read);
  useEffect(() => {
    const onResize = () => setColumns(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return columns;
}

const gridCols = { 4: 'grid-cols-4', 2: 'grid-cols-2', 1: 'grid-cols-1' };

export default function SpecialtiesSection({ specialties }) {
  const columns = useColumns();
  const { slug } = useParams();
  const [page, setPage] = useState(0);
  if (!specialties || specialties.length === 0) return null;

  const perPage = columns * 2;
  const pages = Math.ceil(specialties.length / perPage);
  const current = Math.min(page, pages - 1);
  const shown = specialties.slice(current * perPage, current * perPage + perPage);
  const arrow = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-brand-100 bg-white text-brand-700 shadow-sm transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-30';

  return (
    <section id="specialties" className="scroll-mt-24 bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-extrabold text-brand-600">الأقسام الطبية</span>
          <h2 className="mt-3 text-3xl font-extrabold text-brand-950 sm:text-4xl">التخصصات المتاحة بالمركز</h2>
        </div>

        <div className="mt-10 flex items-center gap-3 sm:gap-4">
          {pages > 1 && (
            <button type="button" className={arrow} onClick={() => setPage(current - 1)} disabled={current === 0} aria-label="السابق" data-testid="specialties-prev">
              <ChevronRight size={22} />
            </button>
          )}
          <div className={`grid min-w-0 flex-1 gap-4 sm:gap-6 ${gridCols[columns]}`} data-testid="specialties-grid">
            {shown.map((spec) => (
              <Link to={`/${slug}/specialty/${spec._id}`} key={spec._id} className="specialty-card-link rounded-3xl border border-slate-100 bg-brand-50/40 p-6 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                  <Stethoscope size={28} />
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-brand-950">{spec.name}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{spec.description || 'فحوصات واستشارات متخصصة.'}</p>
              </Link>
            ))}
          </div>
          {pages > 1 && (
            <button type="button" className={arrow} onClick={() => setPage(current + 1)} disabled={current >= pages - 1} aria-label="التالي" data-testid="specialties-next">
              <ChevronLeft size={22} />
            </button>
          )}
        </div>
        {pages > 1 && <p className="mt-4 text-center text-sm font-bold text-slate-500">{current + 1} / {pages}</p>}
      </div>
    </section>
  );
}
