import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const PAGE_TITLES = {
  '/': 'Placement Overview',
  '/students': 'Student Profiles',
  '/companies': 'Recruiting Companies',
  '/jobs': 'Job Opportunities',
  '/applications': 'Placement Applications',
  '/profile': 'My Profile'
};

export default function Layout({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    ...(isAdmin ? [{ to: '/students', label: 'Students', icon: Users }] : []),
    { to: '/companies', label: 'Companies', icon: Building2 },
    { to: '/jobs', label: 'Job Openings', icon: Briefcase },
    { to: '/applications', label: 'Applications', icon: ClipboardList },
    ...(!isAdmin ? [{ to: '/profile', label: 'My Profile', icon: UserCircle }] : [])
  ];

  const currentTitle = PAGE_TITLES[location.pathname] || 'CampusHire';

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <GraduationCap size={22} />
          </div>
          <div>
            <div className="brand-title">CampusHire</div>
            <span className="brand-subtitle">Placement Cell Portal</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-pill-info">
              <div className="user-pill-name">{user?.name}</div>
              <div className="user-pill-role">{user?.role === 'admin' ? 'Placement Officer' : 'Student'}</div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: '#cbd5e1' }}
              onClick={logout}
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle navigation"
            >
              <Menu size={20} />
            </button>
            <h1 className="page-heading">{currentTitle}</h1>
          </div>
          <div className="muted">Academic Year 2026–27</div>
        </header>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
