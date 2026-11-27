import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPasswordSchema } from '@campus/shared';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { authApi, apiErrorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { PasswordInput } from '../../components/PasswordInput';

const schema = resetPasswordSchema
  .extend({ confirmPassword: z.string().min(1, 'Confirm your new password') })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type FormValues = z.infer<typeof schema>;

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { token, password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await authApi.resetPassword(token, values.password);
      setDone(true);
    } catch (error) {
      setServerError(apiErrorMessage(error));
    }
  };

  if (!token) {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Invalid reset link</h1>
        <p className="mt-2 text-sm text-muted">
          This link is missing its reset token. Request a new password reset email.
        </p>
        <Link
          to="/forgot-password"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-medium text-white hover:bg-brand-700"
        >
          Request new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="animate-fade-in text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-50">
          <CheckCircle2 className="h-8 w-8 text-success" aria-hidden />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink">Password updated</h1>
        <p className="mt-2 text-sm text-muted">Your password has been reset. Sign in with your new password.</p>
        <Link
          to="/login"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-brand-600 px-5 text-sm font-medium text-white hover:bg-brand-700"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Choose a new password</h1>
      <p className="mt-1.5 text-sm text-muted">Use at least 8 characters, including a letter and a number.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
        {serverError && (
          <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
            {serverError}
          </div>
        )}
        <PasswordInput
          label="New password"
          autoComplete="new-password"
          error={errors.password?.message}
          required
          {...register('password')}
        />
        <PasswordInput
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          required
          {...register('confirmPassword')}
        />
        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          {isSubmitting ? 'Updating password...' : 'Update password'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
