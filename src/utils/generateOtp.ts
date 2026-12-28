import crypto from 'crypto';

/**
 * Generate a cryptographically secure 6-digit OTP.
 * Uses crypto.randomInt, which is uniform over the range
 * (no modulo bias and no Math.random).
 * @returns {string} 6-digit OTP between 100000 and 999999
 */
export const generateSecureOTP = (): string => {
  return crypto.randomInt(100000, 1000000).toString();
};

/** Alias kept for existing imports; also cryptographically secure. */
export const generateOTP = generateSecureOTP;

export default generateSecureOTP;
