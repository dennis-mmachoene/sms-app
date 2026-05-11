import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users, FileEdit, MessageSquare, Bus, ArrowRight } from 'lucide-react';
import { Card, StatCard, Skeleton, EmptyState } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { timeAgo } from '@/lib/utils';

export default function TeacherDashboard() {
  const { user } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ['my-teaching'],
    queryFn: () => api.get('/users/teachers').then(r => r.data.data?.find(t => t.id === user?.id)),
    enabled: !!user?.id,
  });

  const { data: meetings = [], isLoading: lm } = useQuery({
    queryKey: ['teacher-meetings'],
    queryFn: () => api.get('/meetings').then(r => r.data.data?.meetings || []),
  });

  const pending = meetings.filter(m => m.status === 'PENDING').length;
  const upcoming = meetings.filter(m => m.status === 'APPROVED' && new Date(m.confirmedDate || m.proposedDate) > new Date()).length;

  return (
    <div className="space-y-8">
      <div className="rounded-2xl bg-ink-900 text-parchment-50 px-6 sm:px-8 py-8 relative overflow-hidden">
        <div className="absolute -bottom-10 -right-10 opacity-10">
          <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
            <circle cx="110" cy="110" r="80" fill="none" stroke="#C8A96A" strokeWidth="0.6" />
            <circle cx="110" cy="110" r="50" fill="#C8A96A" opacity="0.5" />
          </svg>
        </div>
        <div className="relative">
          <p className="eyebrow text-gold-300 mb-2">Teacher portal</p>
          <h1 className="font-display text-3xl sm:text-4xl text-balance leading-tight">Dumela, {user?.firstName}.</h1>
          <p className="text-parchment-200/70 mt-2 text-pretty">Here's your snapshot for today.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Subjects taught" value={profile?.teachingAssignments?.length ?? '—'} icon={<FileEdit size={20} />} accent="ink" />
        <StatCard label="Form classes" value={profile?.formClasses?.length ?? 0} icon={<Users size={20} />} accent="gold" />
        <StatCard label="Meeting requests" value={pending} icon={<MessageSquare size={20} />} accent="gold" />
        <StatCard label="Upcoming meetings" value={upcoming} icon={<MessageSquare size={20} />} accent="success" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <p className="eyebrow mb-3">Your teaching assignments</p>
          {!profile ? <Skeleton className="h-32" /> : (profile.teachingAssignments || []).length === 0 ? (
            <EmptyState title="No subjects assigned" description="Speak to administration to be assigned subjects and classrooms." />
          ) : (
            <ul className="divide-y divide-ink-100 dark:divide-ink-700 -mx-6">
              {profile.teachingAssignments.map((a, i) => (
                <li key={i} className="px-6 py-3 flex justify-between items-center">
                  <div>
                    <p className="text-sm font-medium text-ink-900 dark:text-parchment-50">{a.Subject?.name}</p>
                    <p className="text-xs text-ink-500 dark:text-ink-300">Grade {a.grade}</p>
                  </div>
                  <Link to="/teacher/marks" className="text-xs text-gold-500 hover:text-gold-600 inline-flex items-center gap-1">
                    Enter marks <ArrowRight size={12} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <p className="eyebrow mb-3">Recent meeting activity</p>
          {lm ? <Skeleton className="h-32" /> : meetings.length === 0 ? (
            <EmptyState title="Nothing yet" description="Meeting requests from parents will appear here." />
          ) : (
            <ul className="divide-y divide-ink-100 dark:divide-ink-700 -mx-6">
              {meetings.slice(0, 5).map((m) => (
                <li key={m.id} className="px-6 py-3">
                  <p className="text-sm text-ink-900 dark:text-parchment-50 truncate">
                    {m.parent?.firstName} {m.parent?.lastName} — re: {m.learner?.firstName}
                  </p>
                  <p className="text-xs text-ink-500 dark:text-ink-300">{timeAgo(m.createdAt)} · {m.status}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
