/** Minimal zod → react-hook-form resolver (keeps us free of extra dependencies). */
export function zodResolver(schema) {
  return async (values) => {
    const result = await schema.safeParseAsync(values);
    if (result.success) return { values: result.data, errors: {} };
    const errors = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join('.');
      if (!errors[path]) errors[path] = { type: issue.code, message: issue.message };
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
