import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Logo } from '@/components/shared/Logo';

export function ProtectedRoute({ children, allow }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-parchment-100 dark:bg-ink-900">
        <div className="animate-pulse-soft">
          <Logo size={48} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  if (allow && !allow.includes(user.role)) {
    // Send to home for that user's role
    const home = user.role === 'parent' ? '/parent' : user.role === 'teacher' ? '/teacher' : '/admin';
    return <Navigate to={home} replace />;
  }

  return children;
}
