import { useEffect, useRef, useState } from 'react';
import { Handshake } from 'lucide-react';

// شركات التعاقد: بتظهر بعد فريق الأطباء وقبل بيانات التواصل، في سطر واحد بيتسكرول
// بالعرض (scroll snap) عشان يفضل مرتب على الموبايل والكمبيوتر.
// الاسم بس كفاية، والشعار والوصف بيخلّوا الكارت أحلى. القسم كله بيختفي لو مفيش شركات.
export default function ContractingCompaniesSection({ companies = [] }) {
  const active = companies.filter((company) => company.isActive !== false && company.name);
  const rowRef = useRef(null);
  // سحب بالماوس على الكمبيوتر: عجلة الماوس العادية مش بتعمل scroll أفقي
  const drag = useRef({ active: false, startX: 0, startLeft: 0 });
  // في RTL بداية السطر على اليمين: left = لسه فيه شركات مستخبية على الشمال
  const [edges, setEdges] = useState({ left: false, right: false });

  const readEdges = () => {
    const row = rowRef.current;
    if (!row) return;
    const remaining = row.scrollWidth - row.clientWidth;
    const position = Math.abs(row.scrollLeft);
    setEdges({ left: remaining - position > 4, right: position > 4 });
  };

  const startDrag = (event) => {
    const row = rowRef.current;
    if (!row || event.pointerType === 'touch' || event.button !== 0) return;
    drag.current = { active: true, startX: event.clientX, startLeft: row.scrollLeft };
    row.setPointerCapture?.(event.pointerId);
    row.classList.add('is-dragging');
  };

  const moveDrag = (event) => {
    const row = rowRef.current;
    if (!row || !drag.current.active) return;
    row.scrollLeft = drag.current.startLeft + (event.clientX - drag.current.startX);
  };

  // بعد السحب بنثبّت السطر على أقرب كارت عشان ميفضلش واقف نص كارت
  const snapToNearest = () => {
    const row = rowRef.current;
    if (!row) return;
    const rowRight = row.getBoundingClientRect().right;
    let nearest = null;
    for (const card of row.children) {
      const distance = card.getBoundingClientRect().right - rowRight;
      if (nearest === null || Math.abs(distance) < Math.abs(nearest)) nearest = distance;
    }
    if (nearest !== null && Math.abs(nearest) > 1) {
      row.scrollTo({ left: row.scrollLeft - nearest, behavior: 'smooth' });
    }
  };

  const endDrag = (event) => {
    const row = rowRef.current;
    if (!row || !drag.current.active) return;
    drag.current = { active: false, startX: 0, startLeft: 0 };
    row.releasePointerCapture?.(event.pointerId);
    row.classList.remove('is-dragging');
    snapToNearest();
  };

  useEffect(() => {
    readEdges();
    const onResize = () => readEdges();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [active.length]);

  if (!active.length) return null;
  return (
    <section id="partners" className="landing-partners" dir="rtl">
      <div className="landing-section-heading">
        <div>
          <span>ثقة وشراكة</span>
          <h2>شركات متعاقدة معنا</h2>
          <p>جهات وصناديق بتتعامل مع المركز بتعاقد مباشر.</p>
        </div>
        <span className="landing-partners-count" aria-hidden="true"><Handshake size={16} />{active.length} جهة</span>
      </div>
      <div className="landing-partner-scroller">
        <div
          className="landing-partner-row"
          ref={rowRef}
          onScroll={readEdges}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          tabIndex={0}
          role="group"
          aria-label="شركات متعاقدة معنا، اسحب لعرض الباقي"
        >
          {active.map((company) => (
            <article className="landing-partner-card" key={company._id}>
              <div className="landing-partner-logo">
                {company.logo
                  ? <img src={company.logo} alt={company.name} onError={(event) => { event.currentTarget.style.display = 'none'; }} />
                  : <span aria-hidden="true">{company.name.trim().charAt(0)}</span>}
              </div>
              <div className="landing-partner-copy">
                <b>{company.name}</b>
                {company.description && <small>{company.description}</small>}
              </div>
            </article>
          ))}
        </div>
        {edges.left && <span className="landing-partner-fade landing-partner-fade--left" aria-hidden="true" />}
        {edges.right && <span className="landing-partner-fade landing-partner-fade--right" aria-hidden="true" />}
      </div>
    </section>
  );
}
