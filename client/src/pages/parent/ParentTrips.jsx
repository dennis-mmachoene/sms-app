import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bus, MapPin, Calendar, User } from 'lucide-react';
import { Card, EmptyState, StatusBadge, Skeleton } from '@/components/ui/Card';
import api from '@/lib/api';
import { formatDate, formatZAR } from '@/lib/utils';

export default function ParentTrips() {
  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['parent-trips'],
    // API returns a flat array of trip objects — not { trip, learners } pairs
    queryFn: () => api.get('/trips/parent/me').then(r => r.data.data || []),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">School trips</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Trips & excursions</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">
          View upcoming trips, give consent, and pay for your child's participation.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2].map(i => <Skeleton key={i} className="h-48" />)}</div>
      ) : trips.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Bus size={24} />}
            title="No trips yet"
            description="When trips are announced for your child's grade, you'll see them here."
          />
        </Card>
      ) : (
        <ul className="space-y-3">
          {trips.map((trip) => {
            // assignments is the TripLearner join rows for this parent's children
            const assignments = trip.assignments || [];

            return (
              <li key={trip.id}>
                <Link to={`/parent/trips/${trip.id}`} className="card hover:shadow-card-hover transition-all block">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50 mb-1">{trip.name}</h3>
                      <div className="flex flex-wrap gap-3 text-xs text-ink-500 dark:text-ink-300">
                        {/* Fixed: was trip.destination — backend field is "venue" */}
                        <span className="inline-flex items-center gap-1"><MapPin size={12} /> {trip.venue}</span>
                        <span className="inline-flex items-center gap-1"><Calendar size={12} /> {formatDate(trip.tripDate)}</span>
                        <span className="font-mono tabular">{formatZAR(trip.cost)}</span>
                        {trip.coordinator && (
                          <span className="inline-flex items-center gap-1">
                            <User size={12} /> {trip.coordinator.firstName} {trip.coordinator.lastName}
                          </span>
                        )}
                      </div>
                    </div>
                    <StatusBadge status={trip.status} />
                  </div>

                  {trip.description && (
                    <p className="text-sm text-ink-600 dark:text-ink-300 text-pretty line-clamp-2 mb-3">
                      {trip.description}
                    </p>
                  )}

                  {/* Consent + payment status per assigned child */}
                  {assignments.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-ink-100 dark:border-ink-700">
                      {assignments.map((a) => {
                        const consentDone = a.consentSubmitted;
                        const paymentStatus = a.payment?.status;
                        const paidLabel = paymentStatus === 'PAID' ? 'paid ✓'
                          : paymentStatus === 'PENDING' ? 'payment pending'
                            : 'payment due';

                        return (
                          <span key={a.id} className="badge badge-neutral">
                            {consentDone ? 'consent ✓' : 'consent due'} · {paidLabel}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-3 pt-3 border-t border-ink-100 dark:border-ink-700">
                      <span className="text-xs text-ink-400 dark:text-ink-500">
                        Grades {(trip.targetGrades || []).join(', ')} · Not yet registered
                      </span>
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}