import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X, Calendar, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { Card, EmptyState, StatusBadge, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { Textarea, Input } from '@/components/ui/Input';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';

export default function TeacherMeetings() {
  const [tab, setTab] = useState('PENDING');
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(null);
  const [confirmDate, setConfirmDate] = useState('');
  const queryClient = useQueryClient();

  const { data: meetings = [], isLoading } = useQuery({
    queryKey: ['teacher-meetings'],
    queryFn: () => api.get('/meetings').then(r => r.data.data?.meetings || []),
  });

  const approve = useMutation({
    mutationFn: ({ id, confirmedDate }) => api.post(`/meetings/${id}/approve`, { confirmedDate }),
    onSuccess: () => {
      toast.success('Meeting approved.');
      queryClient.invalidateQueries({ queryKey: ['teacher-meetings'] });
      setConfirming(null); setConfirmDate('');
    },
  });

  const reject = useMutation({
    mutationFn: ({ id, rejectionReason }) => api.post(`/meetings/${id}/reject`, { rejectionReason }),
    onSuccess: () => {
      toast.success('Meeting rejected.');
      queryClient.invalidateQueries({ queryKey: ['teacher-meetings'] });
      setRejecting(null); setReason('');
    },
  });

  const filtered = meetings.filter(m => tab === 'ALL' || m.status === tab);
  const counts = {
    PENDING: meetings.filter(m => m.status === 'PENDING').length,
    APPROVED: meetings.filter(m => m.status === 'APPROVED').length,
    REJECTED: meetings.filter(m => m.status === 'REJECTED').length,
    COMPLETED: meetings.filter(m => m.status === 'COMPLETED').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Meetings</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Parent meeting requests</h1>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'PENDING', label: 'Pending', count: counts.PENDING },
        { value: 'APPROVED', label: 'Approved', count: counts.APPROVED },
        { value: 'REJECTED', label: 'Rejected', count: counts.REJECTED },
        { value: 'COMPLETED', label: 'Completed', count: counts.COMPLETED },
      ]} />

      {isLoading ? <Skeleton className="h-64" /> : filtered.length === 0 ? (
        <Card><EmptyState icon={<MessageSquare size={20} />} title="No meetings in this tab" /></Card>
      ) : (
        <ul className="space-y-3">
          {filtered.map((m) => (
            <li key={m.id} className="card">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p className="font-medium text-ink-900 dark:text-parchment-50">
                    {m.parent?.firstName} {m.parent?.lastName}
                    <span className="text-ink-400 font-normal"> — re: {m.learner?.firstName} {m.learner?.lastName}</span>
                  </p>
                  <p className="text-xs text-ink-500 dark:text-ink-300 mt-1 inline-flex items-center gap-1.5">
                    <Calendar size={12} /> Proposed: {formatDateTime(m.proposedDate)}
                    {m.confirmedDate && ` · Confirmed: ${formatDateTime(m.confirmedDate)}`}
                  </p>
                </div>
                <StatusBadge status={m.status} />
              </div>
              {m.subject && <p className="text-sm text-ink-700 dark:text-parchment-200 mb-2"><strong>{m.subject}</strong></p>}
              {m.message && <p className="text-sm text-ink-600 dark:text-ink-300 mb-3 text-pretty">{m.message}</p>}
              {m.status === 'PENDING' && (
                <div className="flex gap-2 pt-3 border-t border-ink-100 dark:border-ink-700">
                  <Button variant="primary" size="sm" leftIcon={<Check size={14} />} onClick={() => { setConfirming(m); setConfirmDate(m.proposedDate.slice(0, 16)); }}>
                    Approve
                  </Button>
                  <Button variant="ghost" size="sm" leftIcon={<X size={14} />} onClick={() => setRejecting(m)}>
                    Reject
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!confirming} onClose={() => setConfirming(null)} title="Approve meeting" size="sm"
        footer={<>
          <Button variant="ghost" onClick={() => setConfirming(null)}>Cancel</Button>
          <Button variant="primary" loading={approve.isPending} onClick={() => approve.mutate({ id: confirming.id, confirmedDate: confirmDate })}>Confirm</Button>
        </>}>
        <p className="text-sm text-ink-600 dark:text-ink-300 mb-4">Adjust the date/time below if needed. The parent will be notified.</p>
        <Input label="Confirmed date & time" type="datetime-local" value={confirmDate} onChange={(e) => setConfirmDate(e.target.value)} />
      </Modal>

      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title="Reject meeting" size="sm"
        footer={<>
          <Button variant="ghost" onClick={() => setRejecting(null)}>Cancel</Button>
          <Button variant="danger" loading={reject.isPending} onClick={() => reject.mutate({ id: rejecting.id, rejectionReason: reason })}>Reject</Button>
        </>}>
        <Textarea label="Reason for rejection" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Briefly explain — at least 5 characters" />
      </Modal>
    </div>
  );
}
