import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Power, UserCog, Crown } from 'lucide-react';
import { toast } from 'sonner';
import { Card, EmptyState, Skeleton, Badge } from '@/components/ui/Card';
import { Tabs, Avatar } from '@/components/ui/DataTable';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';

export default function AdminUsers() {
  const [tab, setTab] = useState('parent');
  const [createOpen, setCreateOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users', tab],
    queryFn: () => api.get(`/users?role=${tab}`).then(r => r.data.data?.users || []),
  });

  const toggle = useMutation({
    mutationFn: (u) => api.patch(`/users/${u.id}`, { isActive: !u.isActive }),
    onSuccess: () => {
      toast.success('User updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not update user.'),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="eyebrow mb-2">Users</p>
          <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">User management</h1>
        </div>
        {tab === 'teacher' && (
          <Button variant="gold" leftIcon={<Plus size={16} />} onClick={() => setCreateOpen(true)}>Add teacher</Button>
        )}
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'parent', label: 'Parents', icon: <UserCog size={14} /> },
        { value: 'teacher', label: 'Teachers', icon: <UserCog size={14} /> },
        { value: 'admin', label: 'Admins', icon: <UserCog size={14} /> },
      ]} />

      {isLoading ? <Skeleton className="h-64" /> : users.length === 0 ? (
        <Card><EmptyState title="No users in this group" /></Card>
      ) : (
        <Card padded={false}>
          <ul className="divide-y divide-ink-100 dark:divide-ink-700">
            {users.map((u) => (
              <li key={u.id} className="px-6 py-4 flex items-center gap-4">
                <Avatar name={`${u.firstName} ${u.lastName}`} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-ink-900 dark:text-parchment-50">{u.firstName} {u.lastName}</p>
                    {u.isPrincipal && (
                      <Badge variant="gold" className="inline-flex items-center gap-1">
                        <Crown size={11} /> Principal
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-ink-500 dark:text-ink-300 truncate">{u.email}{u.phone && ` · ${u.phone}`}</p>
                </div>
                <Badge variant={u.isActive ? 'success' : 'neutral'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                <span className="text-xs text-ink-400 hidden sm:inline">Joined {formatDate(u.createdAt)}</span>
                <Button variant="ghost" size="sm" leftIcon={<Power size={14} />} onClick={() => toggle.mutate(u)} disabled={u.isPrincipal && u.isActive}>
                  {u.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <CreateTeacherModal open={createOpen} onClose={() => setCreateOpen(false)} onSuccess={() => {
        setCreateOpen(false);
        queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      }} />
    </div>
  );
}

function CreateTeacherModal({ open, onClose, onSuccess }) {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: 'Password@123', phone: '', staffNumber: '', qualifications: '' });
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const create = useMutation({
    mutationFn: () => api.post('/users', { ...form, role: 'teacher' }),
    onSuccess: () => { toast.success('Teacher account created.'); onSuccess?.(); },
    onError: (err) => toast.error(err?.response?.data?.message || 'Could not create teacher.'),
  });

  return (
    <Modal open={open} onClose={onClose} title="Add a teacher" subtitle="They'll receive their login credentials by email."
      footer={
        <div className="flex items-center justify-between w-full pb-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="gold" loading={create.isPending} onClick={() => create.mutate()}>Create teacher</Button>
        </div>
      }>
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="First name" required value={form.firstName} onChange={set('firstName')} />
          <Input label="Last name" required value={form.lastName} onChange={set('lastName')} />
        </div>
        <Input label="Email" type="email" required value={form.email} onChange={set('email')} />
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Phone" value={form.phone} onChange={set('phone')} />
          <Input label="Staff number" value={form.staffNumber} onChange={set('staffNumber')} placeholder="MHS-T-####" />
        </div>
        <Input label="Qualifications" value={form.qualifications} onChange={set('qualifications')} placeholder="e.g. BEd (UNISA)" />
        <Input label="Initial password" required value={form.password} onChange={set('password')} hint="Teacher will be prompted to change on first login" />
      </div>
    </Modal>
  );
}
