import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MapPin, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, StatusBadge, Skeleton, EmptyState } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { FileUpload } from '@/components/ui/FileUpload';
import { Input, Textarea, Select } from '@/components/ui/Input';
import api from '@/lib/api';
import { formatDate, formatZAR } from '@/lib/utils';

export default function TripDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [consentOpen, setConsentOpen] = useState(false);
  const [selectedLearner, setSelectedLearner] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['trip', id],
    queryFn: () => api.get(`/trips/${id}`).then(r => r.data.data),
  });

  const { data: myChildren = [] } = useQuery({
    queryKey: ['my-children'],
    queryFn: () => api.get('/learners/me/children').then(r => r.data.data),
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (!data) return <EmptyState title="Trip not found" />;

  const trip = data.trip || data;
  const myChildrenInTrip = (data.learners || []).filter(l => myChildren.some(c => c.id === l.id));

  return (
    <div className="space-y-6 max-w-3xl">
      <Link to="/parent/trips" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900 dark:hover:text-parchment-50">
        <ArrowLeft size={14} /> Back to trips
      </Link>

      <Card>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="eyebrow mb-1">Trip</p>
            <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">{trip.name}</h1>
          </div>
          <StatusBadge status={trip.status} />
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-ink-500 dark:text-ink-300 mb-4">
          <span className="inline-flex items-center gap-1.5"><MapPin size={14} /> {trip.destination}</span>
          <span className="inline-flex items-center gap-1.5"><Calendar size={14} /> {formatDate(trip.tripDate)}</span>
          <span className="font-mono tabular">{formatZAR(trip.cost)}</span>
        </div>
        {trip.description && <p className="text-sm text-ink-700 dark:text-parchment-200 text-pretty leading-relaxed">{trip.description}</p>}
      </Card>

      <div>
        <p className="eyebrow mb-3">Your children on this trip</p>
        {myChildrenInTrip.length === 0 ? (
          <Card><EmptyState title="None of your children are listed" description="If this seems wrong, please contact the school administration." /></Card>
        ) : (
          <ul className="space-y-3">
            {myChildrenInTrip.map((l) => {
              const consentDone = !!l.tripStatus?.consentSubmitted;
              const paymentDone = !!l.tripStatus?.paymentMade;
              return (
                <li key={l.id} className="card">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <p className="font-medium text-ink-900 dark:text-parchment-50">{l.firstName} {l.lastName}</p>
                      <p className="text-xs text-ink-500 dark:text-ink-300 font-mono tabular mt-0.5">{l.learnerCode}</p>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 mt-3 text-sm">
                    <div className={`px-3 py-2.5 rounded-lg border ${consentDone ? 'border-success-200 bg-success-50 dark:bg-success-700/15 dark:border-success-700/40 text-success-700 dark:text-success-100' : 'border-warning-200 bg-warning-50 dark:bg-warning-500/10 dark:border-warning-500/30 text-warning-700 dark:text-warning-100'}`}>
                      <p className="text-xs font-medium uppercase tracking-eyebrow opacity-70 mb-1">Consent</p>
                      <p className="font-medium inline-flex items-center gap-1.5">
                        {consentDone ? <><CheckCircle2 size={14} /> Submitted</> : <><AlertCircle size={14} /> Required</>}
                      </p>
                    </div>
                    <div className={`px-3 py-2.5 rounded-lg border ${paymentDone ? 'border-success-200 bg-success-50 dark:bg-success-700/15 dark:border-success-700/40 text-success-700 dark:text-success-100' : 'border-warning-200 bg-warning-50 dark:bg-warning-500/10 dark:border-warning-500/30 text-warning-700 dark:text-warning-100'}`}>
                      <p className="text-xs font-medium uppercase tracking-eyebrow opacity-70 mb-1">Payment</p>
                      <p className="font-medium inline-flex items-center gap-1.5">
                        {paymentDone ? <><CheckCircle2 size={14} /> {formatZAR(trip.cost)}</> : <><AlertCircle size={14} /> Outstanding</>}
                      </p>
                    </div>
                  </div>
                  {!consentDone && trip.status === 'OPEN' && (
                    <div className="mt-3 pt-3 border-t border-ink-100 dark:border-ink-700">
                      <Button variant="primary" onClick={() => { setSelectedLearner(l); setConsentOpen(true); }}>
                        Submit consent
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConsentModal
        open={consentOpen}
        onClose={() => setConsentOpen(false)}
        tripId={trip.id}
        learner={selectedLearner}
        onSuccess={() => {
          setConsentOpen(false);
          queryClient.invalidateQueries({ queryKey: ['trip', id] });
        }}
      />
    </div>
  );
}

function ConsentModal({ open, onClose, tripId, learner, onSuccess }) {
  const [file, setFile] = useState(null);
  const [contact, setContact] = useState('');
  const [allergies, setAllergies] = useState('');

  const submit = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      if (file) fd.append('signedConsent', file);
      fd.append('learnerId', learner.id);
      fd.append('emergencyContact', contact);
      if (allergies) fd.append('allergies', allergies);
      const r = await api.post(`/trips/${tripId}/consent`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      return r.data;
    },
    onSuccess: () => { toast.success('Consent submitted.'); onSuccess?.(); },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not submit consent.'),
  });

  return (
    <Modal open={open} onClose={onClose} title="Trip consent" subtitle={learner ? `For ${learner.firstName} ${learner.lastName}` : ''}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={submit.isPending} onClick={() => {
            if (!file) return toast.error('Please upload a signed consent form.');
            if (!contact) return toast.error('Emergency contact is required.');
            submit.mutate();
          }}>Submit consent</Button>
        </>
      }
    >
      <div className="space-y-4">
        <FileUpload label="Signed consent form" required value={file} onChange={setFile} />
        <Input label="Emergency contact (name + phone)" required value={contact} onChange={(e) => setContact(e.target.value)} placeholder="e.g. Maria Mokoena, 082 123 4567" />
        <Textarea label="Allergies / medical notes (optional)" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="Anything supervisors should know" rows={3} />
      </div>
    </Modal>
  );
}
