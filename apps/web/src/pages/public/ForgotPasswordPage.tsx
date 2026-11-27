import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@campus/shared';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { authApi, apiErrorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setServerError(null);
    try {
      const response = await authApi.forgotPassword(values.email);
      setDevToken(response.data.devResetToken ?? null);
      setSent(true);
    } catch (error) {
      setServerError(apiErrorMessage(error));
    }
  };

  if (sent) {
    return (
      <div className="animate-fade-in text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-50">
          <MailCheck className="h-8 w-8 text-success" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink">Check your inbox</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          If an account exists for <span className="font-medium text-ink">{getValues('email')}</span>, we have sent a
          password reset link. The link expires in one hour.
        </p>

        {devToken && (
          <div className="mt-5 rounded-xl border border-warning/20 bg-warning-50 px-4 py-3 text-left text-sm text-warning-700">
            <p className="font-semibold">Development mode</p>
            <p className="mt-1 text-xs">Email delivery is not configured, so use this direct reset link:</p>
            <Link
              to={`/reset-password?token=${encodeURIComponent(devToken)}`}
              className="mt-2 inline-block break-all font-medium underline"
            >
              Continue to reset password
            </Link>
          </div>
        )}

        <div className="mt-6 space-y-2">
          <Link
            to="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-line bg-surface text-sm font-medium text-ink hover:bg-canvas"
          >
            Back to sign in
          </Link>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <Link to="/login" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        Back to sign in
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Reset your password</h1>
      <p className="mt-1.5 text-sm text-muted">Enter your university email and we will send you a reset link.</p>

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
        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          {isSubmitting ? 'Sending link...' : 'Send reset link'}
        </Button>
      </form>
    </div>
  );
}
