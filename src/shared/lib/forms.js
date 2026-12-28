import { z } from 'zod';

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The words under a field when its schema gives none: same sentences as the API (backend shared/errors/validationMessages.js). */
export function plainMessage(issue, context) {
  const empty = context.data === undefined || context.data === null || context.data === '';
  const { code, type, minimum, maximum, inclusive } = issue;
  if (code === 'invalid_type') return empty ? 'This is required' : { number: 'Enter a number', nan: 'Enter a number', integer: 'Enter a whole number', date: 'Enter a date' }[issue.expected] ?? 'This value is not valid';
  if (code === 'too_small') {
    if (type === 'string') return minimum <= 1 ? 'This is required' : `Write at least ${count(minimum, 'character')}`;
    if (type === 'array') return `Choose at least ${minimum}`;
    return inclusive ? `Must be ${minimum} or more` : `Must be more than ${minimum}`;
  }
  if (code === 'too_big') {
    if (type === 'string') return `Use ${count(maximum, 'character')} or fewer`;
    if (type === 'array') return `Choose ${maximum} or fewer`;
    return inclusive ? `Must be ${maximum} or less` : `Must be less than ${maximum}`;
  }
  if (code === 'invalid_string') return empty ? 'This is required' : { email: 'Enter an email such as name@example.com', url: 'Enter a full link that starts with https://' }[issue.validation] ?? 'This is not in the right form';
  if (code === 'invalid_enum_value' || code === 'invalid_literal') return empty ? 'Choose one' : 'Choose one from the list';
  if (code === 'invalid_date') return 'Enter a date';
  return context.defaultError;
}
z.setErrorMap((issue, context) => ({ message: plainMessage(issue, context) }));

/** Minimal zod → react-hook-form resolver (keeps us free of extra dependencies). */
export function zodResolver(schema) {
  return async (values) => {
    const result = await schema.safeParseAsync(values);
    if (result.success) return { values: result.data, errors: {} };
    // Errors are NESTED like react-hook-form's own state (errors.personal.fullName), so nested and array fields show their messages.
    const errors = {};
    for (const issue of result.error.issues) {
      if (issue.path.length === 0) continue;
      let node = errors;
      issue.path.forEach((key, index) => {
        if (index === issue.path.length - 1) { node[key] ??= { type: issue.code, message: issue.message }; return; }
        node[key] ??= typeof issue.path[index + 1] === 'number' ? [] : {};
        node = node[key];
      });
    }
    return { values: {}, errors };
  };
}

/** Maps a 422 ApiError's field errors onto react-hook-form fields. Returns true if any were applied. */
export function applyServerErrors(error, setError) {
  const fieldErrors = error?.errors ?? [];
  fieldErrors.forEach((fieldError) => fieldError.path && setError(fieldError.path, { type: 'server', message: fieldError.message }));
  return fieldErrors.some((fieldError) => fieldError.path);
}
