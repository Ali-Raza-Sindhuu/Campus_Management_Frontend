import { useCallback, useState } from 'react';

export type ApiFieldErrors = Record<string, string>;

function errorField(issue: unknown): { name: string; message: string } | null {
  if (!issue || typeof issue !== 'object') return null;
  const item = issue as Record<string, unknown>;
  const message = typeof item.message === 'string' ? item.message : '';
  const path = item.path;
  const field = typeof item.field === 'string' ? item.field : '';
  const name = Array.isArray(path)
    ? path.filter((part): part is string | number => typeof part === 'string' || typeof part === 'number').join('.')
    : typeof path === 'string'
      ? path
      : field;
  return name && message ? { name, message } : null;
}

export function useApiFieldErrors() {
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});

  const setApiErrors = useCallback((errors: unknown) => {
    if (!Array.isArray(errors)) return;
    const mapped: ApiFieldErrors = {};
    for (const issue of errors) {
      const field = errorField(issue);
      if (field) mapped[field.name] = field.message;
    }
    setFieldErrors(mapped);
  }, []);

  const setFieldError = useCallback((name: string, message: string) => {
    setFieldErrors((current) => ({ ...current, [name]: message }));
  }, []);

  const clearFieldError = useCallback((name: string) => {
    setFieldErrors((current) => {
      if (!(name in current)) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }, []);

  const clearAllFieldErrors = useCallback(() => setFieldErrors({}), []);

  return { fieldErrors, setApiErrors, setFieldError, clearFieldError, clearAllFieldErrors };
}
