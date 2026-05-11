import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Plus, Calendar, Info } from 'lucide-react';
import { toast } from 'sonner';
import { Card, EmptyState, StatusBadge, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Input';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';

export default function ParentMeetings() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: meetings = [], isLoading } = useQuery({
    queryKey: ['my-meetings'],
    queryFn: () => api.get('/meetings').then(r => r.data.data?.meetings || []),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="eyebrow mb-2">Parent–teacher</p>
          <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Meetings</h1>
          <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
            You can request a meeting with your child's class teacher. They'll respond and confirm a time.
          </p>
        </div>
        <Button variant="gold" leftIcon={<Plus size={16} />} onClick={() => setOpen(true)}>Request meeting</Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : meetings.length === 0 ? (
        <Card>
          <EmptyState
            icon={<MessageSquare size={24} />}
            title="No meetings yet"
            description="Request a meeting with your child's class teacher. They'll respond and confirm a time that works."
            action={<Button variant="gold" leftIcon={<Plus size={16} />} onClick={() => setOpen(true)}>Request a meeting</Button>}
          />
        </Card>
      ) : (
        <ul className="space-y-3">
          {meetings.map((m) => (
            <li key={m.id} className="card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-900 dark:text-parchment-50">
                    With {m.teacher?.firstName} {m.teacher?.lastName}
                  </p>
                  <p className="text-xs text-ink-500 dark:text-ink-300 mt-1">
                    Re: {m.learner?.firstName} {m.learner?.lastName} · Grade {m.learner?.grade}
                  </p>
                  <p className="text-xs text-ink-500 dark:text-ink-300 mt-2 inline-flex items-center gap-1.5">
                    <Calendar size={12} />
                    Proposed: {formatDateTime(m.proposedDate)}
                    {m.confirmedDate && ` · Confirmed: ${formatDateTime(m.confirmedDate)}`}
                  </p>
                  {m.topic && <p className="text-sm text-ink-700 dark:text-parchment-200 mt-3 text-pretty">{m.topic}</p>}
                  {m.parentNote && <p className="text-xs text-ink-500 dark:text-ink-300 mt-2 text-pretty">Note: {m.parentNote}</p>}
                  {m.teacherNote && (
                    <p className="mt-3 text-xs text-ink-700 dark:text-parchment-200 px-3 py-2 bg-parchment-100 dark:bg-ink-700 rounded-md">
                      Teacher: {m.teacherNote}
                    </p>
                  )}
                </div>
                <StatusBadge status={m.status} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <RequestSheet open={open} onClose={() => setOpen(false)} onSuccess={() => {
        setOpen(false);
        queryClient.invalidateQueries({ queryKey: ['my-meetings'] });
      }} />
    </div>
  );
}

function RequestSheet({ open, onClose, onSuccess }) {
  // pairIndex selects one (learner, teacher) pair from the list returned by
  // /users/my-class-teachers — guarantees we always send a valid combo.
  const [pairIndex, setPairIndex] = useState('');
  const [topic, setTopic] = useState('');
  const [parentNote, setParentNote] = useState('');
  const [proposedDate, setProposedDate] = useState('');

  const { data: pairs = [], isLoading: lp } = useQuery({
    queryKey: ['my-class-teachers'],
    queryFn: () => api.get('/users/my-class-teachers').then(r => r.data.data || []),
    enabled: open,
  });

  const submit = useMutation({
    mutationFn: () => {
      const pair = pairs[pairIndex];
      if (!pair) throw new Error('No teacher selected');
      return api.post('/meetings', {
        teacherUserId: pair.teacher.id,
        learnerId: pair.learner.id,
        topic,
        parentNote: parentNote || undefined,
        proposedDate,
      }).then(r => r.data);
    },
    onSuccess: () => {
      toast.success('Meeting requested. The teacher will respond soon.');
      onSuccess?.();
      // Reset form for next time
      setPairIndex(''); setTopic(''); setParentNote(''); setProposedDate('');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not request meeting.'),
  });

  return (
    <BottomSheet open={open} onClose={onClose} title="Request a meeting" footer={
      <div className="flex gap-3">
        <Button variant="ghost" className="flex-1" onClick={onClose}>Cancel</Button>
        <Button variant="primary" className="flex-1" loading={submit.isPending}
          onClick={() => {
            if (pairIndex === '' || !topic || !proposedDate) {
              return toast.error('Please complete all required fields.');
            }
            submit.mutate();
          }}>
          Send request
        </Button>
      </div>
    }>
      <div className="space-y-4">
        {!lp && pairs.length === 0 ? (
          <div className="px-4 py-3 rounded-md bg-warning-50 dark:bg-warning-500/10 border border-warning-200 dark:border-warning-500/30 text-sm text-warning-900 dark:text-warning-100">
            <p className="font-medium inline-flex items-center gap-2"><Info size={14} /> No class teachers yet</p>
            <p className="mt-1 text-pretty">
              Once your child is enrolled and assigned to a classroom with a class teacher, you'll be able to request a meeting from here.
            </p>
          </div>
        ) : (
          <>
            <Select
              label="Which child / teacher?"
              required
              value={pairIndex}
              onChange={(e) => setPairIndex(e.target.value)}
              hint="Each child's class teacher is the contact for parent meetings."
            >
              <option value="">Select a class teacher</option>
              {pairs.map((p, i) => (
                <option key={i} value={i}>
                  {p.learner.firstName} {p.learner.lastName} ({p.learner.classroomName}) — {p.teacher.firstName} {p.teacher.lastName}
                </option>
              ))}
            </Select>
            <Input label="Subject of meeting" required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Discussing Mathematics performance" />
            <Textarea label="Message (optional)" value={parentNote} onChange={(e) => setParentNote(e.target.value)} placeholder="Anything specific you'd like to discuss?" />
            <Input label="Preferred date & time" type="datetime-local" required value={proposedDate} onChange={(e) => setProposedDate(e.target.value)} />
          </>
        )}
      </div>
    </BottomSheet>
  );
}
