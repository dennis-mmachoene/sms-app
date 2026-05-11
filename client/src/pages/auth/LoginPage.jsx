import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Logo, LesediMark } from '@/components/shared/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { SCHOOL, GOV_LINKS } from '@/lib/links';

const ROLE_HOME = { parent: '/parent', teacher: '/teacher', admin: '/admin' };

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const u = await login(email, password);
      toast.success(`Welcome back, ${u.firstName}`);
      const dest = location.state?.from?.pathname || ROLE_HOME[u.role] || '/parent';
      navigate(dest, { replace: true });
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unable to sign in. Please check your details and try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-parchment-100 dark:bg-ink-900">
      {/* Left — branding */}
      <aside className="relative hidden lg:flex flex-col justify-between bg-ink-900 text-parchment-50 px-12 py-10 overflow-hidden">
        {/* Decorative golden rays */}
        <svg className="absolute -top-32 -right-32 opacity-[0.08]" width="600" height="600" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <g stroke="#C8A96A" strokeWidth="1" fill="none">
            {Array.from({ length: 24 }).map((_, i) => {
              const a = (i * 15 * Math.PI) / 180;
              return <line key={i} x1="300" y1="300" x2={300 + Math.cos(a) * 400} y2={300 + Math.sin(a) * 400} />;
            })}
            <circle cx="300" cy="300" r="120" />
            <circle cx="300" cy="300" r="80"  />
            <circle cx="300" cy="300" r="40"  fill="#C8A96A" opacity="0.4" />
          </g>
        </svg>
        <div className="absolute inset-0 grain pointer-events-none" />

        <div className="relative">
          <Logo size={36} showSubtitle={false} className="text-parchment-50" />
        </div>

        <div className="relative max-w-md">
          <p className="eyebrow text-gold-300 mb-4">Mahlasedi Senior Secondary</p>
          <h1 className="font-display text-5xl text-balance leading-[1.05] mb-5 text-parchment-50">
            Light the way to <span className="italic text-gold-300">excellence</span>.
          </h1>
          <p className="text-parchment-200/70 text-base leading-relaxed text-pretty">
            Lesedi brings learners, parents, teachers, and administrators together in one calm, considered space — for applications, attendance, progress, payments, and parent meetings.
          </p>
          <div className="accent-rule my-8 max-w-[120px]" />
          <p className="text-sm text-parchment-200/60 italic">{SCHOOL.tagline}</p>
        </div>

        <div className="relative flex items-center justify-between text-xs text-parchment-200/50">
          <p>© {new Date().getFullYear()} Mahlasedi SSS</p>
          <div className="flex gap-4">
            <a
              href={GOV_LINKS.dbe.url}
              target="_blank" rel="noopener noreferrer"
              className="hover:text-parchment-100 transition-colors"
            >
              DBE
            </a>
            <a
              href={GOV_LINKS.umalusi.url}
              target="_blank" rel="noopener noreferrer"
              className="hover:text-parchment-100 transition-colors"
            >
              Umalusi
            </a>
          </div>
        </div>
      </aside>

      {/* Right — form */}
      <main className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          {/* Mobile branding */}
          <div className="lg:hidden flex items-center justify-between mb-12">
            <Logo size={32} />
            <ThemeToggle />
          </div>

          <div className="hidden lg:flex justify-end mb-6">
            <ThemeToggle />
          </div>

          <p className="eyebrow mb-3">Sign in</p>
          <h2 className="font-display text-3xl sm:text-4xl text-ink-900 dark:text-parchment-50 leading-tight mb-2">
            Welcome back.
          </h2>
          <p className="text-ink-500 dark:text-ink-300 mb-8 text-pretty">
            Sign in to continue. Parents, teachers, and admins all use this page.
          </p>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-danger-50 dark:bg-danger-500/10 border border-danger-100 dark:border-danger-500/30 text-sm text-danger-700 dark:text-danger-100">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-5">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              required
              leftIcon={<Mail size={16} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.co.za"
            />

            <Input
              label="Password"
              type={showPwd ? 'text' : 'password'}
              autoComplete="current-password"
              required
              leftIcon={<Lock size={16} />}
              rightAddon={
                <button type="button" onClick={() => setShowPwd((p) => !p)} className="hover:text-ink-700 dark:hover:text-parchment-100">
                  {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
            />

            <Button type="submit" variant="primary" size="lg" loading={submitting} rightIcon={<ArrowRight size={16} />} className="w-full">
              Sign in
            </Button>
          </form>

          <p className="mt-8 text-sm text-ink-500 dark:text-ink-300">
            New here? <Link to="/auth/register" className="text-gold-500 hover:text-gold-600 font-medium">Create a parent account</Link>
          </p>

          {/* <div className="mt-12 pt-6 border-t border-ink-100 dark:border-ink-700">
            <p className="text-xs text-ink-400">
              Demo accounts: <code className="font-mono text-[11px] bg-parchment-200 dark:bg-ink-800 px-1.5 py-0.5 rounded">parent@demo.za</code>,
              {' '}<code className="font-mono text-[11px] bg-parchment-200 dark:bg-ink-800 px-1.5 py-0.5 rounded">admin@mahlasedi.school.za</code>,
              {' '}<code className="font-mono text-[11px] bg-parchment-200 dark:bg-ink-800 px-1.5 py-0.5 rounded">tmahlangu@mahlasedi.school.za</code>
              {' '}— password: <code className="font-mono text-[11px] bg-parchment-200 dark:bg-ink-800 px-1.5 py-0.5 rounded">Password@123</code>
            </p>
          </div> */}
        </div>
      </main>
    </div>
  );
}
