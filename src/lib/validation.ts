import { z } from 'zod';

export const passwordPolicyMessage = 'Use at least 6 characters, including one uppercase letter (A-Z) and one special character (@, #, $, !, %, or &).';
export const passwordSchema = z.string().min(6, passwordPolicyMessage).regex(/[A-Z]/, passwordPolicyMessage).regex(/[^A-Za-z0-9\s]/, passwordPolicyMessage);

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(100),
  email: z.string().trim().email('Enter a valid email address.'),
  subject: z.string().trim().min(3, 'Enter a subject.').max(150),
  message: z.string().trim().min(10, 'Write at least 10 characters.').max(2000),
});

export type ContactSchema = z.infer<typeof contactSchema>;

/**
 * Minimal Zod resolver for React Hook Form. Avoids adding @hookform/resolvers
 * as a new dependency.
 */
export function zodResolver<T extends z.ZodTypeAny>(schema: T) {
  return (values: unknown) => {
    const result = schema.safeParse(values);
    if (result.success) {
      return { values: result.data as z.infer<T>, errors: {} };
    }
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? 'root');
      if (!errors[key]) {
        errors[key] = { type: issue.code, message: issue.message };
      }
    }
    return { values: {}, errors };
  };
}
