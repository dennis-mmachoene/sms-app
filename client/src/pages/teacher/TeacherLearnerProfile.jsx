import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Card, Skeleton, Badge, EmptyState } from '@/components/ui/Card';
import { Tabs, Avatar } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/Input';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';

const TERM_LABELS = {
  1: 'Term 1 (Jan – Mar)',
  2: 'Term 2 (Apr – Jun)',
  3: 'Term 3 (Jul – Sep)',
  4: 'Term 4 (Oct – Dec)',
};

// Derive the current term from the current month
function currentTerm() {
  const m = new Date().getMonth() + 1; // 1-based
  if (m <= 3) return '1';
  if (m <= 6) return '2';
  if (m <= 9) return '3';
  return '4';
}

export default function TeacherLearnerProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [tab, setTab] = useState('progress');
  const backTo = user?.role === 'admin' ? '/admin/learners' : '/teacher/learners';

  // Filter state — default to current year + current term
  const [filterYear, setFilterYear] = useState(String(new Date().getFullYear()));
  const [filterTerm, setFilterTerm] = useState(currentTerm());

  const { data: learner, isLoading } = useQuery({
    queryKey: ['learner', id],
    queryFn: () => api.get(`/learners/${id}`).then(r => r.data.data),
  });

  // Fetch all progress records for this learner; filtering is done client-side
  // so the user can switch year/term without extra round trips.
  const { data: allProgress = [] } = useQuery({
    queryKey: ['learner-progress', id],
    queryFn: () => api.get(`/progress/${id}`).then(r => r.data.data?.progress || []),
    enabled: !!id,
  });

  // Derive the set of years that actually have marks so the year dropdown
  // only shows relevant options.
  const availableYears = useMemo(() => {
    const years = [...new Set(allProgress.map(p => String(p.academicYear)))].sort((a, b) => b - a);
    return years.length > 0 ? years : [String(new Date().getFullYear())];
  }, [allProgress]);

  // Apply year + term filters
  const progress = useMemo(() => {
    return allProgress.filter(p =>
      String(p.academicYear) === filterYear &&
      String(p.term) === filterTerm
    );
  }, [allProgress, filterYear, filterTerm]);

  if (isLoading) return <Skeleton className="h-96" />;
  if (!learner) return null;

  return (
    <div className="space-y-6">
      <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900 dark:hover:text-parchment-50">
        <ArrowLeft size={14} /> Back to learners
      </Link>

      <Card>
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <Avatar name={`${learner.firstName} ${learner.lastName}`} size="xl" />
          <div className="flex-1">
            <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">{learner.firstName} {learner.lastName}</h1>
            <p className="text-sm text-ink-500 dark:text-ink-300 mt-1 font-mono tabular">{learner.learnerCode} · ID {learner.saIdNumber}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge>Grade {learner.grade}</Badge>
              {learner.classroom?.name && <Badge variant="gold">Class {learner.classroom.name}</Badge>}
              {learner.careerStream && <Badge>{learner.careerStream}</Badge>}
              <Badge variant={learner.status === 'ACTIVE' ? 'success' : 'neutral'}>{learner.status}</Badge>
            </div>
            {learner.parent && (
              <p className="text-xs text-ink-500 dark:text-ink-300 mt-3">
                Parent: <span className="text-ink-700 dark:text-parchment-200">{learner.parent.firstName} {learner.parent.lastName}</span>
                {learner.parent.email && ` · ${learner.parent.email}`}
                {learner.parent.phone && ` · ${learner.parent.phone}`}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'progress', label: 'Academic progress' },
        { value: 'subjects', label: 'Subjects' },
      ]} />

      {tab === 'progress' && (
        <div className="space-y-4">
          {/* Year + Term filters */}
          <div className="flex flex-wrap gap-3">
            <Select
              label="Year"
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="w-32"
            >
              {availableYears.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
            <Select
              label="Term"
              value={filterTerm}
              onChange={(e) => setFilterTerm(e.target.value)}
              className="w-52"
            >
              {[1, 2, 3, 4].map(t => (
                <option key={t} value={String(t)}>{TERM_LABELS[t]}</option>
              ))}
            </Select>
          </div>

          {progress.length === 0 ? (
            <Card>
              <EmptyState
                title={`No marks for ${TERM_LABELS[Number(filterTerm)]} ${filterYear}`}
                description="Try a different year or term."
              />
            </Card>
          ) : (
            <Card padded={false}>
              <table className="w-full text-sm">
                <thead className="bg-parchment-100 dark:bg-ink-700/50 border-b border-ink-100 dark:border-ink-700">
                  <tr>
                    <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Subject</th>
                    <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Year</th>
                    <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Term</th>
                    <th className="text-right text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Mark</th>
                    <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Recorded</th>
                  </tr>
                </thead>
                <tbody>
                  {progress.map((p, i) => (
                    <tr key={i} className="border-t border-ink-50 dark:border-ink-700/50">
                      <td className="px-4 py-3 text-ink-900 dark:text-parchment-50">{p.Subject?.name}</td>
                      <td className="px-4 py-3 text-ink-500 dark:text-ink-300 tabular">{p.academicYear}</td>
                      <td className="px-4 py-3 text-ink-500 dark:text-ink-300">{TERM_LABELS[p.term]}</td>
                      <td className="px-4 py-3 text-right font-mono tabular text-ink-900 dark:text-parchment-50">{Number(p.mark).toFixed(0)}%</td>
                      <td className="px-4 py-3 text-xs text-ink-500 dark:text-ink-300">{formatDate(p.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      )}

      {tab === 'subjects' && (
        <Card>
          <p className="eyebrow mb-3">Enrolled subjects</p>
          {(learner.subjects || []).length === 0 ? (
            <p className="text-sm text-ink-500 dark:text-ink-300">No subject enrolments on file.</p>
          ) : (
            <ul className="grid sm:grid-cols-2 gap-2">
              {(learner.subjects || []).map((s) => (
                <li key={s.id} className="px-3 py-2 rounded-md bg-parchment-100 dark:bg-ink-700 text-sm text-ink-900 dark:text-parchment-50">
                  {s.name}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}