import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV = {
  ADMIN: [
    { to: '/admin', icon: 'dashboard', label: 'Dashboard', end: true },
    { to: '/admin/users', icon: 'manage_accounts', label: 'Users' },
    { to: '/admin/mentors', icon: 'groups', label: 'Mentors' },
    { to: '/admin/recommendations', icon: 'auto_awesome', label: 'Scheduler' },
    { to: '/admin/meetings', icon: 'calendar_today', label: 'Sessions' },
    { to: '/admin/analytics', icon: 'analytics', label: 'Analytics' },
  ],
  MENTOR: [
    { to: '/mentor', icon: 'dashboard', label: 'Dashboard', end: true },
    { to: '/mentor/availability', icon: 'calendar_today', label: 'Availability' },
    { to: '/mentor/sessions', icon: 'event', label: 'My Sessions' },
  ],
  USER: [
    { to: '/user', icon: 'dashboard', label: 'Dashboard', end: true },
    { to: '/user/availability', icon: 'calendar_today', label: 'Availability' },
    { to: '/user/sessions', icon: 'event', label: 'My Sessions' },
  ],
};

export default function Sidebar({ onThemeToggle, isDark }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = NAV[user?.role] ?? [];
  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        width: '220px',
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        left: 0,
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--border)',
        padding: '40px 16px',
        overflowY: 'auto',
      }}
    >
      {/* Logo */}
      <div style={{ marginBottom: '32px', padding: '0 8px' }}>
        <h1 style={{
          fontWeight: 800,
          fontSize: '18px',
          letterSpacing: '-0.04em',
          textTransform: 'uppercase',
          color: 'var(--text)',
          lineHeight: 1,
        }}>
          Call-Schedule
        </h1>
        <div style={{
          display: 'inline-flex',
          marginTop: '8px',
          padding: '2px 8px',
          border: '1px solid var(--primary)',
          fontFamily: 'var(--font-mono)',
          fontSize: '10px',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--primary)',
          lineHeight: 1.4,
        }}>
          [ROLE: {user?.role}]
        </div>
      </div>

      {/* Nav links */}
      <nav style={{ flex: 1 }}>
        {links.map(({ to, icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => isActive ? 'nav-item nav-active' : 'nav-item'}
          >
            <span className="material-symbols-outlined">{icon}</span>
            <span style={{ fontSize: '14px' }}>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom section */}
      <div style={{
        marginTop: 'auto',
        paddingTop: '16px',
        borderTop: '1px solid var(--border)',
      }}>
        {/* Theme toggle */}
        <button className="sidebar-btn" onClick={onThemeToggle}>
          <span className="material-symbols-outlined">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
          <span style={{ fontSize: '14px' }}>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        {/* User info */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 12px',
          margin: '4px 0',
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--primary)',
            color: 'var(--on-primary)',
            fontSize: '13px',
            fontWeight: 700,
          }}>
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div style={{ overflow: 'hidden', minWidth: 0 }}>
            <p style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--text)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>{user?.name}</p>
            <p style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              textTransform: 'uppercase',
              color: 'var(--text-faint)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>{user?.email}</p>
          </div>
        </div>

        {/* Logout */}
        <button className="sidebar-btn" onClick={handleLogout}>
          <span className="material-symbols-outlined">logout</span>
          <span style={{ fontSize: '14px' }}>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
