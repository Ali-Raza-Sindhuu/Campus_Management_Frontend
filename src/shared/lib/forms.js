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
