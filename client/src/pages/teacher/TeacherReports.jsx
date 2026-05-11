import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { TrendingUp, AlertTriangle, BookOpen } from 'lucide-react';
import { Card, StatCard, Skeleton, EmptyState } from '@/components/ui/Card';
import api from '@/lib/api';

export default function TeacherReports() {
  const { data, isLoading } = useQuery({
    queryKey: ['report-academic'],
    queryFn: () => api.get('/reports/academic').then(r => r.data.data),
  });

  const summary = useMemo(() => {
    if (!data?.subjectAverages?.length) {
      return { overall: 0, totalRecords: 0, distribution: { fail: 0, pass: 0, merit: 0, distinction: 0 } };
    }
    const subjects = data.subjectAverages;
    const overall = subjects.reduce((s, x) => s + Number(x.average), 0) / subjects.length;
    const distribution = subjects.reduce((acc, x) => {
      acc.fail        += x.distribution?.fail        || 0;
      acc.pass        += x.distribution?.pass        || 0;
      acc.merit       += x.distribution?.merit       || 0;
      acc.distinction += x.distribution?.distinction || 0;
      return acc;
    }, { fail: 0, pass: 0, merit: 0, distinction: 0 });
    return { overall, totalRecords: data.totalRecords || 0, distribution };
  }, [data]);

  if (isLoading) return <Skeleton className="h-96" />;
  if (!data) return <EmptyState title="No data available" />;

  const subjectAverages = data.subjectAverages || [];
  const atRisk = data.atRisk || [];

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Reports</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Academic overview</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total marks recorded" value={summary.totalRecords} icon={<BookOpen size={20} />} accent="ink" />
        <StatCard label="Overall school average" value={summary.overall ? `${summary.overall.toFixed(1)}%` : '—'} icon={<TrendingUp size={20} />} accent="gold" />
        <StatCard label="At-risk learners" value={atRisk.length} icon={<AlertTriangle size={20} />} accent="danger" />
        <StatCard label="Subjects assessed" value={subjectAverages.length} icon={<BookOpen size={20} />} accent="success" />
      </div>

      <Card>
        <p className="eyebrow mb-3">Subject averages</p>
        {subjectAverages.length === 0 ? (
          <EmptyState title="No data yet" />
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectAverages.map(s => ({ name: s.subject, avg: Number(s.average).toFixed(1) }))}>
                <CartesianGrid strokeDasharray="2 4" stroke="rgba(15,19,32,0.06)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475067' }} angle={-30} textAnchor="end" height={80} />
                <YAxis domain={[0,100]} tick={{ fontSize: 11, fill: '#475067' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0F1320', border: 'none', borderRadius: 8, color: '#FAF7F0', fontSize: 12 }} />
                <Bar dataKey="avg" fill="#C8A96A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Card>
        <p className="eyebrow mb-3">Mark distribution</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: '75–100%', color: 'success', value: summary.distribution.distinction },
            { label: '60–74%',  color: 'gold',    value: summary.distribution.merit },
            { label: '50–59%',  color: 'neutral', value: summary.distribution.pass },
            { label: 'Below 50%', color: 'danger',  value: summary.distribution.fail },
          ].map((band, i) => (
            <div key={i} className="card-flush p-4 text-center">
              <p className="eyebrow mb-1">{band.label}</p>
              <p className={`font-display text-2xl tabular ${
                band.color === 'success' ? 'text-success-700 dark:text-success-100' :
                band.color === 'gold'    ? 'text-gold-500' :
                band.color === 'danger'  ? 'text-danger-600 dark:text-danger-100' :
                                            'text-ink-700 dark:text-parchment-100'
              }`}>{band.value}</p>
            </div>
          ))}
        </div>
      </Card>

      {atRisk.length > 0 && (
        <Card>
          <p className="eyebrow mb-3">At-risk learners</p>
          <ul className="divide-y divide-ink-100 dark:divide-ink-700 -mx-6">
            {atRisk.slice(0, 20).map((l) => (
              <li key={l.learnerId} className="px-6 py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink-900 dark:text-parchment-50">{l.name}</p>
                  <p className="text-xs text-ink-500 dark:text-ink-300 font-mono tabular">{l.learnerCode} · Grade {l.grade}</p>
                </div>
                <p className="text-xs text-ink-500 dark:text-ink-300">{l.failedSubjects.length} subject{l.failedSubjects.length === 1 ? '' : 's'} below 50%</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
