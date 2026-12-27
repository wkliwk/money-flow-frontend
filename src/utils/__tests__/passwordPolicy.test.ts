import { validateNewPassword, PASSWORD_MIN_LENGTH } from '../passwordPolicy';

describe('validateNewPassword', () => {
  it('rejects fewer than 8 characters', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(validateNewPassword('1234567')).toBe('Password must be at least 8 characters.');
  });

  it('accepts exactly 8 characters', () => {
    expect(validateNewPassword('12345678')).toBeNull();
  });

  it('rejects more than 72 bytes (multibyte aware)', () => {
    expect(validateNewPassword('a'.repeat(73))).toBe('Password must be at most 72 bytes.');
    expect(validateNewPassword('é'.repeat(37))).toBe('Password must be at most 72 bytes.');
    expect(validateNewPassword('a'.repeat(72))).toBeNull();
  });
});
