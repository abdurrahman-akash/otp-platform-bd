import crypto from 'crypto';

/**
 * Hash phone number for security
 * @param phone - Phone number to hash
 * @returns {string} Hashed phone number
 */
export const hashPhone = (phone: string): string => {
  const salt = process.env.PHONE_HASH_SALT || 'default-salt-change-in-production';
  return crypto
    .createHmac('sha256', salt)
    .update(phone)
    .digest('hex');
};

/**
 * Normalize Bangladesh phone number
 * @param phone - Phone number to normalize
 * @returns {string} Normalized phone number
 */
export const normalizePhone = (phone: string): string => {
  // Remove spaces, dashes, and other non-digit characters
  let normalized = phone.replace(/\D/g, '');
  
  // Handle Bangladesh phone numbers
  // Convert +8801XXXXXXXXX or 8801XXXXXXXXX to 01XXXXXXXXX
  if (normalized.startsWith('88')) {
    normalized = normalized.substring(2);
  }
  
  // Ensure it starts with 0
  if (!normalized.startsWith('0')) {
    normalized = '0' + normalized;
  }
  
  return normalized;
};

/**
 * Validate Bangladesh phone number
 * @param phone - Phone number to validate
 * @returns {boolean} True if valid
 */
export const isValidBDPhone = (phone: string): boolean => {
  const normalized = normalizePhone(phone);
  // Bangladesh mobile numbers: 01XXXXXXXXX (11 digits)
  const bdPhoneRegex = /^01[3-9]\d{8}$/;
  return bdPhoneRegex.test(normalized);
};

export default hashPhone;
