import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import ClinicLandingPage from './pages/ClinicLandingPage';
import SpecialtyPage from './pages/SpecialtyPage';
import NotFoundPage from './pages/NotFoundPage';
import LoginPage from './pages/LoginPage';
import SuperAdminDashboard from './pages/admin/SuperAdminDashboard';
import SuperAdminSettingsPage from "./pages/admin/SuperAdminSettingsPage";
import AdminLayout from './pages/admin/AdminLayout';
import ClinicOverview from './pages/admin/ClinicOverview';
import SpecialtiesPage from './pages/admin/SpecialtiesPage';
import DoctorsPage from './pages/admin/DoctorsPage';
import ServicesPage from './pages/admin/ServicesPage';
import SchedulesPage from './pages/admin/SchedulesPage';
import BookingsPage from './pages/admin/BookingsPage';
import ClinicSettingsPage from './pages/admin/ClinicSettingsPage';
import ContractingCompaniesPage from './pages/admin/ContractingCompaniesPage';
import { AuthProvider, useAuth } from './context/AuthContext';

function RoleGuard({ role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) {
    return (
      <Navigate
        to={
          user.role === 'superadmin'
            ? '/super-admin'
            : user.role === 'clinicadmin'
              ? '/clinic-admin'
              : '/login'
        }
        replace
      />
    );
  }
  return <Outlet />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* مسارات مدير النظام */}
      <Route element={<RoleGuard role="superadmin" />}>
        <Route path="/super-admin" element={<SuperAdminDashboard />} />
        <Route path="/super-admin/settings" element={<SuperAdminSettingsPage />} />
      </Route>

      {/* مسارات مدير العيادة (السايد بار + الصفحات المستقلة) */}
      <Route element={<RoleGuard role="clinicadmin" />}>
        <Route path="/clinic-admin" element={<AdminLayout />}>
          <Route index element={<ClinicOverview />} />
          <Route path="specialties" element={<SpecialtiesPage />} />
          <Route path="doctors" element={<DoctorsPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="schedules" element={<SchedulesPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="contracting-companies" element={<ContractingCompaniesPage />} />
          <Route path="settings" element={<ClinicSettingsPage />} />
        </Route>
      </Route>

      {/* المسارات العامة للعيادات */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/:slug" element={<ClinicLandingPage />} />
      <Route path="/:slug/specialty/:specialtyId" element={<SpecialtyPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
