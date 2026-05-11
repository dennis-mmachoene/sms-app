import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, GraduationCap, Users, BookOpen, MessageSquare, Bus, CreditCard, Sparkles } from 'lucide-react';
import { Logo } from '@/components/shared/Logo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { AppFooter } from '@/components/shared/AppFooter';
import { Chatbot } from '@/components/shared/Chatbot';
import { useAuth } from '@/contexts/AuthContext';
import { SCHOOL, GOV_LINKS } from '@/lib/links';

const ROLE_HOME = { parent: '/parent', teacher: '/teacher', admin: '/admin' };

const FEATURES = [
  { icon: GraduationCap, title: 'Online enrolment', desc: 'Apply for your child in five minutes. Track the application from submission to outcome.' },
  { icon: BookOpen, title: 'Academic progress', desc: 'Term-by-term marks, subject averages, and early signals when something needs attention.' },
  { icon: CreditCard, title: 'Secure payments', desc: 'School fees, trips, uniforms, and books in one place with digital receipts.' },
  { icon: MessageSquare, title: 'Parent–teacher meetings', desc: 'Request a meeting in seconds. Teachers respond and confirm a time that works.' },
  { icon: Bus, title: 'Trips & excursions', desc: 'Consent forms, payments, and attendance for every school trip.' },
  { icon: Users, title: 'Built for everyone', desc: 'Mobile-first for parents, desktop-friendly for teachers and administrators.' },
];

