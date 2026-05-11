import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bus, MapPin, Calendar } from 'lucide-react';
import { Card, EmptyState, StatusBadge, Skeleton } from '@/components/ui/Card';
import api from '@/lib/api';
import { formatDate, formatZAR } from '@/lib/utils';

export default function TeacherTrips() {
  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['trips'],
    queryFn: () => api.get('/trips').then(r => r.data.data?.trips || []),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Trips</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">School trips</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">View trip rosters and mark attendance.</p>
      </div>
      {isLoading ? <Skeleton className="h-64" /> : trips.length === 0 ? (
        <Card><EmptyState icon={<Bus size={20} />} title="No trips scheduled" /></Card>
      ) : (
        <ul className="space-y-3">
          {trips.map((t) => (
            <li key={t.id}>
              <Link to={`/teacher/trips/${t.id}`} className="card p-5 hover:shadow-card-hover transition-all block">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50">{t.name}</h3>
                    <p className="text-xs text-ink-500 dark:text-ink-300 mt-1 inline-flex items-center gap-3">
                      <span className="inline-flex items-center gap-1"><MapPin size={12} />{t.destination}</span>
                      <span className="inline-flex items-center gap-1"><Calendar size={12} />{formatDate(t.tripDate)}</span>
                      <span>· Grade {t.targetGrades?.join(', ')}</span>
                      <span className="font-mono tabular">{formatZAR(t.cost)}</span>
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
