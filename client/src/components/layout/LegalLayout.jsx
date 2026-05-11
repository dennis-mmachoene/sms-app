import { Outlet, Link } from 'react-router-dom';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { AppFooter } from '@/components/shared/AppFooter';
import { Avatar } from '@/components/ui/DataTable';
import { useAuth } from '@/contexts/AuthContext';

const ROLE_HOME = { parent: '/parent', teacher: '/teacher', admin: '/admin' };

export function LegalLayout() {
  const { user } = useAuth();
  const dashboardHref = user ? ROLE_HOME[user.role] : null;

  return (
    <div className="min-h-screen bg-parchment-100 dark:bg-ink-900 flex flex-col">
      <header className="bg-parchment-50/80 dark:bg-ink-900/80 backdrop-blur-md border-b border-ink-100 dark:border-ink-700">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/"><Logo size={32} /></Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link
                to={dashboardHref}
                className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full hover:bg-parchment-200 dark:hover:bg-ink-800 transition-colors"
                title="Open your dashboard"
              >
                <Avatar name={`${user.firstName} ${user.lastName}`} size="sm" />
                <span className="text-sm text-ink-700 dark:text-parchment-200 hidden sm:inline">
                  {user.firstName}
                </span>
              </Link>
            ) : (
              <>
                <Link to="/auth/login" className="btn-ghost text-sm">Sign in</Link>
                <Link to="/auth/register" className="btn-gold text-sm">Apply</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-3xl mx-auto px-6 py-12 w-full">
        <Outlet />
      </main>
      <AppFooter />
    </div>
  );
}
