import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminMentors from './pages/admin/AdminMentors';
import AdminRecommendations from './pages/admin/AdminRecommendations';
import AdminMeetings from './pages/admin/AdminMeetings';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import UserDashboard from './pages/user/UserDashboard';
import MentorDashboard from './pages/mentor/MentorDashboard';
import AvailabilityPage from './pages/shared/AvailabilityPage';
import SessionsPage from './pages/shared/SessionsPage';

/* ─── Protected layout ─────────────────────────────────── */
function AppLayout({ isDark, onThemeToggle }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar isDark={isDark} onThemeToggle={onThemeToggle} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Outlet />
      </div>
    </div>
  );
}

/* ─── Role guard ─────────────────────────────────────────── */
function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role.toLowerCase()}`} replace />;
  return children;
}

/* ─── Root ───────────────────────────────────────────────── */
function AppRoutes() {
  const { user, loading } = useAuth();
  const [isDark, setIsDark] = useState(() => {
    const stored = localStorage.getItem('theme');
    if (stored) return stored === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggle = () => setIsDark(v => !v);

  if (loading) return (
    <div className="flex h-screen items-center justify-center" style={{ background: 'var(--bg)' }}>
      <span className="mono text-[11px] uppercase tracking-widest animate-pulse" style={{ color: 'var(--text-faint)' }}>
        Initializing system...
      </span>
    </div>
  );

  return (
    <Routes>
      <Route path="/login" element={
        user ? <Navigate to={`/${user.role.toLowerCase()}`} replace /> : <LoginPage />
      } />

      {/* Admin */}
      <Route element={<AppLayout isDark={isDark} onThemeToggle={toggle} />}>
        <Route path="/admin" element={<RequireRole role="ADMIN"><AdminDashboard /></RequireRole>} />
        <Route path="/admin/users" element={<RequireRole role="ADMIN"><AdminUsers /></RequireRole>} />
        <Route path="/admin/mentors" element={<RequireRole role="ADMIN"><AdminMentors /></RequireRole>} />
        <Route path="/admin/recommendations" element={<RequireRole role="ADMIN"><AdminRecommendations /></RequireRole>} />
        <Route path="/admin/meetings" element={<RequireRole role="ADMIN"><AdminMeetings /></RequireRole>} />
        <Route path="/admin/analytics" element={<RequireRole role="ADMIN"><AdminAnalytics /></RequireRole>} />

        {/* Mentor */}
        <Route path="/mentor" element={<RequireRole role="MENTOR"><MentorDashboard /></RequireRole>} />
        <Route path="/mentor/availability" element={<RequireRole role="MENTOR"><AvailabilityPage role="MENTOR" /></RequireRole>} />
        <Route path="/mentor/sessions" element={<RequireRole role="MENTOR"><SessionsPage role="MENTOR" /></RequireRole>} />

        {/* User */}
        <Route path="/user" element={<RequireRole role="USER"><UserDashboard /></RequireRole>} />
        <Route path="/user/availability" element={<RequireRole role="USER"><AvailabilityPage role="USER" /></RequireRole>} />
        <Route path="/user/sessions" element={<RequireRole role="USER"><SessionsPage role="USER" /></RequireRole>} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to={user ? `/${user.role.toLowerCase()}` : '/login'} replace />} />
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
