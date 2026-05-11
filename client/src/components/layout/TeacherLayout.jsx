import { LayoutDashboard, Users, FileEdit, MessageSquare, Bus, BarChart3 } from 'lucide-react';
import { StaffLayout } from './StaffLayout';

const TEACHER_NAV = [
  { to: '/teacher',          label: 'Dashboard',     icon: LayoutDashboard, end: true },
  { to: '/teacher/learners', label: 'Learners',      icon: Users },
  { to: '/teacher/marks',    label: 'Enter Marks',   icon: FileEdit },
  { to: '/teacher/meetings', label: 'Meetings',      icon: MessageSquare },
  { to: '/teacher/trips',    label: 'Trips',         icon: Bus },
  { to: '/teacher/reports',  label: 'Reports',       icon: BarChart3 },
];

export function TeacherLayout() {
  return <StaffLayout navItems={TEACHER_NAV} roleLabel="Teacher" homePath="/teacher" />;
}
