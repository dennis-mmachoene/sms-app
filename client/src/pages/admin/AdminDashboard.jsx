import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users, ClipboardCheck, GraduationCap, CreditCard, ArrowRight, FileText } from 'lucide-react';
import { Card, StatCard, EmptyState, Skeleton, StatusBadge } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/DataTable';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { formatZAR, timeAgo } from '@/lib/utils';

export default function AdminDashboard() {
  const { user } = useAuth();

  const { data: stats } = useQuery({
    queryKey: ['admin-enrolment'],
    queryFn: () => api.get('/reports/enrolment').then(r => r.data.data),
  });

  const { data: payStats } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => api.get('/reports/payments').then(r => r.data.data),
  });

  const { data: applications = [] } = useQuery({
    queryKey: ['admin-applications-recent'],
    queryFn: () => api.get('/applications?limit=10').then(r => r.data.data?.applications || []),
  });

  const pendingApps = applications.filter(a => a.status === 'PENDING').length;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-ink-900 text-parchment-50 px-6 sm:px-8 py-8 relative overflow-hidden">
        <div className="absolute -top-10 -right-20 opacity-10" aria-hidden="true">
          <svg width="280" height="280" viewBox="0 0 280 280">
            <g stroke="#C8A96A" strokeWidth="0.6" fill="none">
              {Array.from({ length: 16 }).map((_, i) => {
                const a = (i * 22.5 * Math.PI) / 180;
                return <line key={i} x1="140" y1="140" x2={140 + Math.cos(a) * 200} y2={140 + Math.sin(a) * 200} />;
              })}
              <circle cx="140" cy="140" r="60" fill="#C8A96A" opacity="0.4" />
            </g>
          </svg>
        </div>
        <div className="relative">
          <p className="eyebrow text-gold-300 mb-2">Administrator</p>
          <h1 className="font-display text-3xl sm:text-4xl text-balance leading-tight">Mahlasedi at a glance</h1>
          <p className="text-parchment-200/70 mt-2 text-pretty">Welcome, {user?.firstName}. Here's what's happening across the school.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total learners" value={stats?.summary?.totalActive ?? '—'} icon={<GraduationCap size={20} />} accent="ink" />
        <StatCard label="Pending applications" value={pendingApps} icon={<ClipboardCheck size={20} />} accent="gold" />
        <StatCard label="Active staff" value={stats?.summary?.totalTeachers ?? '—'} icon={<Users size={20} />} accent="success" />
        <StatCard label="Revenue (paid)" value={formatZAR(payStats?.summary?.paidAmount || 0)} icon={<CreditCard size={20} />} accent="gold" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <p className="eyebrow mb-3">Recent applications</p>
          {applications.length === 0 ? (
            <Card><EmptyState icon={<FileText size={20} />} title="No applications" /></Card>
          ) : (
            <Card padded={false}>
              <ul className="divide-y divide-ink-100 dark:divide-ink-700">
                {applications.slice(0, 6).map((a) => (
                  <li key={a.id} className="px-6 py-3.5 flex items-center gap-4">
                    <Avatar name={`${a.firstName} ${a.lastName}`} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-ink-900 dark:text-parchment-50">{a.firstName} {a.lastName}</p>
                      <p className="text-xs text-ink-500 dark:text-ink-300">Grade {a.gradeApplyingFor} · {timeAgo(a.createdAt)}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
              <div className="px-6 py-3 border-t border-ink-100 dark:border-ink-700 text-right">
                <Link to="/admin/applications" className="text-xs text-gold-500 hover:text-gold-600 inline-flex items-center gap-1">
                  All applications <ArrowRight size={12} />
                </Link>
              </div>
            </Card>
          )}
        </div>

        <div>
          <p className="eyebrow mb-3">Enrolment by grade</p>
          {!stats?.byGrade ? <Skeleton className="h-64" /> : (
            <Card padded={false}>
              <ul className="divide-y divide-ink-100 dark:divide-ink-700">
                {(stats.byGrade || []).map((g) => (
                  <li key={g.grade} className="px-6 py-3 flex items-center justify-between">
                    <span className="text-sm text-ink-700 dark:text-parchment-200">Grade {g.grade}</span>
                    <span className="font-mono tabular text-ink-900 dark:text-parchment-50">{g.count}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
