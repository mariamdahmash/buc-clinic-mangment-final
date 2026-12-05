import { useEffect } from 'react';
import { X } from 'lucide-react';
import BookingSection from './BookingSection';

// Booking opens in a dialog so the hero banner is never covered by the form.
export default function BookingDialog({ open, onClose, clinic, doctors, schedules }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous; };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="booking-dialog" role="dialog" aria-modal="true" aria-label="حجز موعد" dir="rtl" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="booking-dialog__panel">
        <button type="button" className="booking-dialog__close" aria-label="إغلاق" onClick={onClose}><X size={20} /></button>
        <BookingSection clinic={clinic} doctors={doctors} schedules={schedules} />
      </div>
    </div>
  );
}
