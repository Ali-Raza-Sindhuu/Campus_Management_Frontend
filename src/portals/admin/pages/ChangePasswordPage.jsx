import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';
import { useChangePassword, useLogout, useMe } from '@/features/identity/queries';
import { Button, Field, Input, Skeleton } from '@/shared/ui';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AuthLayout, PasswordStrength } from '../components/AuthLayout';

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(10, 'Use at least 10 characters').regex(/[A-Z]/, 'Add an uppercase letter').regex(/[a-z]/, 'Add a lowercase letter').regex(/\d/, 'Add a number'),
  confirmPassword: z.string(),
}).refine((values) => values.newPassword === values.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

/** Forced first-sign-in password change — docs/01 §3.3, docs/12 P-11. */
export default function ChangePasswordPage() {
  useDocumentTitle('Change password · Admin');
  const me = useMe();
  const navigate = useNavigate();
  const change = useChangePassword();
  const logout = useLogout();
  const { register, handleSubmit, setError, watch, formState: { errors } } = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });

  if (me.isPending) return <AuthLayout><Skeleton className="h-80" /></AuthLayout>;
  if (me.isError) return <Navigate to="/admin/login" replace />;
  if (!me.data.user.mustChangePassword && !change.isPending) return <Navigate to="/admin" replace />;

  const onSubmit = ({ currentPassword, newPassword }) => change.mutate({ currentPassword, newPassword }, {
    onSuccess: () => { toast.success('Password updated'); navigate('/admin', { replace: true }); },
    onError: (error) => { if (!applyServerErrors(error, setError)) toast.error(error.message); },
  });

  return (
    <AuthLayout>
      <span className="flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><KeyRound className="size-6" aria-hidden="true" /></span>
      <h1 className="mt-5 text-[28px] font-extrabold tracking-tight">Set a new password</h1>
      <p className="mt-2 text-[15px] text-ink-500">For your security, replace the temporary password before continuing.</p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
        <Field label="Current password" error={errors.currentPassword?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="password" autoComplete="current-password" className="h-12" {...register('currentPassword')} />}</Field>
        <Field label="New password" error={errors.newPassword?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="password" autoComplete="new-password" className="h-12" {...register('newPassword')} />}</Field>
        <PasswordStrength value={watch('newPassword')} />
        <Field label="Confirm new password" error={errors.confirmPassword?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="password" autoComplete="new-password" className="h-12" {...register('confirmPassword')} />}</Field>
        <Button type="submit" size="lg" className="h-12 w-full" loading={change.isPending}>Update password</Button>
        <button type="button" onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/admin/login', { replace: true }) })} className="w-full text-center text-sm font-medium text-ink-500 hover:text-ink-800">Sign out instead</button>
      </form>
    </AuthLayout>
  );
}
