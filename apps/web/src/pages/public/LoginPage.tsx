import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DEMO_ACCOUNTS, loginSchema, type LoginInput } from '@campus/shared';
import { ArrowRight, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';
import { PasswordInput } from '../../components/PasswordInput';
import { Checkbox } from '../../components/ui/Controls';

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  useEffect(() => {
    if (user) navigate(user.role === 'student' ? '/home' : '/admin', { replace: true });
  }, [user, navigate]);

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      const signedIn = await login(values.email, values.password, values.remember);
      toast.success(`Welcome back, ${signedIn.name.split(' ')[0]}.`);
      const from = (location.state as { from?: string } | null)?.from;
      const fallback = signedIn.role === 'student' ? '/home' : '/admin';
      navigate(from && from !== '/login' ? from : fallback, { replace: true });
    } catch (error) {
      setServerError(apiErrorMessage(error));
    }
  };

  const useDemo = (email: string, password: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
    setServerError(null);
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Welcome back</h1>
      <p className="mt-1.5 text-sm text-muted">Sign in to access campus emergency and safety services.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
        {serverError && (
          <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
            {serverError}
          </div>
        )}

        <Input
          label="University email"
          type="email"
          autoComplete="email"
          placeholder="you@campus.edu"
          error={errors.email?.message}
          required
          {...register('email')}
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          required
          {...register('password')}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Checkbox label="Keep me signed in" {...register('remember')} />
          <Link to="/forgot-password" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting}
          iconRight={<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />}
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        Don't have an account?{' '}
        <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
          Create account
        </Link>
      </p>

      <section className="mt-8 rounded-2xl border border-line bg-surface p-4" aria-label="Demo accounts">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Info className="h-4 w-4 text-teal-600" aria-hidden />
          Demo accounts
        </div>
        <p className="mt-1 text-xs text-muted">Select an account to fill the form, then sign in.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => useDemo(account.email, account.password)}
              className="rounded-xl border border-line bg-canvas/60 px-3 py-2 text-left transition hover:border-brand-200 hover:bg-brand-50/40"
            >
              <span className="block text-xs font-semibold text-ink">{account.role}</span>
              <span className="block truncate text-[11px] text-muted">{account.email}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
