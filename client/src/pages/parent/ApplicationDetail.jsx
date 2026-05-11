import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileText, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { Card, StatusBadge, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import api from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/utils';

export default function ApplicationDetail() {
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['application', id],
    queryFn: () => api.get(`/applications/${id}`).then(r => r.data.data),
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (!data) return null;

  const a = data;
  const timeline = [
    { label: 'Submitted',  done: true,                                               at: a.createdAt,  icon: <FileText size={14} /> },
    { label: 'Under review', done: a.status !== 'PENDING',                           at: a.status !== 'PENDING' ? a.reviewedAt : null, icon: <Clock size={14} /> },
    { label: a.status === 'APPROVED' ? 'Approved' : a.status === 'REJECTED' ? 'Rejected' : 'Decision',
      done: a.status !== 'PENDING',
      at: a.reviewedAt,
      icon: a.status === 'APPROVED' ? <CheckCircle2 size={14} /> : a.status === 'REJECTED' ? <XCircle size={14} /> : null },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <Link to="/parent/applications" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900 dark:hover:text-parchment-50">
        <ArrowLeft size={14} /> Back to applications
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Application</p>
          <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">
            {a.firstName} {a.lastName}
          </h1>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1 tabular">
            Grade {a.gradeApplyingFor} · ID {a.learnerSaId}
          </p>
        </div>
        <StatusBadge status={a.status} />
      </div>

      {/* Timeline */}
      <Card>
        <p className="eyebrow mb-5">Status</p>
        <ol className="space-y-5">
          {timeline.map((t, i) => (
            <li key={i} className="flex gap-4">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                t.done
                  ? a.status === 'REJECTED' && i === 2
                    ? 'bg-danger-50 text-danger-700 dark:bg-danger-500/15 dark:text-danger-100'
                    : 'bg-success-50 text-success-700 dark:bg-success-700/20 dark:text-success-100'
                  : 'bg-parchment-200 text-ink-400 dark:bg-ink-700'
              }`}>{t.icon}</div>
              <div className="flex-1 pt-1">
                <p className="font-medium text-ink-900 dark:text-parchment-50">{t.label}</p>
                {t.at && <p className="text-xs text-ink-500 dark:text-ink-300 mt-0.5">{formatDateTime(t.at)}</p>}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      {/* Outcome */}
      {a.status === 'REJECTED' && (
        <Card className="border-danger-200 dark:border-danger-500/30 bg-danger-50/50 dark:bg-danger-500/5">
          <p className="eyebrow text-danger-600 dark:text-danger-100 mb-2">Reason for rejection</p>
          <p className="text-sm text-ink-800 dark:text-parchment-100 text-pretty">{a.rejectionReason}</p>
          <div className="mt-5">
            <Link to="/parent/applications/new"><Button variant="primary">Submit a new application</Button></Link>
          </div>
        </Card>
      )}

      {a.status === 'APPROVED' && a.resultingLearnerId && (
        <Card className="border-gold-200 bg-gold-50/40 dark:bg-gold-400/5 dark:border-gold-400/30">
          <p className="eyebrow text-gold-600 dark:text-gold-300 mb-2">Welcome to Mahlasedi!</p>
          <p className="text-sm text-ink-800 dark:text-parchment-100 text-pretty">
            {a.firstName} has been enrolled. You'll find their learner code, classroom, and academic progress in your dashboard.
          </p>
        </Card>
      )}

      {/* Details */}
      <Card>
        <p className="eyebrow mb-4">Application details</p>
        <dl className="grid sm:grid-cols-2 gap-y-3 gap-x-6 text-sm">
          <Field label="Date of birth" value={formatDate(a.dateOfBirth)} />
          <Field label="Gender" value={a.gender} />
          <Field label="Grade" value={`Grade ${a.gradeApplyingFor}`} />
          <Field label="Previous school" value={a.previousSchool || '—'} />
          {a.mathsOption && <Field label="Maths option" value={a.mathsOption} />}
          {Array.isArray(a.electives) && a.electives.length > 0 && (
            <Field label="Electives" value={a.electives.join(', ')} className="sm:col-span-2" />
          )}
          {a.careerStream && <Field label="Career stream" value={a.careerStream} />}
        </dl>
      </Card>
    </div>
  );
}

function Field({ label, value, className = '' }) {
  return (
    <div className={className}>
      <dt className="text-xs uppercase tracking-eyebrow text-ink-400 mb-1">{label}</dt>
      <dd className="text-ink-900 dark:text-parchment-50 font-medium">{value}</dd>
    </div>
  );
}
