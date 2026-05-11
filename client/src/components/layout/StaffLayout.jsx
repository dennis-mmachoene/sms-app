import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { LogOut, User, ChevronDown, Menu } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Logo, LesediMark } from '@/components/shared/Logo';
import { NotificationBell } from '@/components/shared/NotificationBell';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { Avatar } from '@/components/ui/DataTable';
import { AppFooter } from '@/components/shared/AppFooter';
import { cn } from '@/lib/utils';

export function StaffLayout({ navItems, roleLabel, homePath }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <div className="min-h-screen bg-parchment-100 dark:bg-ink-900 flex">
      {/* Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col fixed inset-y-0 left-0 z-30',
          'bg-ink-900 text-parchment-100 border-r border-ink-800',
          'transition-[width] duration-200',
          collapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        <div className={cn('px-4 h-20 flex items-center border-b border-ink-800', collapsed ? 'justify-center' : 'justify-between')}>
          <Link to={homePath} className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
            <LesediMark size={32} className="text-gold-400" />
            {!collapsed && (
              <div>
                <p className="font-display text-lg leading-none text-parchment-50">Lesedi</p>
                <p className="eyebrow text-[10px] mt-1 text-parchment-300/60">{roleLabel}</p>
              </div>
            )}
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-ink-700 text-gold-400'
                      : 'text-parchment-200/80 hover:text-parchment-50 hover:bg-ink-800'
                  )
                }
              >
                <Icon size={18} className="shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.badge !== undefined && item.badge > 0 && (
                  <span className="ml-auto bg-gold-400 text-ink-900 text-[10px] font-bold px-2 py-0.5 rounded-full tabular">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-2 border-t border-ink-800">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-parchment-200/60 hover:text-parchment-100 hover:bg-ink-800"
          >
            <Menu size={16} className="shrink-0" />
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-ink-950/55 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[260px] bg-ink-900 text-parchment-100 flex flex-col animate-slide-down">
            <div className="px-4 h-20 flex items-center justify-between border-b border-ink-800">
              <Logo size={28} />
            </div>
            <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium',
                        isActive ? 'bg-ink-700 text-gold-400' : 'text-parchment-200/80 hover:bg-ink-800'
                      )
                    }
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className={cn('flex-1 flex flex-col min-w-0', 'lg:ml-[260px]', collapsed && 'lg:ml-[72px]')}>
        <header className="sticky top-0 z-30 bg-parchment-50/80 dark:bg-ink-800/80 backdrop-blur-md border-b border-ink-100 dark:border-ink-700">
          <div className="px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2.5 rounded-md hover:bg-parchment-200 dark:hover:bg-ink-700"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="hidden lg:block">
              <p className="eyebrow">{roleLabel} portal</p>
            </div>
            <div className="flex items-center gap-1 ml-auto">
              <ThemeToggle />
              <NotificationBell />
              <div ref={menuRef} className="relative">
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-parchment-200 dark:hover:bg-ink-700 transition-colors"
                >
                  <Avatar name={`${user?.firstName} ${user?.lastName}`} size="sm" />
                  <span className="hidden sm:block text-sm text-ink-700 dark:text-parchment-100">
                    {user?.firstName}
                  </span>
                  <ChevronDown size={14} className="text-ink-500 hidden sm:block" />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-60 card p-2 z-50 animate-slide-down">
                    <div className="px-3 py-2 border-b border-ink-100 dark:border-ink-700 mb-2">
                      <p className="text-sm font-medium text-ink-900 dark:text-parchment-50 truncate">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-ink-500 truncate">{user?.email}</p>
                    </div>
                    <button onClick={async () => { await logout(); navigate('/auth/login'); }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-500/10">
                      <LogOut size={14} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8">
          <Outlet />
        </main>
        <AppFooter />
      </div>
    </div>
  );
}
