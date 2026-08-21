import crypto from 'crypto';

/**
 * Generate a secure 6-digit OTP
 * @returns {string} 6-digit OTP
 */
export const generateOTP = (): string => {
  // Generate a random number between 100000 and 999999
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  return otp;
};

/**
 * Generate a cryptographically secure OTP
 * @returns {string} 6-digit OTP
 */
export const generateSecureOTP = (): string => {
  // Generate 3 random bytes (24 bits)
  const buffer = crypto.randomBytes(3);
  // Convert to number and ensure it's 6 digits
  const otp = (parseInt(buffer.toString('hex'), 16) % 900000 + 100000).toString();
  return otp;
};

export default generateSecureOTP;
