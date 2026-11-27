import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { SuccessScreenState } from '../lib/types';
import { SuccessScreen } from '../components/SuccessScreen';
import { Logo } from '../components/brand/Logo';

export function SuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const state = location.state as SuccessScreenState | null;

  useEffect(() => {
    if (!state) {
      navigate(user?.role === 'student' ? '/home' : '/admin', { replace: true });
    }
  }, [state, navigate, user?.role]);

  if (!state) return null;

  const homeTo = state.homeTo || (user?.role === 'student' ? '/home' : '/admin');

  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex max-w-content items-center justify-between px-4 py-5 sm:px-6">
        <Logo to={homeTo} />
        <span className="text-xs text-muted">Campus Safety</span>
      </header>
      <main className="mx-auto w-full max-w-content px-4 pb-16 pt-2 sm:px-6">
        <SuccessScreen state={{ ...state, homeTo }} />
      </main>
    </div>
  );
}
