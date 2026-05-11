import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, FileText, MessageSquare, CreditCard, GraduationCap, Bus, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, StatCard, EmptyState, StatusBadge } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/DataTable';
import { Skeleton } from '@/components/ui/Card';
import api from '@/lib/api';
import { formatZAR, formatDate, timeAgo } from '@/lib/utils';

export default function ParentDashboard() {
  const { user } = useAuth();

  const { data: children, isLoading: lc } = useQuery({
    queryKey: ['my-children'],
    queryFn: () => api.get('/learners/me/children').then(r => r.data.data),
  });

  const { data: applications } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => api.get('/applications').then(r => r.data.data?.applications || []),
  });

  const { data: meetings } = useQuery({
    queryKey: ['my-meetings'],
    queryFn: () => api.get('/meetings').then(r => r.data.data?.meetings || []),
  });

  const { data: payments } = useQuery({
    queryKey: ['my-payments', user?.id],
    queryFn: () => api.get(`/payments/history/${user.id}`).then(r => r.data.data?.payments || []),
    enabled: !!user?.id,
  });

  const pendingApps = (applications || []).filter(a => a.status === 'PENDING').length;
  const upcomingMeetings = (meetings || []).filter(m => m.status === 'APPROVED' && new Date(m.confirmedDate || m.proposedDate) > new Date()).length;
  const unpaid = (payments || []).filter(p => p.status === 'PENDING').reduce((s, p) => s + Number(p.amount), 0);

  return (
    <div className="space-y-8">
      {/* Welcome card */}
      <div className="relative overflow-hidden rounded-2xl bg-ink-900 text-parchment-50 px-6 sm:px-8 py-8">
        <svg className="absolute -top-20 -right-20 opacity-[0.08]" width="320" height="320" viewBox="0 0 320 320" aria-hidden="true">
          <g stroke="#C8A96A" strokeWidth="0.8" fill="none">
            {Array.from({ length: 18 }).map((_, i) => {
              const a = (i * 20 * Math.PI) / 180;
              return <line key={i} x1="160" y1="160" x2={160 + Math.cos(a) * 220} y2={160 + Math.sin(a) * 220} />;
            })}
            <circle cx="160" cy="160" r="60" />
            <circle cx="160" cy="160" r="32" fill="#C8A96A" opacity="0.4" />
          </g>
        </svg>
        <div className="relative">
          <p className="eyebrow text-gold-300 mb-2">Welcome</p>
          <h1 className="font-display text-3xl sm:text-4xl text-balance leading-tight">
            Dumela, {user?.firstName}.
          </h1>
          <p className="text-parchment-200/70 mt-2 max-w-lg text-pretty">
            Here's a snapshot of your children at Mahlasedi today.
          </p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<GraduationCap size={20} />}
          label="Enrolled children"
          value={(children || []).length}
          accent="ink"
        />
        <StatCard
          icon={<FileText size={20} />}
          label="Pending applications"
          value={pendingApps}
          accent="gold"
        />
        <StatCard
          icon={<MessageSquare size={20} />}
          label="Upcoming meetings"
          value={upcomingMeetings}
          accent="success"
        />
        <StatCard
          icon={<CreditCard size={20} />}
          label="Outstanding fees"
          value={formatZAR(unpaid)}
          accent="danger"
        />
      </div>

      {/* My children */}
      <section>
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="eyebrow mb-1">Your children</p>
            <h2 className="font-display text-2xl text-ink-900 dark:text-parchment-50">Enrolled at Mahlasedi</h2>
          </div>
        </div>
        {lc ? (
          <div className="grid sm:grid-cols-2 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        ) : (children || []).length === 0 ? (
          <Card>
            <EmptyState
              icon={<GraduationCap size={24} />}
              title="No children enrolled yet"
              description="Submit a new application to enrol your child at Mahlasedi. We'll review and email you with the outcome."
              action={
                <Link to="/parent/applications/new" className="btn-gold inline-flex">
                  <Sparkles size={16} /> New application
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {children.map((c) => (
              <Card key={c.id} className="hover:shadow-card-hover transition-shadow">
                <div className="flex items-start gap-4">
                  <Avatar name={`${c.firstName} ${c.lastName}`} size="lg" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display text-xl text-ink-900 dark:text-parchment-50 truncate">
                      {c.firstName} {c.lastName}
                    </h3>
                    <p className="text-xs text-ink-500 dark:text-ink-300 mt-1 font-mono tabular">{c.learnerCode}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="badge badge-neutral">Grade {c.grade}</span>
                      {c.classroom?.name && <span className="badge badge-gold">Class {c.classroom.name}</span>}
                      {c.careerStream && <span className="badge badge-neutral">{c.careerStream}</span>}
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-ink-100 dark:border-ink-700 flex gap-2">
                  <Link to={`/parent/progress`} className="text-sm text-ink-700 dark:text-parchment-200 hover:text-gold-500 inline-flex items-center gap-1">
                    View progress <ArrowRight size={12} />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Quick links */}
      <section className="grid sm:grid-cols-3 gap-4">
        {[
          { to: '/parent/applications/new', icon: FileText,    title: 'Apply for enrolment',  desc: 'Submit a new learner application.' },
          { to: '/parent/payments',         icon: CreditCard,   title: 'Make a payment',       desc: 'Pay school fees, trips, uniforms.' },
          { to: '/parent/trips',            icon: Bus,          title: 'School trips',         desc: 'View upcoming trips & consent.' },
        ].map((l) => {
          const Icon = l.icon;
          return (
            <Link
              key={l.to}
              to={l.to}
              className="group card hover:shadow-card-hover transition-all hover:-translate-y-0.5"
            >
              <div className="h-10 w-10 rounded-lg bg-gold-50 dark:bg-gold-400/15 text-gold-500 flex items-center justify-center mb-4">
                <Icon size={18} />
              </div>
              <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50 mb-1">{l.title}</h3>
              <p className="text-sm text-ink-500 dark:text-ink-300">{l.desc}</p>
              <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-ink-700 dark:text-parchment-200 group-hover:text-gold-500 transition-colors">
                Open <ArrowRight size={14} />
              </div>
            </Link>
          );
        })}
      </section>

      {/* Recent activity */}
      <section>
        <p className="eyebrow mb-3">Recent activity</p>
        <Card padded={false}>
          {(applications || []).slice(0, 4).length === 0 ? (
            <EmptyState
              icon={<AlertCircle size={20} />}
              title="No recent activity"
              description="Once you submit applications, payments, or meeting requests, they'll appear here."
            />
          ) : (
            <ul className="divide-y divide-ink-100 dark:divide-ink-700">
              {(applications || []).slice(0, 4).map((a) => (
                <li key={a.id} className="px-6 py-4 flex items-center gap-4">
                  <div className="h-9 w-9 rounded-md bg-parchment-200 dark:bg-ink-700 flex items-center justify-center text-ink-500 shrink-0">
                    <FileText size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink-900 dark:text-parchment-50">
                      Application — {a.firstName} {a.lastName}
                    </p>
                    <p className="text-xs text-ink-500 dark:text-ink-300 mt-0.5">
                      Grade {a.gradeApplyingFor} · {timeAgo(a.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
