import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { TrendingUp, Award, AlertTriangle, BookOpen, FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Card, EmptyState, Skeleton } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/DataTable';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

const TERMS = [1, 2, 3, 4];

export default function ParentProgress() {
  const { data: children = [], isLoading: lc } = useQuery({
    queryKey: ['my-children'],
    queryFn: () => api.get('/learners/me/children').then(r => r.data.data),
  });
  const [selectedId, setSelectedId] = useState(null);
  const learner = children.find(c => c.id === selectedId) || children[0];

  const { data: progress = [], isLoading: lp } = useQuery({
    queryKey: ['progress', learner?.id],
    queryFn: () => api.get(`/progress/${learner.id}`).then(r => r.data.data?.progress || []),
    enabled: !!learner?.id,
  });

  const bySubject = useMemo(() => {
    const map = new Map();
    for (const p of progress) {
      const name = p.Subject?.name || 'Subject';
      if (!map.has(name)) map.set(name, []);
      map.get(name).push(p);
    }
    for (const [, arr] of map) arr.sort((a,b) => a.term - b.term);
    return [...map.entries()].sort((a,b) => a[0].localeCompare(b[0]));
  }, [progress]);

  const avgPerSubject = bySubject.map(([name, marks]) => {
    const currentYear = Math.max(...marks.map(m => m.academicYear));
    const cy = marks.filter(m => m.academicYear === currentYear);
    const avg = cy.reduce((s, m) => s + Number(m.mark), 0) / (cy.length || 1);
    return { name, avg, count: cy.length, marks: cy };
  });

  const overall = avgPerSubject.reduce((s, x) => s + x.avg, 0) / (avgPerSubject.length || 1);
  const flagged = avgPerSubject.filter(x => x.avg < 50);

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Progress</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Academic progress</h1>
      </div>

      {/* Child picker */}
      {lc ? (
        <Skeleton className="h-20" />
      ) : children.length === 0 ? (
        <Card><EmptyState title="No enrolled children yet" description="Once a learner is enrolled, you'll see term-by-term progress here." /></Card>
      ) : (
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
          {children.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl border transition-all shrink-0',
                (selectedId ?? children[0].id) === c.id
                  ? 'border-ink-900 bg-ink-900 text-parchment-50 dark:border-gold-400 dark:bg-gold-400 dark:text-ink-900'
                  : 'border-ink-100 dark:border-ink-700 bg-white dark:bg-ink-800 text-ink-700 dark:text-parchment-200 hover:border-gold-400'
              )}
            >
              <Avatar name={`${c.firstName} ${c.lastName}`} size="sm" />
              <div className="text-left">
                <p className="text-sm font-medium leading-tight">{c.firstName} {c.lastName}</p>
                <p className="text-[11px] opacity-70 mt-0.5">Grade {c.grade}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {learner && (
        <>
          <ReportCardsSection learner={learner} />

          {/* Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <SummaryCard label="Overall average" value={overall ? `${overall.toFixed(1)}%` : '—'} icon={<TrendingUp size={20} />} accent={overall >= 70 ? 'success' : overall >= 50 ? 'gold' : 'danger'} />
            <SummaryCard label="Subjects tracked" value={avgPerSubject.length} icon={<BookOpen size={20} />} accent="ink" />
            <SummaryCard label="Subjects below 50%" value={flagged.length} icon={<AlertTriangle size={20} />} accent={flagged.length ? 'danger' : 'success'} />
          </div>

          {/* Per-subject breakdown */}
          {lp ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {[1,2,3,4].map(i => <Skeleton key={i} className="h-48" />)}
            </div>
          ) : avgPerSubject.length === 0 ? (
            <Card><EmptyState icon={<BookOpen size={20} />} title="No marks yet" description="Marks will appear here as teachers record them each term." /></Card>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {avgPerSubject.map(({ name, avg, marks }) => {
                const trendData = marks.map(m => ({ term: `T${m.term}`, mark: Number(m.mark) }));
                const colorClass = avg >= 75 ? 'text-success-600 dark:text-success-100'
                                 : avg >= 50 ? 'text-gold-500'
                                 : 'text-danger-600 dark:text-danger-100';
                return (
                  <Card key={name} className="hover:shadow-card-hover transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="eyebrow mb-1">Subject</p>
                        <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50">{name}</h3>
                      </div>
                      <div className="text-right">
                        <p className={cn('font-display text-2xl tabular leading-none', colorClass)}>{avg.toFixed(1)}%</p>
                        <p className="text-xs text-ink-400 mt-1">{marks.length} term{marks.length === 1 ? '' : 's'}</p>
                      </div>
                    </div>

                    {trendData.length > 1 ? (
                      <div className="h-24 -mx-2">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={trendData}>
                            <CartesianGrid strokeDasharray="2 4" stroke="rgba(15,19,32,0.06)" />
                            <XAxis dataKey="term" hide />
                            <YAxis domain={[0,100]} hide />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#0F1320', border: 'none', borderRadius: 8, color: '#FAF7F0', fontSize: 12 }}
                              formatter={(v) => [`${v}%`, 'Mark']}
                            />
                            <Line type="monotone" dataKey="mark" stroke="#C8A96A" strokeWidth={2} dot={{ r: 3, fill: '#C8A96A' }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="h-24 flex items-center justify-center text-xs text-ink-400">More terms needed for trend</div>
                    )}

                    <div className="mt-3 flex gap-1.5 flex-wrap">
                      {marks.map((m) => (
                        <div key={`${m.subjectId}-${m.term}-${m.academicYear}`}
                          className="flex-1 text-center text-xs px-2 py-1.5 rounded-md bg-parchment-100 dark:bg-ink-700">
                          <span className="text-ink-400 text-[10px] block">T{m.term}</span>
                          <span className="font-mono tabular text-ink-900 dark:text-parchment-50">{Number(m.mark).toFixed(0)}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Per-term download buttons.  Each button hits
 *   GET /api/progress/:learnerId/report-card?term=N&academicYear=YYYY
 * with `responseType: 'blob'`.  If the backend responds 409 MARKS_NOT_FINALIZED
 * we surface the missing mark count as a toast so the parent knows what's
 * pending and can chase the school if needed.
 */
function ReportCardsSection({ learner }) {
  const year = new Date().getFullYear();
  const [busy, setBusy] = useState(null); // term currently downloading

  async function downloadTerm(term) {
    setBusy(term);
    try {
      const res = await api.get(`/progress/${learner.id}/report-card`, {
        params: { term, academicYear: year },
        responseType: 'blob',
      });
      // Browser-friendly download
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${learner.learnerCode}-T${term}-${year}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Term ${term} report card downloaded.`);
    } catch (err) {
      // Axios with responseType:'blob' returns errors as Blobs; parse to JSON.
      let message = `Could not download Term ${term} report.`;
      const data = err?.response?.data;
      if (data instanceof Blob) {
        try {
          const text = await data.text();
          const json = JSON.parse(text);
          if (json?.code === 'MARKS_NOT_FINALIZED') {
            message = `Term ${term} report card not yet available — ${json.extra?.missingCount ?? 'some'} mark${(json.extra?.missingCount ?? 0) === 1 ? '' : 's'} still outstanding for ${json.extra?.classroomName || 'the class'}.`;
          } else if (json?.message) {
            message = json.message;
          }
        } catch { /* keep default */ }
      } else if (data?.message) {
        message = data.message;
      }
      toast.error(message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <p className="eyebrow mb-1">Report cards · {year}</p>
          <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50">Download a PDF report</h3>
          <p className="text-xs text-ink-500 dark:text-ink-300 mt-1 text-pretty">
            Available once the class teacher has captured marks for every learner in {learner.firstName}'s class for that term.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
        {TERMS.map((term) => (
          <button
            key={term}
            onClick={() => downloadTerm(term)}
            disabled={busy === term}
            className="card-flush p-3 text-left hover:border-gold-400 transition-colors disabled:opacity-60"
          >
            <p className="eyebrow mb-1">Term {term}</p>
            <p className="text-sm text-ink-900 dark:text-parchment-50 inline-flex items-center gap-1.5">
              {busy === term ? <Loader2 size={12} className="animate-spin" /> : <FileDown size={12} />}
              Download PDF
            </p>
          </button>
        ))}
      </div>
    </Card>
  );
}

function SummaryCard({ label, value, icon, accent }) {
  const accents = {
    success: 'text-success-600 dark:text-success-100',
    danger:  'text-danger-600 dark:text-danger-100',
    gold:    'text-gold-500',
    ink:     'text-ink-700 dark:text-parchment-100',
  };
  return (
    <Card className="relative">
      <div className="flex items-start justify-between">
        <span className="eyebrow">{label}</span>
        <span className={cn(accents[accent], 'shrink-0')}>{icon}</span>
      </div>
      <p className={cn('font-display text-3xl tabular mt-2 leading-none', accents[accent])}>{value}</p>
    </Card>
  );
}
