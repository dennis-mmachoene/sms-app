import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Download, Plus, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { Card, EmptyState, StatusBadge, Skeleton } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { Tabs } from '@/components/ui/DataTable';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { formatZAR, formatDateTime } from '@/lib/utils';

// Values match the backend ENUM exactly.
const PAYMENT_TYPES = [
  { value: 'SCHOOL_FEES', label: 'School fees',           amount: 1500 },
  { value: 'TRIP',        label: 'School trip',           amount: 350 },
  { value: 'UNIFORM',     label: 'Uniform',               amount: 850 },
  { value: 'BOOKS',       label: 'Textbooks & supplies',  amount: 600 },
  { value: 'OTHER',       label: 'Other',                 amount: 0 },
];

const TYPE_LABEL = Object.fromEntries(PAYMENT_TYPES.map(t => [t.value, t.label]));

export default function ParentPayments() {
  const { user } = useAuth();
  const [tab, setTab] = useState('history');
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['my-payments', user?.id],
    queryFn: () => api.get(`/payments/history/${user.id}`).then(r => r.data.data?.payments || []),
    enabled: !!user?.id,
  });

  const { data: children = [] } = useQuery({
    queryKey: ['my-children'],
    queryFn: () => api.get('/learners/me/children').then(r => r.data.data),
  });

  const totalPaid = payments.filter(p => p.status === 'PAID').reduce((s,p) => s + Number(p.amount), 0);
  const outstanding = payments.filter(p => p.status === 'PENDING').reduce((s,p) => s + Number(p.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="eyebrow mb-2">Payments</p>
          <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">School payments</h1>
        </div>
        <Button variant="gold" leftIcon={<Plus size={16} />} onClick={() => setOpen(true)}>Make a payment</Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <p className="eyebrow mb-1">Total paid (lifetime)</p>
          <p className="font-display text-3xl text-success-700 dark:text-success-100 tabular">{formatZAR(totalPaid)}</p>
        </Card>
        <Card>
          <p className="eyebrow mb-1">Outstanding</p>
          <p className={`font-display text-3xl tabular ${outstanding > 0 ? 'text-danger-600 dark:text-danger-100' : 'text-ink-400'}`}>{formatZAR(outstanding)}</p>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'history', label: 'Payment history', count: payments.length },
        ]}
      />

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : payments.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Receipt size={24} />}
            title="No payments yet"
            description="Your payment history will appear here. Tap 'Make a payment' above to get started."
          />
        </Card>
      ) : (
        <Card padded={false}>
          <ul className="divide-y divide-ink-100 dark:divide-ink-700">
            {payments.map((p) => (
              <li key={p.id} className="px-6 py-4 flex items-center gap-4">
                <div className="h-10 w-10 rounded-md bg-parchment-100 dark:bg-ink-700 flex items-center justify-center text-ink-500">
                  <CreditCard size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink-900 dark:text-parchment-50">
                    {TYPE_LABEL[p.type] || p.type}
                  </p>
                  <p className="text-xs text-ink-500 dark:text-ink-300 mt-0.5 font-mono tabular">
                    {p.reference} · {formatDateTime(p.createdAt)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-base text-ink-900 dark:text-parchment-50 tabular">{formatZAR(p.amount)}</p>
                  <StatusBadge status={p.status} />
                </div>
                {p.status === 'PAID' && p.receiptPath && (
                  <a
                    href={`/uploads/${p.receiptPath.replace(/^\/?uploads\//,'')}`}
                    target="_blank" rel="noopener noreferrer"
                    className="p-2 rounded-md text-ink-500 hover:text-gold-500 hover:bg-parchment-100 dark:hover:bg-ink-700 transition-colors"
                    title="Download receipt"
                  >
                    <Download size={16} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <PaymentModal
        open={open}
        onClose={() => setOpen(false)}
        children={children}
        onSuccess={() => {
          setOpen(false);
          queryClient.invalidateQueries({ queryKey: ['my-payments'] });
        }}
      />
    </div>
  );
}

function PaymentModal({ open, onClose, children, onSuccess }) {
  const [type, setType] = useState('SCHOOL_FEES');
  const [amount, setAmount] = useState('1500');
  const [learnerId, setLearnerId] = useState('');
  const [description, setDescription] = useState('');

  const initiate = useMutation({
    mutationFn: () => api.post('/payments/initiate', {
      type,
      amount: Number(amount),
      learnerId: learnerId || undefined,
      description: description || undefined,
    }).then(r => r.data.data),
    onSuccess: () => {
      toast.success('Payment processing — you\'ll receive a receipt by email shortly.');
      onSuccess?.();
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not initiate payment.'),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Make a payment"
      subtitle="Mock gateway — for demo purposes only"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="gold" loading={initiate.isPending} onClick={() => initiate.mutate()}>Pay {formatZAR(amount || 0)}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select label="Payment type" value={type} onChange={(e) => {
          setType(e.target.value);
          const found = PAYMENT_TYPES.find(p => p.value === e.target.value);
          if (found?.amount) setAmount(String(found.amount));
        }}>
          {PAYMENT_TYPES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>
        <Input label="Amount (ZAR)" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        {children.length > 0 && (
          <Select label="For learner (optional)" value={learnerId} onChange={(e) => setLearnerId(e.target.value)}>
            <option value="">— Not learner-specific —</option>
            {children.map(c => <option key={c.id} value={c.id}>{c.firstName} {c.lastName} · {c.learnerCode}</option>)}
          </Select>
        )}
        <Input label="Reference / note (optional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. March term fees" />
      </div>
    </Modal>
  );
}
