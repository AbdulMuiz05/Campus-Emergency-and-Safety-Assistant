import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/brand/Logo';

export function NotFoundPage() {
  const { user } = useAuth();
  const homeTo = user ? (user.role === 'student' ? '/home' : '/admin') : '/login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <Logo />
      <span className="mt-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Compass className="h-8 w-8" aria-hidden />
      </span>
      <p className="mt-5 text-sm font-semibold uppercase tracking-wide text-teal-600">404</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">This page could not be found</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The link may be broken or the page may have moved. Use the button below to get back to safety.
      </p>
      <Link
        to={homeTo}
        className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-[15px] font-medium text-white transition hover:bg-brand-700"
      >
        {user ? 'Back to dashboard' : 'Go to sign in'}
      </Link>
      <p className="mt-6 text-xs text-muted">If you are in immediate danger, call campus security or local emergency services.</p>
    </div>
  );
}
