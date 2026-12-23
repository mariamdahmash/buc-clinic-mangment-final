import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import AdminShell from "../../components/admin/AdminShell";
import { apiRequest } from "../../api/http";
import { useAuth } from "../../context/AuthContext";
import { connectAdminSocket } from "../../api/socket";

export default function AdminLayout() {
  const { token, signOut } = useAuth();
  const [data, setData] = useState({
    specialties: [],
    doctors: [],
    services: [],
    schedules: [],
    bookings: [],
    contractingCompanies: [],
  });
  const [clinic, setClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [globalError, setGlobalError] = useState("");
  const [notifications, setNotifications] = useState([]);

  const request = (path, options = {}) => apiRequest(path, { token, ...options });

  async function load() {
    setLoading(true);
    setGlobalError("");
    try {
      const keys = ["specialties", "doctors", "services", "schedules", "bookings", "contractingCompanies"];
      // مسارات مختلفة عن اسم المفتاح: الخدمات هي مجموعات الخدمات
      const paths = { services: "/service-groups", contractingCompanies: "/contracting-companies" };
      const values = await Promise.all(keys.map((k) => request(paths[k] || "/" + k)));
      const nextData = Object.fromEntries(keys.map((k, i) => [k, values[i]]));
      setData((current) => ({
        ...nextData,
        bookings: mergeBookings(nextData.bookings, current.bookings),
      }));
      setClinic(await request("/clinic/me"));
    } catch (e) {
      setGlobalError(e?.message || "حدث خطأ أثناء تحميل البيانات");
      if (e?.status === 401) signOut();
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;
    const socket = connectAdminSocket(token);
    socket.on("booking:new", (booking) => {
      setData((current) => ({
        ...current,
        bookings: mergeBookings([booking], current.bookings),
      }));
      setNotifications((current) => [
        { ...booking, read: false },
        ...current.filter((item) => item._id !== booking._id),
      ].slice(0, 10));
    });
    return () => socket.disconnect();
  }, [token]);

  const markNotificationsRead = () => setNotifications((items) => items.map((item) => ({ ...item, read: true })));

  const counts = Object.fromEntries(
    Object.entries(data).map(([k, arr]) => [k, arr.length])
  );

  return (
    <AdminShell
      title={clinic?.name || "إدارة العيادة"}
      subtitle="كل ما تحتاجه لإدارة يوم العيادة، في مكان واحد."
      counts={counts}
      notifications={notifications}
      onMarkNotificationsRead={markNotificationsRead}
    >
      {globalError && (
        <div className="form-error" role="alert">
          {globalError}
        </div>
      )}

      <Outlet context={{ data, clinic, loading, load, request }} />
    </AdminShell>
  );
}

function mergeBookings(primary = [], secondary = []) {
  const byId = new Map();
  for (const booking of [...primary, ...secondary]) {
    if (booking?._id) byId.set(String(booking._id), booking);
  }
  return [...byId.values()].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
}
