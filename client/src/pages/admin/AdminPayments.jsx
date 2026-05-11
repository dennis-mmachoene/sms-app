import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { CreditCard, TrendingUp, TrendingDown, Receipt } from 'lucide-react';
import { Card, StatCard, Skeleton, EmptyState, StatusBadge } from '@/components/ui/Card';
import api from '@/lib/api';
import { formatZAR, formatDate } from '@/lib/utils';

export default function AdminPayments() {
  const { data: report, isLoading } = useQuery({
    queryKey: ['report-payments'],
    queryFn: () => api.get('/reports/payments').then(r => r.data.data),
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['admin-payments-list'],
    queryFn: () => api.get('/payments').then(r => r.data.data?.payments || []),
  });

  if (isLoading) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Payments</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Payment monitor</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total paid" value={formatZAR(report?.summary?.paidAmount || 0)} icon={<TrendingUp size={20} />} accent="success" />
        <StatCard label="Total pending" value={formatZAR(report?.summary?.pendingAmount || 0)} icon={<CreditCard size={20} />} accent="gold" />
        <StatCard label="Total failed" value={formatZAR(report?.summary?.failedAmount || 0)} icon={<TrendingDown size={20} />} accent="danger" />
        <StatCard label="Transactions" value={report?.summary?.total ?? '—'} icon={<Receipt size={20} />} accent="ink" />
      </div>

      <Card>
        <p className="eyebrow mb-3">Monthly revenue</p>
        {!report?.monthly || report.monthly.length === 0 ? (
          <EmptyState title="No data yet" />
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.monthly.map(t => ({ ...t, total: Number(t.total) }))}>
                <CartesianGrid strokeDasharray="2 4" stroke="rgba(15,19,32,0.06)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475067' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475067' }} tickFormatter={(v) => `R${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ backgroundColor: '#0F1320', border: 'none', borderRadius: 8, color: '#FAF7F0' }}
                  formatter={(v) => [formatZAR(v), 'Revenue']} />
                <Bar dataKey="total" fill="#C8A96A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div>
        <p className="eyebrow mb-3">Recent transactions</p>
        {payments.length === 0 ? (
          <Card><EmptyState title="No transactions" /></Card>
        ) : (
          <Card padded={false}>
            <table className="w-full text-sm">
              <thead className="bg-parchment-100 dark:bg-ink-700/50 border-b border-ink-100 dark:border-ink-700">
                <tr>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Reference</th>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Parent</th>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Type</th>
                  <th className="text-right text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Amount</th>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Status</th>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.slice(0, 30).map((p) => (
                  <tr key={p.id} className="border-t border-ink-50 dark:border-ink-700/50">
                    <td className="px-4 py-3 font-mono tabular text-xs">{p.reference}</td>
                    <td className="px-4 py-3 text-ink-900 dark:text-parchment-50">{p.parent?.firstName} {p.parent?.lastName}</td>
                    <td className="px-4 py-3 capitalize text-ink-600 dark:text-ink-300">{p.paymentType?.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-right font-mono tabular text-ink-900 dark:text-parchment-50">{formatZAR(p.amount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    <td className="px-4 py-3 text-xs text-ink-500 dark:text-ink-300">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </div>
  );
}
