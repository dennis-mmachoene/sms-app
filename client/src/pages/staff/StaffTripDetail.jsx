import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MapPin, Calendar, CheckCircle2, XCircle, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Card, StatusBadge, Skeleton, EmptyState, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/DataTable';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { formatDate, formatZAR } from '@/lib/utils';

export default function StaffTripDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const backTo = user?.role === 'admin' ? '/admin/trips' : '/teacher/trips';

  const { data, isLoading } = useQuery({
    queryKey: ['trip', id],
    queryFn: () => api.get(`/trips/${id}`).then(r => r.data.data),
  });

  const [marks, setMarks] = useState({}); // learnerId -> 'PRESENT' | 'ABSENT'

  const saveAttendance = useMutation({
    mutationFn: () => {
      const records = Object.entries(marks)
        .filter(([, v]) => v)
        .map(([learnerId, attended]) => ({ learnerId: Number(learnerId), attended }));
      return api.post(`/trips/${id}/attendance`, { records });
    },
    onSuccess: () => {
      toast.success('Attendance saved.');
      setMarks({});
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not save attendance.'),
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (!data) return <EmptyState title="Trip not found" />;

  const trip = data.trip || data;
  const learners = data.learners || [];

  const stats = {
    assigned: learners.length,
    consented: learners.filter(l => l.tripStatus?.consentSubmitted).length,
    paid:      learners.filter(l => l.tripStatus?.paymentMade).length,
    present:   learners.filter(l => l.tripStatus?.attended === 'PRESENT').length,
  };

  return (
    <div className="space-y-6">
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900 dark:hover:text-parchment-50">
        <ArrowLeft size={14} /> Back to trips
      </Link>

      <Card>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="eyebrow mb-1">Trip</p>
            <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">{trip.name}</h1>
          </div>
          <StatusBadge status={trip.status} />
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-ink-500 dark:text-ink-300 mb-4">
          <span className="inline-flex items-center gap-1.5"><MapPin size={14} />{trip.venue || trip.destination}</span>
          <span className="inline-flex items-center gap-1.5"><Calendar size={14} />{formatDate(trip.tripDate)}</span>
          <span className="font-mono tabular">{formatZAR(trip.cost)}</span>
          <span>Grades {(trip.targetGrades || []).join(', ')}</span>
        </div>
        {trip.description && <p className="text-sm text-ink-700 dark:text-parchment-200 text-pretty leading-relaxed">{trip.description}</p>}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-ink-100 dark:border-ink-700">
          {[
            { label: 'Assigned',  value: stats.assigned },
            { label: 'Consented', value: `${stats.consented}/${stats.assigned}` },
            { label: 'Paid',      value: `${stats.paid}/${stats.assigned}` },
            { label: 'Present',   value: `${stats.present}/${stats.assigned}` },
          ].map((s) => (
            <div key={s.label} className="card-flush p-3 text-center">
              <p className="eyebrow mb-1">{s.label}</p>
              <p className="font-display text-xl tabular text-ink-900 dark:text-parchment-50">{s.value}</p>
            </div>
          ))}
        </div>
      </Card>

      <div>
        <p className="eyebrow mb-3">Learners on this trip</p>
        {learners.length === 0 ? (
          <Card><EmptyState title="No learners assigned yet" /></Card>
        ) : (
          <Card padded={false}>
            <table className="w-full text-sm">
              <thead className="bg-parchment-100 dark:bg-ink-700/50 border-b border-ink-100 dark:border-ink-700">
                <tr>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Learner</th>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Consent</th>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Payment</th>
                  <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {learners.map((l) => {
                  const ts = l.tripStatus || {};
                  const current = marks[l.id] ?? ts.attended;
                  return (
                    <tr key={l.id} className="border-t border-ink-50 dark:border-ink-700/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={`${l.firstName} ${l.lastName}`} size="sm" />
                          <div>
                            <p className="text-ink-900 dark:text-parchment-50">{l.firstName} {l.lastName}</p>
                            <p className="text-xs text-ink-400 font-mono tabular">{l.learnerCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {ts.consentSubmitted
                          ? <Badge variant="success" icon={<CheckCircle2 size={12} />}>Submitted</Badge>
                          : <Badge variant="warning">Pending</Badge>}
                      </td>
                      <td className="px-4 py-3">
                        {ts.paymentMade
                          ? <Badge variant="success" icon={<CheckCircle2 size={12} />}>Paid</Badge>
                          : <Badge variant="warning">Outstanding</Badge>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex rounded-md overflow-hidden border border-ink-100 dark:border-ink-700">
                          <button
                            type="button"
                            onClick={() => setMarks(m => ({ ...m, [l.id]: 'PRESENT' }))}
                            className={`px-3 py-1.5 text-xs ${current === 'PRESENT' ? 'bg-success-500 text-white' : 'bg-white dark:bg-ink-900 text-ink-600 dark:text-parchment-200 hover:bg-parchment-100 dark:hover:bg-ink-700'}`}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => setMarks(m => ({ ...m, [l.id]: 'ABSENT' }))}
                            className={`px-3 py-1.5 text-xs border-l border-ink-100 dark:border-ink-700 ${current === 'ABSENT' ? 'bg-danger-500 text-white' : 'bg-white dark:bg-ink-900 text-ink-600 dark:text-parchment-200 hover:bg-parchment-100 dark:hover:bg-ink-700'}`}
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {Object.keys(marks).length > 0 && (
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-ink-100 dark:border-ink-700 bg-parchment-50 dark:bg-ink-800/50">
                <p className="text-xs text-ink-500 dark:text-ink-300">
                  <span className="tabular text-ink-700 dark:text-parchment-100">{Object.keys(marks).length}</span> change{Object.keys(marks).length === 1 ? '' : 's'} pending
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setMarks({})}>Reset</Button>
                  <Button variant="gold" size="sm" leftIcon={<Save size={14} />} loading={saveAttendance.isPending} onClick={() => saveAttendance.mutate()}>Save attendance</Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
