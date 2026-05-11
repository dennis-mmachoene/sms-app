import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X, FileText, Eye, Download, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, EmptyState, StatusBadge, Skeleton, Badge } from '@/components/ui/Card';
import { Tabs, Avatar } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Input';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';

export default function AdminApplications() {
  const [tab, setTab] = useState('PENDING');
  const [reviewing, setReviewing] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [capacityError, setCapacityError] = useState(null);
  const queryClient = useQueryClient();

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['admin-applications'],
    queryFn: () => api.get('/applications').then(r => r.data.data?.applications || []),
  });

  const approve = useMutation({
    mutationFn: (id) => api.patch(`/applications/${id}/approve`),
    onSuccess: (r) => {
      const code = r.data?.data?.learner?.learnerCode;
      const className = r.data?.data?.classroom?.name;
      toast.success(`Application approved${code ? `. Code ${code}` : ''}${className ? ` · placed in ${className}` : ''}.`);
      queryClient.invalidateQueries({ queryKey: ['admin-applications'] });
      setReviewing(null);
      setCapacityError(null);
    },
    onError: (err) => {
      const data = err?.response?.data;
      if (data?.code === 'NO_CAPACITY') {
        // Surface a richer message — the admin needs to add a classroom.
        setCapacityError({
          message: data.message,
          extra: data.extra || data.data || {},
        });
      } else {
        toast.error(data?.message || 'Could not approve.');
      }
    },
  });

  const reject = useMutation({
    // PATCH + canonical `reason` field — matches the backend.
    mutationFn: ({ id, reason }) => api.patch(`/applications/${id}/reject`, { reason }),
    onSuccess: () => {
      toast.success('Application rejected.');
      queryClient.invalidateQueries({ queryKey: ['admin-applications'] });
      setRejecting(null); setReviewing(null); setReason('');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not reject.'),
  });

  const filtered = applications.filter(a => tab === 'ALL' || a.status === tab);
  const counts = {
    PENDING: applications.filter(a => a.status === 'PENDING').length,
    APPROVED: applications.filter(a => a.status === 'APPROVED').length,
    REJECTED: applications.filter(a => a.status === 'REJECTED').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Applications</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Application queue</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Review, approve, or reject parent applications.</p>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'PENDING', label: 'Pending', count: counts.PENDING },
        { value: 'APPROVED', label: 'Approved', count: counts.APPROVED },
        { value: 'REJECTED', label: 'Rejected', count: counts.REJECTED },
      ]} />

      {isLoading ? <Skeleton className="h-64" /> : filtered.length === 0 ? (
        <Card><EmptyState icon={<FileText size={20} />} title="Nothing here" description="No applications match this filter." /></Card>
      ) : (
        <Card padded={false}>
          <ul className="divide-y divide-ink-100 dark:divide-ink-700">
            {filtered.map((a) => (
              <li key={a.id} className="px-6 py-4 flex items-center gap-4">
                <Avatar name={`${a.firstName} ${a.lastName}`} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-ink-900 dark:text-parchment-50">{a.firstName} {a.lastName}</p>
                  <p className="text-xs text-ink-500 dark:text-ink-300">
                    Grade {a.gradeApplyingFor} · ID {a.learnerSaId} · Submitted {formatDate(a.createdAt)}
                  </p>
                  {a.parent && <p className="text-xs text-ink-400 mt-0.5">From {a.parent.firstName} {a.parent.lastName}</p>}
                </div>
                <StatusBadge status={a.status} />
                <Button variant="outline" size="sm" leftIcon={<Eye size={14} />} onClick={() => { setReviewing(a); setCapacityError(null); }}>Review</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Review modal */}
      <Modal open={!!reviewing} onClose={() => { setReviewing(null); setCapacityError(null); }} title="Application review" size="lg"
        footer={
          reviewing?.status === 'PENDING' ? (
            <div className="flex items-center justify-between w-full pb-2">
              <Button variant="ghost" onClick={() => { setReviewing(null); setCapacityError(null); }}>
                Close
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="danger" leftIcon={<X size={14} />} onClick={() => setRejecting(reviewing)}>
                  Reject
                </Button>
                <Button variant="gold" leftIcon={<Check size={14} />} loading={approve.isPending} onClick={() => approve.mutate(reviewing.id)}>
                  Approve
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-end w-full pb-2">
              <Button variant="ghost" onClick={() => setReviewing(null)}>Close</Button>
            </div>
          )
        }>
        {reviewing && (
          <div className="space-y-5">
            {capacityError && (
              <div className="px-4 py-3 rounded-md bg-warning-50 dark:bg-warning-500/10 border border-warning-200 dark:border-warning-500/30 text-sm text-warning-900 dark:text-warning-100">
                <p className="font-medium inline-flex items-center gap-2"><AlertTriangle size={14} /> Cannot approve — classroom capacity</p>
                <p className="mt-1 text-pretty">{capacityError.message}</p>
                {capacityError.extra?.existingClasses?.length > 0 && (
                  <ul className="mt-2 text-xs space-y-0.5">
                    {capacityError.extra.existingClasses.map(c => (
                      <li key={c.id} className="font-mono tabular">
                        {c.name}: {c.enrolled}/{c.capacity}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-xs">Open <a href="/admin/classes" className="underline hover:no-underline">Classes</a> to add a classroom for this stream, then retry.</p>
              </div>
            )}
            <section>
              <p className="eyebrow mb-2">Learner</p>
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <Field label="Name" value={`${reviewing.firstName} ${reviewing.lastName}`} />
                <Field label="ID" value={reviewing.learnerSaId} mono />
                <Field label="Grade" value={`Grade ${reviewing.gradeApplyingFor}`} />
                <Field label="DOB" value={formatDate(reviewing.dateOfBirth)} />
                <Field label="Gender" value={reviewing.gender} />
                {reviewing.previousSchool && <Field label="Previous school" value={`${reviewing.previousSchool}${reviewing.previousGrade ? ' · ' + reviewing.previousGrade : ''}`} />}
              </dl>
            </section>
            {reviewing.mathsOption && (
              <section>
                <p className="eyebrow mb-2">Subject choices</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="gold">{reviewing.mathsOption}</Badge>
                  {(reviewing.electives || []).map(e => <Badge key={e}>{e}</Badge>)}
                  {reviewing.careerStream && <Badge variant="success">{reviewing.careerStream}</Badge>}
                </div>
              </section>
            )}
            <section>
              <p className="eyebrow mb-2">Documents</p>
              <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  ['Birth certificate', reviewing.birthCertificatePath],
                  ['Previous report', reviewing.previousReportPath],
                  ['Proof of residence', reviewing.proofOfResidencePath],
                ].map(([label, path]) => (
                  <li key={label}>
                    {path ? (
                      <a
                        href={`/uploads/${path.replace(/^\/?uploads\//, '')}`}
                        target="_blank" rel="noopener noreferrer"
                        className="card-flush p-3 hover:border-gold-400 transition-colors block"
                      >
                        <p className="text-xs text-ink-500 dark:text-ink-300 mb-1">{label}</p>
                        <p className="text-sm text-ink-900 dark:text-parchment-50 inline-flex items-center gap-1.5">
                          <Download size={12} /> View document
                        </p>
                      </a>
                    ) : (
                      <div className="card-flush p-3"><p className="text-xs text-ink-400">{label} — missing</p></div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
            {reviewing.status === 'REJECTED' && reviewing.rejectionReason && (
              <div className="px-4 py-3 rounded-md bg-danger-50 dark:bg-danger-500/10 border border-danger-100 text-sm text-danger-800 dark:text-danger-100">
                <strong>Reason:</strong> {reviewing.rejectionReason}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Rejection modal */}
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title="Reject application" size="sm"
        footer={<>
          <Button variant="ghost" onClick={() => setRejecting(null)}>Cancel</Button>
          <Button
            variant="danger" loading={reject.isPending}
            onClick={() => {
              if (!reason.trim() || reason.trim().length < 5) {
                return toast.error('Please give a reason of at least 5 characters.');
              }
              reject.mutate({ id: rejecting.id, reason: reason.trim() });
            }}
          >
            Reject
          </Button>
        </>}>
        <Textarea label="Reason for rejection" required value={reason} onChange={(e) => setReason(e.target.value)}
          hint="Minimum 5 characters. The parent will see this reason." />
      </Modal>
    </div>
  );
}

function Field({ label, value, mono }) {
  return (
    <>
      <dt className="text-xs text-ink-400 uppercase tracking-eyebrow">{label}</dt>
      <dd className={`text-sm text-ink-900 dark:text-parchment-50 ${mono ? 'font-mono tabular' : ''}`}>{value}</dd>
    </>
  );
}
