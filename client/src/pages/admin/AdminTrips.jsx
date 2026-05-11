import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, MapPin, Calendar, Bus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Card, EmptyState, StatusBadge, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Textarea, Select } from '@/components/ui/Input';
import api from '@/lib/api';
import { formatDate, formatZAR } from '@/lib/utils';

export default function AdminTrips() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: trips = [], isLoading } = useQuery({
    queryKey: ['trips'],
    queryFn: () => api.get('/trips').then(r => r.data.data?.trips || []),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="eyebrow mb-2">Trips</p>
          <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Trip management</h1>
        </div>
        <Button variant="gold" leftIcon={<Plus size={16} />} onClick={() => setOpen(true)}>Create new trip</Button>
      </div>

      {isLoading ? <Skeleton className="h-64" /> : trips.length === 0 ? (
        <Card><EmptyState icon={<Bus size={20} />} title="No trips yet" description="Create your first trip to start collecting consent and payments." /></Card>
      ) : (
        <ul className="space-y-3">
          {trips.map((t) => (
            <li key={t.id}>
              <Link to={`/admin/trips/${t.id}`} className="card p-5 hover:shadow-card-hover transition-all block">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50">{t.name}</h3>
                  <StatusBadge status={t.status} />
                </div>
                <div className="text-xs text-ink-500 dark:text-ink-300 inline-flex flex-wrap gap-3">
                  {/* Fixed: was t.destination — backend field is "venue" */}
                  <span className="inline-flex items-center gap-1"><MapPin size={12} />{t.venue}</span>
                  <span className="inline-flex items-center gap-1"><Calendar size={12} />{formatDate(t.tripDate)}</span>
                  <span>Grade {(t.targetGrades || []).join(', ')}</span>
                  <span className="font-mono tabular">{formatZAR(t.cost)}</span>
                  {t.stats && (
                    <span className="inline-flex items-center gap-1">
                      <Users size={12} />
                      {/* Fixed: removed t.stats.paid — backend only returns assigned/consented/present */}
                      {t.stats.consented}/{t.stats.assigned} consents · {t.stats.present}/{t.stats.assigned} present
                    </span>
                  )}
                </div>
                {t.description && <p className="text-sm text-ink-600 dark:text-ink-300 text-pretty mt-2 line-clamp-2">{t.description}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <CreateModal open={open} onClose={() => setOpen(false)} onSuccess={() => {
        setOpen(false);
        queryClient.invalidateQueries({ queryKey: ['trips'] });
      }} />
    </div>
  );
}

function CreateModal({ open, onClose, onSuccess }) {
  const [form, setForm] = useState({
    name: '',
    venue: '',                  // Fixed: was "destination" — renamed to match backend validation
    tripDate: '',
    departureTime: '',
    returnTime: '',
    cost: '0',
    capacity: '',
    coordinatorTeacherId: '',   // Fixed: was missing entirely — caused validation failure
    description: '',
    targetGrades: [],
    registrationDeadline: '',
  });

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const toggleGrade = (g) => setForm(f => ({
    ...f,
    targetGrades: f.targetGrades.includes(g)
      ? f.targetGrades.filter(x => x !== g)
      : [...f.targetGrades, g],
  }));

  // Fetch teachers for the coordinator dropdown
  const { data: teachers = [] } = useQuery({
    queryKey: ['users', 'teachers'],
    queryFn: () => api.get('/users?role=teacher').then(r => r.data.data?.users || r.data.data || []),
    enabled: open,
  });

  const create = useMutation({
    mutationFn: () => api.post('/trips', {
      name: form.name,
      venue: form.venue,
      tripDate: form.tripDate,
      departureTime: form.departureTime || undefined,
      returnTime: form.returnTime || undefined,
      cost: Number(form.cost),
      capacity: form.capacity ? Number(form.capacity) : undefined,
      coordinatorTeacherId: Number(form.coordinatorTeacherId), // router expects isInt()
      description: form.description || undefined,
      targetGrades: form.targetGrades,
    }),
    onSuccess: () => {
      toast.success('Trip created. Parents will be notified.');
      onSuccess?.();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not create trip.'),
  });

  const handleSubmit = () => {
    if (!form.name.trim()) return toast.error('Trip name is required.');
    if (!form.venue.trim()) return toast.error('Venue is required.');
    if (!form.tripDate) return toast.error('Trip date is required.');
    if (!form.coordinatorTeacherId) return toast.error('Please select a coordinator teacher.');
    if (form.targetGrades.length === 0) return toast.error('Choose at least one target grade.');
    create.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create new trip"
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full pb-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="gold" loading={create.isPending} onClick={handleSubmit}>Create trip</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Input
          label="Trip name"
          required
          value={form.name}
          onChange={set('name')}
          placeholder="e.g. Voortrekker Monument visit"
        />

        {/* Fixed: renamed from "Destination" / form.destination → "Venue" / form.venue */}
        <Input
          label="Venue"
          required
          value={form.venue}
          onChange={set('venue')}
          placeholder="e.g. Voortrekker Monument, Pretoria"
        />

        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Trip date" type="datetime-local" required value={form.tripDate} onChange={set('tripDate')} />
          <Input label="Registration deadline" type="datetime-local" value={form.registrationDeadline} onChange={set('registrationDeadline')} />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Departure time" type="time" value={form.departureTime} onChange={set('departureTime')} />
          <Input label="Return time" type="time" value={form.returnTime} onChange={set('returnTime')} />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <Input
            label="Cost per learner (ZAR)"
            type="number"
            min="0"
            step="0.01"
            required
            value={form.cost}
            onChange={set('cost')}
          />
          <Input
            label="Capacity"
            type="number"
            min="1"
            value={form.capacity}
            onChange={set('capacity')}
            placeholder="Optional max learners"
          />
        </div>

        {/* Fixed: field was entirely missing — backend requires coordinatorTeacherId (isInt) */}
        <div>
          <label className="label">
            Coordinator teacher <span className="text-red-500">*</span>
          </label>
          {teachers.length > 0 ? (
            <select
              className="input w-full"
              value={form.coordinatorTeacherId}
              onChange={set('coordinatorTeacherId')}
            >
              <option value="">Select a teacher…</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>
                  {t.firstName} {t.lastName}
                </option>
              ))}
            </select>
          ) : (
            /* Fallback to manual ID entry if /users?role=teacher endpoint isn't available */
            <Input
              type="number"
              value={form.coordinatorTeacherId}
              onChange={set('coordinatorTeacherId')}
              placeholder="Teacher user ID"
            />
          )}
        </div>

        <div>
          <label className="label">
            Target grades <span className="text-ink-400 font-normal">— {form.targetGrades.length} selected</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {[8, 9, 10, 11, 12].map(g => {
              const sel = form.targetGrades.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGrade(g)}
                  className={`px-4 py-2 rounded-md border text-sm transition-colors ${sel
                      ? 'bg-ink-900 text-gold-300 border-ink-900 dark:bg-gold-400 dark:text-ink-900 dark:border-gold-400'
                      : 'bg-white text-ink-900 dark:bg-ink-900 dark:text-parchment-50 border-ink-200 dark:border-ink-700 hover:border-gold-400'
                    }`}
                >
                  Grade {g}
                </button>
              );
            })}
          </div>
        </div>

        <Textarea
          label="Description"
          value={form.description}
          onChange={set('description')}
          rows={4}
          placeholder="What learners can expect, what they need to bring, etc."
        />
      </div>
    </Modal>
  );
}