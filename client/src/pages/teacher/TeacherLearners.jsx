import { useQuery } from '@tanstack/react-query';
import { Avatar, DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Card';
import { Link } from 'react-router-dom';
import api from '@/lib/api';

export default function TeacherLearners() {
  const { data, isLoading } = useQuery({
    queryKey: ['teacher-learners'],
    queryFn: () => api.get('/learners').then(r => r.data.data?.learners || []),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Learners</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">All learners</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1">Search and view learners enrolled at Mahlasedi.</p>
      </div>
      <DataTable
        loading={isLoading}
        data={data || []}
        searchable
        searchPlaceholder="Search by name, code, grade..."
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
          { header: 'Parent', accessor: (r) => r.parent ? `${r.parent.firstName} ${r.parent.lastName}` : '—' },
          { header: '', accessor: 'id', render: (r) => (
            <Link to={`/teacher/learners/${r.id}`} className="text-xs text-gold-500 hover:text-gold-600">View</Link>
          )},
        ]}
      />
    </div>
  );
}
