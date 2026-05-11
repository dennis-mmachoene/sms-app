import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, FileEdit } from 'lucide-react';
import { toast } from 'sonner';
import { Card, EmptyState, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/DataTable';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

export default function TeacherMarks() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [subjectId, setSubjectId] = useState('');
  const [grade, setGrade] = useState('');
  const [term, setTerm] = useState(new Date().getMonth() < 4 ? '1' : new Date().getMonth() < 7 ? '2' : new Date().getMonth() < 10 ? '3' : '4');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [marks, setMarks] = useState({}); // { learnerId: '85' }

  const { data: profile } = useQuery({
    queryKey: ['my-teaching'],
    queryFn: () => api.get('/users/teachers').then(r => r.data.data?.find(t => t.id === user?.id)),
    enabled: !!user?.id,
  });

  const assignments = profile?.teachingAssignments || [];

  const { data: learners = [], isLoading } = useQuery({
    queryKey: ['markable', subjectId, grade, term, year],
    queryFn: () =>
      api.get(`/progress/markable?subjectId=${subjectId}&grade=${grade}&term=${term}&academicYear=${year}`)
        .then(r => r.data.data || []),
    enabled: !!subjectId && !!grade && !!term && !!year,
  });

  // Pre-populate existing marks from server (flat shape)
  useEffect(() => {
    const m = {};
    for (const l of learners) {
      if (l.existingMark != null) m[l.id] = String(l.existingMark);
    }
    setMarks(m);
  }, [learners]);

  const submit = useMutation({
    mutationFn: async () => {
      // Only POST marks that are new or have changed from the server value.
      // This prevents re-triggering notifications for marks the teacher didn't touch.
      const entries = Object.entries(marks).filter(([learnerId, v]) => {
        if (v === '' || v == null) return false;
        const learner = learners.find(l => String(l.id) === String(learnerId));
        // Skip if value is identical to what the server already has
        if (learner?.existingMark != null && Number(v) === Number(learner.existingMark)) return false;
        return true;
      });

      if (entries.length === 0) {
        throw new Error('NO_CHANGES');
      }

      const promises = entries.map(([learnerId, mark]) =>
        api.post('/progress', {
          learnerId,
          subjectId,
          term: Number(term),
          academicYear: Number(year),
          mark: Number(mark),
        })
      );
      await Promise.all(promises);
      return { count: entries.length };
    },
    onSuccess: (data) => {
      toast.success(`${data.count} mark${data.count === 1 ? '' : 's'} saved.`);
      queryClient.invalidateQueries({ queryKey: ['markable'] });
    },
    onError: (err) => {
      if (err.message === 'NO_CHANGES') {
        toast.info('No changes to save.');
        return;
      }
      toast.error(err?.response?.data?.message || 'Could not save marks.');
    },
  });

  // De-duplicate: same (subjectId, grade) can appear many times when the
  // teacher is assigned across multiple classrooms — show one option per
  // (subject, grade) combo.
  const subjectOptions = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const a of assignments) {
      const key = `${a.subjectId}|${a.grade}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ value: a.subjectId, grade: a.grade, label: `${a.Subject?.name} — Grade ${a.grade}` });
    }
    return out;
  }, [assignments]);

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Enter marks</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Record term marks</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1 text-pretty">
          Choose a subject + grade you teach, then a term and year. Only learners in your assigned classes appear in the roster.
        </p>
      </div>

      <Card>
        <div className="grid sm:grid-cols-3 gap-4">
          <Select label="Subject + grade" value={`${subjectId}|${grade}`} onChange={(e) => {
            const [s, g] = e.target.value.split('|');
            setSubjectId(s); setGrade(g);
          }}>
            <option value="|">— Select —</option>
            {subjectOptions.map(o => <option key={`${o.value}|${o.grade}`} value={`${o.value}|${o.grade}`}>{o.label}</option>)}
          </Select>
          <Select label="Term" value={term} onChange={(e) => setTerm(e.target.value)}>
            {[1, 2, 3, 4].map(t => <option key={t} value={t}>Term {t}</option>)}
          </Select>
          <Select label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
            {[0, 1, 2].map(o => {
              const y = new Date().getFullYear() - o;
              return <option key={y} value={y}>{y}</option>;
            })}
          </Select>
        </div>
      </Card>

      {!subjectId ? (
        <Card><EmptyState icon={<FileEdit size={20} />} title="Select a subject above" description="Once you choose a subject and grade, the class roster will appear here." /></Card>
      ) : isLoading ? (
        <Skeleton className="h-64" />
      ) : learners.length === 0 ? (
        <Card><EmptyState title="No learners enrolled in this subject + grade combination" description="If you expected to see learners here, check that you've been assigned to a classroom for this subject in the Classes section." /></Card>
      ) : (
        <Card padded={false}>
          <table className="w-full text-sm">
            <thead className="bg-parchment-100 dark:bg-ink-700/50 border-b border-ink-100 dark:border-ink-700">
              <tr>
                <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Learner</th>
                <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Code</th>
                <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Class</th>
                <th className="text-left text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3">Existing</th>
                <th className="text-right text-[11px] uppercase tracking-eyebrow font-medium text-ink-600 dark:text-parchment-200 px-4 py-3 w-32">Mark (%)</th>
              </tr>
            </thead>
            <tbody>
              {learners.map((l) => {
                const v = marks[l.id] ?? '';
                const num = Number(v);
                const invalid = v !== '' && (isNaN(num) || num < 0 || num > 100);
                return (
                  <tr key={l.id} className="border-t border-ink-50 dark:border-ink-700/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={`${l.firstName} ${l.lastName}`} size="sm" />
                        <span className="text-ink-900 dark:text-parchment-50">{l.firstName} {l.lastName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-500 dark:text-ink-300 font-mono tabular">{l.learnerCode}</td>
                    <td className="px-4 py-3 text-xs text-ink-500 dark:text-ink-300">{l.classroomName || '—'}</td>
                    <td className="px-4 py-3 text-ink-400 tabular">{l.existingMark != null ? `${Number(l.existingMark).toFixed(0)}%` : '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number" min="0" max="100" step="0.5"
                        value={v}
                        onChange={(e) => setMarks(m => ({ ...m, [l.id]: e.target.value }))}
                        className={cn(
                          'input text-right py-2 px-3 w-24 ml-auto font-mono tabular',
                          invalid && 'input-error'
                        )}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex justify-end p-4 border-t border-ink-100 dark:border-ink-700">
            <Button variant="gold" loading={submit.isPending} leftIcon={<Save size={16} />} onClick={() => submit.mutate()}>
              Save marks
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}