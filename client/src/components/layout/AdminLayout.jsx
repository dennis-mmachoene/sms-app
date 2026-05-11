import { LayoutDashboard, ClipboardCheck, Users, UserCog, Bus, CreditCard, BarChart3, Building2 } from 'lucide-react';
import { StaffLayout } from './StaffLayout';

const ADMIN_NAV = [
  { to: '/admin',              label: 'Dashboard',          icon: LayoutDashboard, end: true },
  { to: '/admin/applications', label: 'Applications',       icon: ClipboardCheck },
  { to: '/admin/learners',     label: 'Learners',           icon: Users },
  { to: '/admin/classes',      label: 'Classes',            icon: Building2 },
  { to: '/admin/users',        label: 'Users',              icon: UserCog },
  { to: '/admin/trips',        label: 'Trips',              icon: Bus },
  { to: '/admin/payments',     label: 'Payments',           icon: CreditCard },
  { to: '/admin/reports',      label: 'Reports',            icon: BarChart3 },
];

export function AdminLayout() {
  return <StaffLayout navItems={ADMIN_NAV} roleLabel="Administrator" homePath="/admin" />;
}
