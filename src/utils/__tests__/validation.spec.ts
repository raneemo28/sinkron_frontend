import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  PASSWORD_REGEX,
  validateLogin,
  validateRegister,
  validateForgotPassword,
  validateResetPassword,
} from '../validation';

describe('Validation', () => {
  describe('loginSchema', () => {
    it('should pass with valid email and password', () => {
      const result = loginSchema.safeParse({ email: 'user@example.com', password: 'secret' });
      expect(result.success).toBe(true);
    });

    it('should fail with invalid email', () => {
      const result = loginSchema.safeParse({ email: 'invalid-email', password: 'secret' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path[0]).toBe('email');
      }
    });

    it('should fail with empty password', () => {
      const result = loginSchema.safeParse({ email: 'user@example.com', password: '' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path[0]).toBe('password');
      }
    });

    it('should fail when email is missing', () => {
      const result = loginSchema.safeParse({ password: 'secret' } as any);
      expect(result.success).toBe(false);
    });
  });

  describe('registerSchema', () => {
    it('should pass with valid registration data', () => {
      const result = registerSchema.safeParse({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'StrongPass1!',
      });
      expect(result.success).toBe(true);
    });

    it('should pass with optional name omitted', () => {
      const result = registerSchema.safeParse({
        email: 'john@example.com',
        password: 'StrongPass1!',
      });
      expect(result.success).toBe(true);
    });

    it('should fail with invalid email', () => {
      const result = registerSchema.safeParse({
        email: 'invalid-email',
        password: 'StrongPass1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path[0]).toBe('email');
      }
    });

    it('should fail with password shorter than 8 characters', () => {
      const result = registerSchema.safeParse({
        email: 'john@example.com',
        password: 'Short1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.path[0] === 'password')).toBe(true);
      }
    });

    it('should fail with password longer than 100 characters', () => {
      const result = registerSchema.safeParse({
        email: 'john@example.com',
        password: 'A'.repeat(101) + '1!a',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some((issue) => issue.path[0] === 'password')).toBe(true);
      }
    });

    it('should fail with password missing uppercase letter', () => {
      const result = registerSchema.safeParse({
        email: 'john@example.com',
        password: 'strongpass1!',
      });
      expect(result.success).toBe(false);
    });

    it('should fail with password missing lowercase letter', () => {
      const result = registerSchema.safeParse({
        email: 'john@example.com',
        password: 'STRONGPASS1!',
      });
      expect(result.success).toBe(false);
    });

    it('should fail with password missing digit and special character', () => {
      const result = registerSchema.safeParse({
        email: 'john@example.com',
        password: 'StrongPassword',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('forgotPasswordSchema', () => {
    it('should pass with valid email', () => {
      const result = forgotPasswordSchema.safeParse('user@example.com');
      expect(result.success).toBe(true);
    });

    it('should fail with invalid email', () => {
      const result = forgotPasswordSchema.safeParse('invalid-email');
      expect(result.success).toBe(false);
    });

    it('should fail with empty string', () => {
      const result = forgotPasswordSchema.safeParse('');
      expect(result.success).toBe(false);
    });
  });

  describe('resetPasswordSchema', () => {
    it('should pass with matching passwords meeting requirements', () => {
      const result = resetPasswordSchema.safeParse({
        password: 'StrongPass1!',
        confirmPassword: 'StrongPass1!',
      });
      expect(result.success).toBe(true);
    });

    it('should fail when passwords do not match', () => {
      const result = resetPasswordSchema.safeParse({
        password: 'StrongPass1!',
        confirmPassword: 'DifferentPass1!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].path[0]).toBe('confirmPassword');
      }
    });

    it('should fail when password is too short', () => {
      const result = resetPasswordSchema.safeParse({
        password: 'Short1!',
        confirmPassword: 'Short1!',
      });
      expect(result.success).toBe(false);
    });

    it('should fail when confirmPassword is empty', () => {
      const result = resetPasswordSchema.safeParse({
        password: 'StrongPass1!',
        confirmPassword: '',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('PASSWORD_REGEX', () => {
    it('should accept password with uppercase, lowercase, and digit', () => {
      expect(PASSWORD_REGEX.test('StrongPass1')).toBe(true);
    });

    it('should accept password with uppercase, lowercase, and special character', () => {
      expect(PASSWORD_REGEX.test('StrongPass!')).toBe(true);
    });

    it('should reject password with only lowercase', () => {
      expect(PASSWORD_REGEX.test('strongpass1')).toBe(false);
    });

    it('should reject password with only uppercase', () => {
      expect(PASSWORD_REGEX.test('STRONGPASS1')).toBe(false);
    });

    it('should reject password with no digit or special character', () => {
      expect(PASSWORD_REGEX.test('StrongPassword')).toBe(false);
    });
  });

  describe('validateLogin helper', () => {
    it('should return success for valid input', () => {
      const result = validateLogin({ email: 'user@example.com', password: 'secret' });
      expect(result.success).toBe(true);
    });

    it('should return failure for invalid input', () => {
      const result = validateLogin({ email: 'invalid', password: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('validateRegister helper', () => {
    it('should return success for valid input', () => {
      const result = validateRegister({
        name: 'John',
        email: 'john@example.com',
        password: 'StrongPass1!',
      });
      expect(result.success).toBe(true);
    });

    it('should return failure for invalid input', () => {
      const result = validateRegister({
        email: 'invalid',
        password: 'weak',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('validateForgotPassword helper', () => {
    it('should return success for valid email', () => {
      const result = validateForgotPassword('user@example.com');
      expect(result.success).toBe(true);
    });

    it('should return failure for invalid email', () => {
      const result = validateForgotPassword('invalid-email');
      expect(result.success).toBe(false);
    });
  });

  describe('validateResetPassword helper', () => {
    it('should return success for matching passwords', () => {
      const result = validateResetPassword({ password: 'StrongPass1!', confirmPassword: 'StrongPass1!' });
      expect(result.success).toBe(true);
    });

    it('should return failure for non-matching passwords', () => {
      const result = validateResetPassword({ password: 'StrongPass1!', confirmPassword: 'OtherPass1!' });
      expect(result.success).toBe(false);
    });
  });
});
