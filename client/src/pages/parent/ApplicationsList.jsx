import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, FileText } from 'lucide-react';
import { Card, EmptyState, StatusBadge, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';

export default function ApplicationsList() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => api.get('/applications').then(r => r.data.data?.applications || []),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="eyebrow mb-2">Applications</p>
          <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Your enrolment applications</h1>
        </div>
        <Link to="/parent/applications/new"><Button variant="gold" leftIcon={<Plus size={16} />}>New application</Button></Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (data || []).length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText size={24} />}
            title="No applications yet"
            description="Start the enrolment process by submitting your first application. You'll need your child's South African ID number, a birth certificate, latest school report, and proof of residence."
            action={
              <Link to="/parent/applications/new"><Button variant="gold" leftIcon={<Plus size={16} />}>Begin first application</Button></Link>
            }
          />
        </Card>
      ) : (
        <ul className="space-y-3">
          {data.map((a) => (
            <li key={a.id}>
              <Link
                to={`/parent/applications/${a.id}`}
                className="card p-5 hover:shadow-card-hover transition-all hover:-translate-y-0.5 block"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50">
                      {a.firstName} {a.lastName}
                    </h3>
                    <div className="flex flex-wrap gap-2 mt-2 text-xs text-ink-500 dark:text-ink-300">
                      <span>Grade {a.gradeApplyingFor}</span>
                      <span>·</span>
                      <span>Submitted {formatDate(a.createdAt)}</span>
                      {a.previousSchool && <><span>·</span><span>From {a.previousSchool}</span></>}
                    </div>
                    {a.status === 'REJECTED' && a.rejectionReason && (
                      <p className="mt-3 text-sm text-danger-700 dark:text-danger-100 px-3 py-2 bg-danger-50 dark:bg-danger-500/10 rounded-md border border-danger-100 dark:border-danger-500/30">
                        {a.rejectionReason}
                      </p>
                    )}
                    {a.status === 'APPROVED' && a.resultingLearnerId && (
                      <p className="mt-3 text-xs text-success-700 dark:text-success-100">Enrolled — view progress in your dashboard.</p>
                    )}
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
