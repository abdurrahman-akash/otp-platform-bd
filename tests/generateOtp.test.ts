import { describe, expect, it } from 'vitest';
import { generateOTP, generateSecureOTP } from '../src/utils/generateOtp';

describe('generateSecureOTP', () => {
  it('always returns a 6-digit string in range', () => {
    for (let i = 0; i < 1000; i++) {
      const otp = generateSecureOTP();
      expect(otp).toMatch(/^[1-9]\d{5}$/);
      const value = Number(otp);
      expect(value).toBeGreaterThanOrEqual(100000);
      expect(value).toBeLessThanOrEqual(999999);
    }
  });

  it('does not return a constant value', () => {
    const values = new Set(Array.from({ length: 100 }, () => generateSecureOTP()));
    expect(values.size).toBeGreaterThan(90);
  });

  it('generateOTP alias is also a valid 6-digit OTP', () => {
    expect(generateOTP()).toMatch(/^[1-9]\d{5}$/);
  });
});
