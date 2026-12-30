import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Flame,
  LogOut,
  Moon,
  MoonStar,
  Sun,
  Target,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const DESKTOP_NAV_ITEMS = [
  { to: '/', label: 'Today', icon: CheckSquare, end: true },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/habits', label: 'Habits', icon: Flame },
  { to: '/dashboard', label: 'Stats', icon: BarChart3 },
  { to: '/review', label: 'Night review', icon: MoonStar },
  { to: '/goals', label: 'Goals', icon: Target },
];

const MOBILE_NAV_ITEMS = [
  { to: '/', label: 'Today', icon: CheckSquare, end: true },
  { to: '/planner', label: 'Planner', icon: CalendarDays },
  { to: '/habits', label: 'Habits', icon: Flame },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/dashboard', label: 'Stats', icon: BarChart3 },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  return (
    <>
      <div className="bg-blobs" aria-hidden="true">
        <div className="blob blob-blue" />
        <div className="blob blob-violet" />
        <div className="blob blob-pink" />
      </div>
      <div className="app-shell">
      <header className="mobile-header">
        <div className="mobile-header-brand">
          <span className="brand-mark">
            <CheckSquare size={20} />
          </span>
          <span>Plan Tracker</span>
        </div>
        <div className="mobile-header-actions">
          <NavLink
            to="/review"
            className={({ isActive }) => `icon-btn${isActive ? ' active' : ''}`}
            aria-label="Night review"
            title="Night review"
          >
            <MoonStar size={18} />
          </NavLink>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            className="icon-btn danger"
            onClick={logout}
            aria-label="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <span className="brand-mark">
              <CheckSquare size={20} />
            </span>
            <span>Plan Tracker</span>
          </div>
          <nav className="sidebar-nav" aria-label="Main navigation">
            {DESKTOP_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          {user && (
            <div className="sidebar-user">
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-email">{user.email}</div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {MOBILE_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `bottom-nav-item${isActive ? ' active' : ''}`}
          >
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
    </>
  );
}
