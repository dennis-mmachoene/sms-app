import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, CreditCard, BarChart3, Bus, ArrowRight, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import api from '@/lib/api';

export default function AdminReports() {
  // Each card has a `to` pointing at a real page, plus a `kind` driving the
  // /reports/{kind}/export Excel download.
  //   payments  → /admin/payments        (existing financial page)
  //   academic  → /admin/reports/academic (routes to TeacherReports)
  //   enrolment → /admin/learners        (the enrolment register IS the dashboard)
  //   trips     → /admin/trips           (existing trip management page)
  const items = [
    { to: '/admin/payments',         kind: 'payments',  filename: 'payments.xlsx',  icon: CreditCard,    title: 'Financial report', desc: 'Revenue, outstanding, monthly trends.' },
    { to: '/admin/reports/academic', kind: 'academic',  filename: 'academic.xlsx',  icon: BarChart3,     title: 'Academic report',  desc: 'School-wide subject averages and at-risk learners.' },
    { to: '/admin/learners',         kind: 'enrolment', filename: 'enrolment.xlsx', icon: GraduationCap, title: 'Enrolment report', desc: 'Headcount by grade, gender, and stream.' },
    { to: '/admin/trips',            kind: 'trips',     filename: 'trips.xlsx',     icon: Bus,           title: 'Trip report',      desc: 'Consent, payment, and attendance per trip.' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Reports</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">School reports</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-1 text-pretty">
          Open a dashboard to explore, or download the Excel export to share with the SGB, the principal, or the Department of Basic Education.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {items.map((it) => <ReportCard key={it.kind} item={it} />)}
      </div>
    </div>
  );
}

function ReportCard({ item }) {
  const Icon = item.icon;
  const [downloading, setDownloading] = useState(false);

  async function downloadXlsx() {
    setDownloading(true);
    try {
      const res = await api.get(`/reports/${item.kind}/export`, { responseType: 'blob' });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.filename;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not export report.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card className="hover:shadow-card-hover transition-all flex flex-col">
      <div className="h-10 w-10 rounded-lg bg-gold-50 dark:bg-gold-400/15 text-gold-500 flex items-center justify-center mb-4">
        <Icon size={18} />
      </div>
      <h3 className="font-display text-lg text-ink-900 dark:text-parchment-50 mb-1">{item.title}</h3>
      <p className="text-sm text-ink-500 dark:text-ink-300 text-pretty">{item.desc}</p>
      <div className="mt-5 flex items-center gap-2 flex-wrap">
        <Button
          variant="outline" size="sm"
          leftIcon={<FileSpreadsheet size={14} />}
          loading={downloading}
          onClick={downloadXlsx}
        >
          Excel export
        </Button>
        <Link
          to={item.to}
          className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-ink-700 dark:text-parchment-200 hover:text-gold-500 transition-colors"
        >
          Open dashboard <ArrowRight size={14} />
        </Link>
      </div>
    </Card>
  );
}