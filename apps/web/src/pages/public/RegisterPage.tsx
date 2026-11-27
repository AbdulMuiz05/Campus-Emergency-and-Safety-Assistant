import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { registerSchema } from '@campus/shared';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Field';
import { PasswordInput } from '../../components/PasswordInput';

const schema = registerSchema
  .extend({ confirmPassword: z.string().min(1, 'Confirm your password') })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: registerUser, user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      studentId: '',
      department: '',
      phone: '',
    },
  });

  useEffect(() => {
    if (user) navigate(user.role === 'student' ? '/home' : '/admin', { replace: true });
  }, [user, navigate]);

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    const { confirmPassword: _confirm, ...payload } = values;
    try {
      const created = await registerUser(payload);
      toast.success(`Welcome to Campus Safety, ${created.name.split(' ')[0]}!`);
      navigate('/home', { replace: true });
    } catch (error) {
      setServerError(apiErrorMessage(error));
    }
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Create your student account</h1>
      <p className="mt-1.5 text-sm text-muted">Register with your university email to access safety services.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
        {serverError && (
          <div className="rounded-xl border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger-700" role="alert">
            {serverError}
          </div>
        )}

        <Input
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Areena Malik"
          error={errors.name?.message}
          required
          {...register('name')}
        />
        <Input
          label="University email"
          type="email"
          autoComplete="email"
          placeholder="you@campus.edu"
          hint="Use the email address issued by your university."
          error={errors.email?.message}
          required
          {...register('email')}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordInput
            label="Password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            error={errors.password?.message}
            required
            {...register('password')}
          />
          <PasswordInput
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Re-enter password"
            error={errors.confirmPassword?.message}
            required
            {...register('confirmPassword')}
          />
        </div>
        <p className="-mt-1 text-xs text-muted">Use at least 8 characters, including a letter and a number.</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Student ID" optional placeholder="e.g. STU-2024-118" error={errors.studentId?.message} {...register('studentId')} />
          <Input label="Department" optional placeholder="e.g. Computer Science" error={errors.department?.message} {...register('department')} />
        </div>
        <Input
          label="Phone number"
          type="tel"
          optional
          autoComplete="tel"
          placeholder="e.g. +92 300 1234567"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting}
          iconRight={<ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />}
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
