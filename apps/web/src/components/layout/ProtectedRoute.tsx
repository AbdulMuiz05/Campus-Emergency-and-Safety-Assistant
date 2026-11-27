import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '@campus/shared';
import { useAuth } from '../../context/AuthContext';
import { LoadingBlock } from '../ui/States';

export function ProtectedRoute({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <LoadingBlock label="Checking your session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'student' ? '/home' : '/admin'} replace />;
  }

  return <>{children}</>;
}

export function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingBlock label="Loading..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'student' ? '/home' : '/admin'} replace />;
}
