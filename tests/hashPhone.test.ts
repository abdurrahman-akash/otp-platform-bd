import { describe, expect, it } from 'vitest';
import { hashPhone, isValidBDPhone, normalizePhone } from '../src/utils/hashPhone';

describe('normalizePhone', () => {
  it('normalizes +880 format to local format', () => {
    expect(normalizePhone('+8801712345678')).toBe('01712345678');
  });

  it('normalizes 880 format to local format', () => {
    expect(normalizePhone('8801712345678')).toBe('01712345678');
  });

  it('strips spaces and dashes', () => {
    expect(normalizePhone('01712-345 678')).toBe('01712345678');
  });

  it('adds a leading zero when missing', () => {
    expect(normalizePhone('1712345678')).toBe('01712345678');
  });
});

describe('isValidBDPhone', () => {
  it('accepts valid Bangladesh mobile numbers', () => {
    expect(isValidBDPhone('01712345678')).toBe(true);
    expect(isValidBDPhone('+8801912345678')).toBe(true);
  });

  it('rejects invalid numbers', () => {
    expect(isValidBDPhone('01212345678')).toBe(false);
    expect(isValidBDPhone('0171234567')).toBe(false);
    expect(isValidBDPhone('017123456789')).toBe(false);
    expect(isValidBDPhone('not-a-phone')).toBe(false);
  });
});

describe('hashPhone', () => {
  it('is deterministic for the same number', () => {
    expect(hashPhone('01712345678')).toBe(hashPhone('01712345678'));
  });

  it('differs for different numbers and hides the number', () => {
    const hash = hashPhone('01712345678');
    expect(hash).not.toBe(hashPhone('01812345678'));
    expect(hash).not.toContain('01712345678');
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });
});
