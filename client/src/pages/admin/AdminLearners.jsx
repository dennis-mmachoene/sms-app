import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Avatar, DataTable } from '@/components/ui/DataTable';
import { Badge, StatusBadge } from '@/components/ui/Card';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';

export default function AdminLearners() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-learners'],
    queryFn: () => api.get('/learners?limit=500').then(r => r.data.data?.learners || []),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Learners</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Learner registry</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">All enrolled, graduated, and transferred learners.</p>
      </div>
      <DataTable
        loading={isLoading}
        data={data || []}
        searchable
        searchPlaceholder="Search by name, code, ID number..."
        rowKey="id"
        columns={[
          {
            header: 'Learner', accessor: (r) => `${r.firstName} ${r.lastName}`, sortable: true,
            render: (r) => (
              <div className="flex items-center gap-3">
                <Avatar name={`${r.firstName} ${r.lastName}`} size="sm" />
                <div>
                  <p className="font-medium text-ink-900 dark:text-parchment-50">{r.firstName} {r.lastName}</p>
                  <p className="text-xs text-ink-400 font-mono tabular">{r.learnerCode}</p>
                </div>
              </div>
            ),
          },
          { header: 'Grade', accessor: 'grade', sortable: true, render: (r) => <Badge>Grade {r.grade}</Badge> },
          { header: 'Class', accessor: (r) => r.classroom?.name, render: (r) => r.classroom?.name || '—' },
          { header: 'Stream', accessor: 'careerStream', render: (r) => r.careerStream ? <Badge variant="gold">{r.careerStream}</Badge> : '—' },
          { header: 'Status', accessor: 'status', render: (r) => <StatusBadge status={r.status} /> },
          { header: 'Enrolled', accessor: 'enrolmentDate', render: (r) => formatDate(r.enrolmentDate) },
          { header: '', accessor: 'id', render: (r) => <Link to={`/admin/learners/${r.id}`} className="text-xs text-gold-500 hover:text-gold-600">View</Link> },
        ]}
      />
    </div>
  );
}
