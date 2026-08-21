import { z } from 'zod';
import i18n from '../i18n';

const msg = (key: string) => () => i18n.t(key);

export const PASSWORD_REGEX = /^((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

export const loginSchema = z.object({
  email: z.string().email({ error: msg('auth.invalidEmail') }),
  password: z.string().min(1, { error: msg('auth.invalidPassword') }),
});

export const registerSchema = z.object({
  name: z.string().optional(),
  email: z.string().email({ error: msg('auth.invalidEmail') }),
  password: z.string()
    .min(8, { error: msg('auth.passwordMin') })
    .max(100, { error: msg('auth.passwordMax') })
    .regex(PASSWORD_REGEX, { error: msg('auth.strongPassword') }),
});

export const forgotPasswordSchema = z.string().email({ error: msg('auth.invalidEmail') });

export const resetPasswordSchema = z.object({
  password: z.string()
    .min(8, { error: msg('auth.passwordMin') })
    .max(100, { error: msg('auth.passwordMax') }),
  confirmPassword: z.string().min(1, { error: msg('auth.confirmPasswordRequired') }),
}).refine(data => data.password === data.confirmPassword, {
  error: msg('auth.passwordMismatch'),
  path: ['confirmPassword'],
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export function validateLogin(input: { email: string; password: string }) {
  return loginSchema.safeParse(input);
}

export function validateRegister(input: { name?: string; email: string; password: string }) {
  return registerSchema.safeParse(input);
}

export function validateForgotPassword(email: string) {
  return forgotPasswordSchema.safeParse(email);
}

export function validateResetPassword(input: { password: string; confirmPassword: string }) {
  return resetPasswordSchema.safeParse(input);
}