export default function HomePage() {
  const { user } = useAuth();
  const dashboardHref = user ? ROLE_HOME[user.role] : null;

  return (
    <div className="min-h-screen bg-parchment-100 dark:bg-ink-900 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-parchment-50/80 dark:bg-ink-900/80 backdrop-blur-md border-b border-ink-100 dark:border-ink-700">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/"><Logo size={32} /></Link>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-ink-600 dark:text-parchment-200">
            <Link to="/legal/about" className="hover:text-ink-900 dark:hover:text-parchment-50">About</Link>
            <Link to="/legal/privacy" className="hover:text-ink-900 dark:hover:text-parchment-50">Privacy</Link>
            <Link to="/legal/terms" className="hover:text-ink-900 dark:hover:text-parchment-50">Terms</Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link to={dashboardHref} className="btn-primary text-sm">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link to="/auth/login" className="btn-ghost text-sm hidden sm:inline-flex">Sign in</Link>
                <Link to="/auth/register" className="btn-gold text-sm">Apply for enrolment</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero — theme-aware */}
      <section className="relative overflow-hidden bg-parchment-50 dark:bg-ink-900 text-ink-900 dark:text-parchment-50">
        {/* Decorative gold rays — sit behind content, ultra-soft in light, slightly stronger in dark */}
        <svg
          className="absolute -top-40 -right-40 opacity-[0.10] dark:opacity-[0.08] text-gold-400 dark:text-gold-300"
          width="700" height="700" viewBox="0 0 700 700"
          aria-hidden="true"
        >
          <g stroke="currentColor" strokeWidth="0.8" fill="none">
            {Array.from({ length: 28 }).map((_, i) => {
              const a = (i * 12.86 * Math.PI) / 180;
              return <line key={i} x1="350" y1="350" x2={350 + Math.cos(a) * 480} y2={350 + Math.sin(a) * 480} />;
            })}
            <circle cx="350" cy="350" r="160" />
            <circle cx="350" cy="350" r="100" fill="currentColor" opacity="0.35" />
          </g>
        </svg>
        {/* Subtle paper grain — much fainter in light to avoid muddying the parchment */}
        <div className="absolute inset-0 grain opacity-30 dark:opacity-100 pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-6 py-24 sm:py-32 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <p className="eyebrow text-gold-600 dark:text-gold-300 mb-5">Mahlasedi Senior Secondary School</p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[1.02] text-balance mb-6 text-ink-900 dark:text-parchment-50">
              Light the way to <span className="italic text-gold-600 dark:text-gold-300">excellence</span>.
            </h1>
            <p className="text-lg text-ink-600 dark:text-parchment-200/75 max-w-xl text-pretty leading-relaxed mb-8">
              Lesedi brings learners, parents, teachers, and administrators together in one calm, considered space. Applications, attendance, progress, payments, and parent meetings.
            </p>
            <div className="flex flex-wrap gap-3">
              {user ? (
                <Link to={dashboardHref} className="btn-gold inline-flex">
                  Open your dashboard <ArrowRight size={16} />
                </Link>
              ) : (
                <>
                  <Link to="/auth/register" className="btn-gold inline-flex">
                    Apply for enrolment <ArrowRight size={16} />
                  </Link>
                  <Link
                    to="/auth/login"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md border text-sm font-medium min-h-[44px] transition-colors
                               border-ink-200 text-ink-700 hover:bg-ink-900/5 hover:border-ink-300
                               dark:border-parchment-50/25 dark:text-parchment-50 dark:hover:bg-parchment-50/10 dark:hover:border-parchment-50/50"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
            <p className="mt-8 text-xs italic text-ink-500 dark:text-parchment-200/50">{SCHOOL.tagline}</p>
          </div>

          {/* Stat cards — neutral surfaces in both modes */}
          <div className="lg:col-span-5 lg:pl-12">
            <div className="space-y-3">
              {[
                { label: 'Years of dedicated service', value: '40+' },
                { label: 'Learners across G8 to G12', value: '500+' },
                { label: 'Umalusi-accredited NSC', value: '✓' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between px-5 py-4 rounded-xl
                             bg-white border border-ink-100 shadow-card
                             dark:bg-parchment-50/[0.03] dark:border-parchment-200/15 dark:shadow-none"
                >
                  <span className="text-sm text-ink-600 dark:text-parchment-200/70">{s.label}</span>
                  <span className="font-display text-2xl tabular text-gold-600 dark:text-gold-300">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 sm:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="eyebrow mb-3">What's inside</p>
            <h2 className="font-display text-3xl sm:text-4xl text-ink-900 dark:text-parchment-50 leading-tight text-balance">
              One platform, every part of school life.
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card p-6 hover:shadow-card-hover transition-all">
                <div className="h-12 w-12 rounded-xl bg-gold-100 dark:bg-gold-400/20 text-gold-700 dark:text-gold-300 flex items-center justify-center mb-5">
                  <Icon size={22} strokeWidth={2} />
                </div>
                <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50 mb-2 leading-tight">{title}</h3>
                <p className="text-sm text-ink-500 dark:text-ink-300 text-pretty leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-parchment-200/40 dark:bg-ink-800/40">
        <div className="max-w-3xl mx-auto px-6 py-20 text-center">
          <Sparkles size={20} className="mx-auto text-gold-500 mb-4" />
          <h2 className="font-display text-3xl sm:text-4xl text-ink-900 dark:text-parchment-50 leading-tight text-balance mb-4">
            Ready to enrol your child?
          </h2>
          <p className="text-ink-500 dark:text-ink-300 text-pretty mb-8 max-w-xl mx-auto">
            Create a free parent account and submit an application in about five minutes. We'll email you the moment it's reviewed.
          </p>
          {user ? (
            <Link to={dashboardHref} className="btn-gold inline-flex">Open your dashboard <ArrowRight size={16} /></Link>
          ) : (
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/auth/register" className="btn-gold inline-flex">Create parent account <ArrowRight size={16} /></Link>
              <Link to="/auth/login" className="btn-ghost inline-flex">Already registered? Sign in</Link>
            </div>
          )}

          <div className="mt-10 pt-8 border-t border-ink-100 dark:border-ink-700 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-ink-500 dark:text-ink-400">
            <a href={GOV_LINKS.dbe.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-ink-900 dark:hover:text-parchment-50">{GOV_LINKS.dbe.label} <ExternalLink size={10} /></a>
            <a href={GOV_LINKS.umalusi.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-ink-900 dark:hover:text-parchment-50">{GOV_LINKS.umalusi.label} <ExternalLink size={10} /></a>
            <a href={GOV_LINKS.sace.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-ink-900 dark:hover:text-parchment-50">{GOV_LINKS.sace.label} <ExternalLink size={10} /></a>
            <a href={GOV_LINKS.popia.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-ink-900 dark:hover:text-parchment-50">POPIA <ExternalLink size={10} /></a>
          </div>
        </div>
      </section>

      <AppFooter />
      <Chatbot />
    </div>
  );
}