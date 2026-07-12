import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/fleet', label: 'Fleet' },
  { to: '/drivers', label: 'Drivers' },
  { to: '/trips', label: 'Trips' },
  { to: '/maintenance', label: 'Maintenance' },
  { to: '/fuel-expenses', label: 'Fuel & Expenses' },
  { to: '/reports', label: 'Reports' },
];

const ROLE_INITIALS = {
  FleetManager: 'FM',
  Driver: 'DR',
  SafetyOfficer: 'SO',
  FinancialAnalyst: 'FA',
};

export default function Layout({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text)]">
      <aside className="w-56 border-r border-[var(--border)] flex flex-col shrink-0">
        <div className="px-5 py-5">
          <h1 className="font-hand text-2xl">TransitOps</h1>
        </div>
        <nav className="flex-1 px-2 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block px-3 py-2 rounded text-sm border ${
                  isActive
                    ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]/20'
                    : 'border-transparent text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-4">
          <button
            onClick={handleLogout}
            className="w-full text-left text-xs text-[var(--text-dim)] hover:text-[var(--text)] border border-[var(--border)] rounded px-3 py-2"
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-[var(--border)] px-6 py-3 flex items-center justify-between">
          <h2 className="font-hand text-xl">{title}</h2>
          <div className="flex items-center gap-3">
            <span className="text-sm text-[var(--text-dim)]">{user?.name}</span>
            <span className="inline-flex items-center gap-2 border border-[var(--border)] rounded-full pl-3 pr-1 py-1 text-xs">
              {user?.role}
              <span className="w-6 h-6 rounded-full bg-[var(--accent)] text-black flex items-center justify-center font-semibold">
                {ROLE_INITIALS[user?.role] || '?'}
              </span>
            </span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
