import type { TFunction } from 'i18next';
import { z } from 'zod';

/**
 * Factory functions, not static schemas: these need the *current* language's
 * strings baked into the Zod error messages, and i18next's `t` is only
 * available inside a component via useTranslation() -- a module-level
 * `z.object(...)` built once at import time would freeze in whatever
 * language happened to be active on first load. Callers build the schema
 * with `useMemo(() => createXSchema(t), [t])` so it stays in sync with
 * language changes.
 */

function emailField(t: TFunction) {
  return z.string().trim().toLowerCase().email(t('validation.emailInvalid'));
}

function passwordField(t: TFunction) {
  return z
    .string()
    .min(8, t('validation.passwordMinLength'))
    .regex(/[a-z]/, t('validation.passwordLowercase'))
    .regex(/[A-Z]/, t('validation.passwordUppercase'))
    .regex(/[0-9]/, t('validation.passwordNumber'));
}

export function createLoginSchema(t: TFunction) {
  return z.object({
    email: emailField(t),
    password: z.string().min(1, t('validation.passwordRequired')),
  });
}
export type LoginInput = z.infer<ReturnType<typeof createLoginSchema>>;

export function createRegisterSchema(t: TFunction) {
  return z
    .object({
      fullName: z.string().trim().min(2, t('validation.fullNameRequired')).max(100),
      email: emailField(t),
      password: passwordField(t),
      confirmPassword: z.string(),
      // Self-registration can only ever choose between the two public-facing
      // roles; ADMIN/SUPER_ADMIN are granted by an existing admin, never at signup
      // (enforced again, independently, by handle_new_user() in the database).
      accountType: z.enum(['CUSTOMER', 'DEALER']),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('validation.passwordsDontMatch'),
      path: ['confirmPassword'],
    });
}
export type RegisterInput = z.infer<ReturnType<typeof createRegisterSchema>>;

export function createForgotPasswordSchema(t: TFunction) {
  return z.object({ email: emailField(t) });
}
export type ForgotPasswordInput = z.infer<ReturnType<typeof createForgotPasswordSchema>>;

export function createResetPasswordSchema(t: TFunction) {
  return z
    .object({
      password: passwordField(t),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('validation.passwordsDontMatch'),
      path: ['confirmPassword'],
    });
}
export type ResetPasswordInput = z.infer<ReturnType<typeof createResetPasswordSchema>>;
