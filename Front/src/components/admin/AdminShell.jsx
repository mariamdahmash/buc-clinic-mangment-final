import { useEffect, useState } from "react";
import { Bell, BellRing, CalendarClock, Check, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";
import { useAuth } from "../../context/AuthContext";

export default function AdminShell({ title, subtitle, counts, children, variant = "", notifications = [], onMarkNotificationsRead }) {
  const { user } = useAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setSidebarOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);
  const isSuperAdmin = variant === "super-admin";
  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div className={`admin-layout ${isSuperAdmin ? "admin-layout--super" : ""}`} dir="rtl">
      <AdminSidebar counts={counts} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className={`admin-backdrop ${sidebarOpen ? "is-open" : ""}`} onClick={() => setSidebarOpen(false)} aria-hidden="true" />

      <main className="admin-main">
        <header className={`admin-topbar ${isSuperAdmin ? "admin-topbar--super" : ""}`}>
          <button type="button" className="admin-menu-button" aria-label="فتح القائمة" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)}><Menu size={21} /></button>
          <div className="admin-topbar-title">
            <span className="eyebrow">{isSuperAdmin ? "BUC CLINIC MANAGEMENT" : "BUC CLINIC / DASHBOARD"}</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {isSuperAdmin ? (
            <div className="admin-topbar-account">
              <span className="admin-topbar-avatar">{user?.name?.[0] || "م"}</span>
              <span><strong>{user?.name || "المدير العام"}</strong><small>Super Admin</small></span>
            </div>
          ) : (
            <div className="admin-topbar-actions">
              {user?.role === "clinicadmin" && (
                <div className="admin-notification-wrap">
                  <button
                    type="button"
                    className={`admin-notification-button ${unreadCount ? "has-unread" : ""}`}
                    aria-label={unreadCount ? `إشعارات الحجوزات الجديدة: ${unreadCount}` : "إشعارات الحجوزات"}
                    aria-expanded={notificationsOpen}
                    onClick={() => {
                      setNotificationsOpen((open) => !open);
                      if (unreadCount) onMarkNotificationsRead?.();
                    }}
                  >
                    {unreadCount ? <BellRing size={19} /> : <Bell size={19} />}
                    {unreadCount > 0 && <span className="admin-notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}
                  </button>
                  {notificationsOpen && (
                    <section className="admin-notification-popover" aria-label="إشعارات الحجوزات">
                      <header><div><strong>إشعارات الحجوزات</strong><small>{notifications.length} إشعار حديث</small></div><button type="button" onClick={() => setNotificationsOpen(false)} aria-label="إغلاق الإشعارات"><X size={17} /></button></header>
                      {notifications.length ? <div className="admin-notification-list">{notifications.map((item) => (
                        <Link key={item._id} to="/clinic-admin/bookings" onClick={() => setNotificationsOpen(false)} className={`admin-notification-item ${item.read ? "is-read" : ""}`}>
                          <span><CalendarClock size={17} /></span><div><strong>حجز جديد باسم {item.patientName}</strong><small>{formatBookingNotificationDate(item.date)} · {item.startTime}</small></div><Check size={14} />
                        </Link>
                      ))}</div> : <p className="admin-notification-empty">ستظهر هنا إشعارات الحجوزات الجديدة.</p>}
                      {notifications.length > 0 && <button className="admin-notification-clear" type="button" onClick={() => { onMarkNotificationsRead?.(); setNotificationsOpen(false); }}>تمت القراءة</button>}
                    </section>
                  )}
                </div>
              )}
              <div className="topbar-status"><span className="status-dot" /> مساحة الإدارة</div>
            </div>
          )}
        </header>
        <div className={`admin-content ${isSuperAdmin ? "admin-content--super" : ""}`}>{children}</div>
      </main>
    </div>
  );
}

function formatBookingNotificationDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}
