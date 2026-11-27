import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isOnboardingComplete } from '../../lib/storage';
import { Spinner } from '../../components/ui/States';

export function SplashPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [minimumElapsed, setMinimumElapsed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMinimumElapsed(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (loading || !minimumElapsed) return;
    if (!isOnboardingComplete()) {
      navigate('/onboarding', { replace: true });
    } else if (user) {
      navigate(user.role === 'student' ? '/home' : '/admin', { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  }, [loading, minimumElapsed, user, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-700 px-6 text-center text-white">
      <span className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10 shadow-float">
        <ShieldCheck className="h-11 w-11" aria-hidden />
        <span className="absolute -right-1 -top-1 h-4 w-4 rounded-full border-[3px] border-brand-700 bg-teal-400" aria-hidden />
      </span>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight">Campus Safety</h1>
      <p className="mt-1 text-sm text-white/70">Emergency & Safety Assistant</p>
      <div className="mt-10 flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs text-white/80">
        <Spinner className="h-4 w-4 border-white/30 border-t-white" label="Starting" />
        Preparing your campus safety tools...
      </div>
    </div>
  );
}
