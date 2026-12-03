import { ApiError, type FieldErrors } from '@/shared/api/errors';

export function mapApiFieldErrors(error: unknown): FieldErrors {
  if (error instanceof ApiError) return error.fieldErrors;
  return {};
}

export function FieldError({ errors, name }: { errors: FieldErrors; name: string }) {
  const messages = errors[name];
  if (!messages?.length) return null;
  return <p role="alert" className="mt-1 text-sm text-red-700">{messages.join(' ')}</p>;
}
