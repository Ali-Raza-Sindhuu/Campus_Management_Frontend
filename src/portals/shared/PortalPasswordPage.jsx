import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useChangePassword, useLogout, useMe } from '@/features/identity/queries';
import { TwoStep } from '@/features/identity/components/TwoStep';
import { PasswordStrength } from '@/features/identity/components/PasswordStrength';
import { passwordSchema } from '@/features/identity/password';
import { Button, ErrorState, Field, Input } from '@/shared/ui';
import { BrandLoader } from '@/shared/ui/Loader';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { PortalAuthLayout } from './PortalAuth';

const FIELDS = [['currentPassword', 'Current password', 'current-password'], ['newPassword', 'New password', 'new-password'], ['confirmPassword', 'Repeat the new password', 'new-password']];

/** S-20 — change the own password. A first sign-in comes here and stays in its own portal until the password is changed. */
export function PortalPasswordPage({ portal, image }) {
  useDocumentTitle('Change password');
  const me = useMe();
  const navigate = useNavigate();
  const change = useChangePassword();
  const logout = useLogout();
  const { register, handleSubmit, setError, watch, formState: { errors } } = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });
  if (me.isPending) return <BrandLoader label="Northbridge University" />;
  if (me.isError) return me.error.status === 401 ? <Navigate to={`/${portal}/login`} replace /> : <div className="p-8"><ErrorState error={me.error} onRetry={me.refetch} /></div>;
  if (!me.data.portals.includes(portal)) return <Navigate to={`/${portal}/login?denied=1`} replace />;
  const forced = me.data.user.mustChangePassword;
  const submit = ({ currentPassword, newPassword }) => change.mutate({ currentPassword, newPassword }, {
    onSuccess: () => { toast.success('Password changed'); navigate(`/${portal}`, { replace: true }); },
    onError: (error) => { if (!applyServerErrors(error, setError)) toast.error(error.message); },
  });
  return (
    <PortalAuthLayout portal={portal} image={image}>
      <h1 className="text-[30px] font-semibold tracking-tight">{forced ? 'Choose your own password' : 'Password and sign-in'}</h1>
      <p className="mt-2 text-[15px] text-ink-500">{forced ? 'You signed in with a temporary password. Replace it to open your portal.' : 'You stay signed in on this device.'}</p>
      <form className="mt-7 space-y-5" onSubmit={handleSubmit(submit)} noValidate>
        {FIELDS.map(([name, label, autoComplete]) => (
          <div key={name} className="space-y-3">
            <Field label={label} error={errors[name]?.message}>{(field) => <Input id={field.id} type="password" autoComplete={autoComplete} invalid={field.invalid} aria-describedby={field.describedBy} {...register(name)} />}</Field>
            {name === 'newPassword' && <PasswordStrength value={watch('newPassword')} />}
          </div>
        ))}
        <Button type="submit" className="w-full" loading={change.isPending}>Change password</Button>
        {forced
          ? <button type="button" onClick={() => logout.mutate(undefined, { onSettled: () => navigate(`/${portal}/login`, { replace: true }) })} className="w-full text-center text-sm font-medium text-ink-500 hover:text-ink-900">Sign out instead</button>
          : <Link to={`/${portal}`} className="block text-center text-sm font-medium text-ink-500 hover:text-ink-900">Cancel</Link>}
      </form>
      {!forced && <section className="mt-8 border-t border-ink-200 pt-6"><h2 className="mb-3 text-[17px] font-semibold">Two-step sign-in</h2><TwoStep /></section>}
    </PortalAuthLayout>
  );
}
