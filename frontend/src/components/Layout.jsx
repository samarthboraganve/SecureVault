import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, FileText, Link2, LogOut, Trash2, ShieldCheck } from 'lucide-react';
import VaultMark from './VaultMark';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/documents', label: 'Documents', icon: FileText },
  { to: '/share-links', label: 'Share links', icon: Link2 },
  { to: '/trash', label: 'Trash', icon: Trash2 },
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <div className="flex h-screen overflow-hidden bg-ink-900">
      <aside className="flex w-60 flex-shrink-0 flex-col border-r border-ink-700 bg-ink-950">
        <div className="flex items-center gap-2.5 border-b border-ink-700 px-5 py-5">
          <VaultMark size={28} />
          <div>
            <div className="font-display text-sm font-semibold tracking-wide text-white">SecureVault</div>
            <div className="text-[11px] text-mist">Encrypted document vault</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brass-400/10 text-brass-300 border border-brass-400/30'
                    : 'text-ink-200 border border-transparent hover:bg-ink-800 hover:text-white'
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brass-400/10 text-brass-300 border border-brass-400/30'
                    : 'text-ink-200 border border-transparent hover:bg-ink-800 hover:text-white'
                }`
              }
            >
              <ShieldCheck size={16} />
              Admin
            </NavLink>
          )}
        </nav>

        <div className="border-t border-ink-700 p-4">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brass-400/20 text-xs font-semibold text-brass-300">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-white">{user?.name}</div>
              <div className="truncate text-xs text-mist">{user?.email}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-ink-600 px-3 py-2 text-xs font-medium text-ink-200 transition hover:border-alert/40 hover:text-alert"
          >
            <LogOut size={13} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-8 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
