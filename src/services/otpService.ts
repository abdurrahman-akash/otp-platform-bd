import { getRedisClient } from '../config/redis';
import { generateSecureOTP } from '../utils/generateOtp';
import { hashPhone, normalizePhone, isValidBDPhone } from '../utils/hashPhone';
import OTPLog from '../models/otpLogModel';
import User from '../models/userModel';
import logger from '../utils/logger';

export interface OTPData {
  phone: string;
  otp: string;
  attemptCount: number;
  verificationAttempts: number;
  expiresAt: number;
}

export interface SendOTPResult {
  success: boolean;
  message: string;
  error?: string;
  remainingAttempts?: number;
}

export interface VerifyOTPResult {
  success: boolean;
  message: string;
  error?: string;
  remainingAttempts?: number;
}

class OTPService {
  private readonly OTP_EXPIRY = 300; // 5 minutes in seconds
  private readonly MAX_SEND_ATTEMPTS = 3;
  private readonly MAX_VERIFY_ATTEMPTS = 5;
  private readonly RATE_LIMIT_WINDOW = 300; // 5 minutes

  /**
   * Generate and store OTP in Redis
   */
  async generateOTP(phone: string, metadata?: any): Promise<SendOTPResult> {
    try {
      // Normalize and validate phone number
      const normalizedPhone = normalizePhone(phone);
      
      if (!isValidBDPhone(normalizedPhone)) {
        return {
          success: false,
          message: 'Invalid Bangladesh phone number',
          error: 'INVALID_PHONE',
        };
      }

      const phoneHashValue = hashPhone(normalizedPhone);
      const redis = getRedisClient();

      // Check rate limiting
      const rateLimitKey = `otp:ratelimit:${phoneHashValue}`;
      const sendCount = await redis.get(rateLimitKey);

      if (sendCount && parseInt(sendCount) >= this.MAX_SEND_ATTEMPTS) {
        const ttl = await redis.ttl(rateLimitKey);
        return {
          success: false,
          message: `Maximum OTP requests reached. Try again in ${Math.ceil(ttl / 60)} minutes`,
          error: 'RATE_LIMIT_EXCEEDED',
          remainingAttempts: 0,
        };
      }

      // Generate secure OTP
      const otp = generateSecureOTP();
      const expiresAt = Date.now() + this.OTP_EXPIRY * 1000;

      // Store OTP in Redis
      const otpKey = `otp:${phoneHashValue}`;
      const otpData: OTPData = {
        phone: normalizedPhone,
        otp,
        attemptCount: sendCount ? parseInt(sendCount) + 1 : 1,
        verificationAttempts: 0,
        expiresAt,
      };

      await redis.setEx(otpKey, this.OTP_EXPIRY, JSON.stringify(otpData));

      // Update rate limit counter
      if (!sendCount) {
        await redis.setEx(rateLimitKey, this.RATE_LIMIT_WINDOW, '1');
      } else {
        await redis.incr(rateLimitKey);
      }

      // Create OTP log in MongoDB
      await OTPLog.create({
        phone: normalizedPhone,
        phoneHash: phoneHashValue,
        otp,
        channel: 'pending',
        status: 'pending',
        attemptCount: otpData.attemptCount,
        verificationAttempts: 0,
        expiresAt: new Date(expiresAt),
        metadata: metadata || {},
      });

      logger.info(`OTP generated for ${normalizedPhone}`);

      return {
        success: true,
        message: 'OTP generated successfully',
        remainingAttempts: this.MAX_SEND_ATTEMPTS - otpData.attemptCount,
      };
    } catch (error: any) {
      logger.error('Error generating OTP:', error);
      return {
        success: false,
        message: 'Failed to generate OTP',
        error: error.message,
      };
    }
  }

  /**
   * Get OTP data from Redis
   */
  async getOTP(phone: string): Promise<OTPData | null> {
    try {
      const normalizedPhone = normalizePhone(phone);
      const phoneHashValue = hashPhone(normalizedPhone);
      const redis = getRedisClient();

      const otpKey = `otp:${phoneHashValue}`;
      const otpDataStr = await redis.get(otpKey);

      if (!otpDataStr) {
        return null;
      }

      return JSON.parse(otpDataStr) as OTPData;
    } catch (error: any) {
      logger.error('Error getting OTP:', error);
      return null;
    }
  }

  /**
   * Verify OTP
   */
  async verifyOTP(phone: string, otp: string): Promise<VerifyOTPResult> {
    try {
      const normalizedPhone = normalizePhone(phone);
      const phoneHashValue = hashPhone(normalizedPhone);
      const redis = getRedisClient();

      const otpKey = `otp:${phoneHashValue}`;
      const otpDataStr = await redis.get(otpKey);

      if (!otpDataStr) {
        return {
          success: false,
          message: 'OTP expired or not found',
          error: 'OTP_NOT_FOUND',
        };
      }

      const otpData: OTPData = JSON.parse(otpDataStr);

      // Check expiry
      if (Date.now() > otpData.expiresAt) {
        await redis.del(otpKey);
        await OTPLog.findOneAndUpdate(
          { phoneHash: phoneHashValue, status: { $in: ['pending', 'sent'] } },
          { status: 'expired' },
          { sort: { createdAt: -1 } }
        );

        return {
          success: false,
          message: 'OTP has expired',
          error: 'OTP_EXPIRED',
        };
      }

      // Check verification attempts
      if (otpData.verificationAttempts >= this.MAX_VERIFY_ATTEMPTS) {
        await redis.del(otpKey);
        await OTPLog.findOneAndUpdate(
          { phoneHash: phoneHashValue, status: { $in: ['pending', 'sent'] } },
          { status: 'failed' },
          { sort: { createdAt: -1 } }
        );

        return {
          success: false,
          message: 'Maximum verification attempts exceeded',
          error: 'MAX_ATTEMPTS_EXCEEDED',
          remainingAttempts: 0,
        };
      }

      // Verify OTP
      if (otpData.otp !== otp) {
        otpData.verificationAttempts += 1;
        await redis.setEx(otpKey, this.OTP_EXPIRY, JSON.stringify(otpData));

        await OTPLog.findOneAndUpdate(
          { phoneHash: phoneHashValue, status: { $in: ['pending', 'sent'] } },
          {
            $inc: { verificationAttempts: 1 },
          },
          { sort: { createdAt: -1 } }
        );

        return {
          success: false,
          message: 'Invalid OTP',
          error: 'INVALID_OTP',
          remainingAttempts: this.MAX_VERIFY_ATTEMPTS - otpData.verificationAttempts,
        };
      }

      // OTP is valid - delete from Redis
      await redis.del(otpKey);

      // Update OTP log
      await OTPLog.findOneAndUpdate(
        { phoneHash: phoneHashValue, status: { $in: ['pending', 'sent'] } },
        {
          status: 'verified',
          verifiedAt: new Date(),
        },
        { sort: { createdAt: -1 } }
      );

      // Update or create user
      await User.findOneAndUpdate(
        { phoneHash: phoneHashValue },
        {
          phone: normalizedPhone,
          phoneHash: phoneHashValue,
          isActive: true,
        },
        { upsert: true, new: true }
      );

      logger.info(`OTP verified successfully for ${normalizedPhone}`);

      return {
        success: true,
        message: 'OTP verified successfully',
      };
    } catch (error: any) {
      logger.error('Error verifying OTP:', error);
      return {
        success: false,
        message: 'Failed to verify OTP',
        error: error.message,
      };
    }
  }

  /**
   * Update OTP log with delivery status
   */
  async updateOTPLog(phone: string, channel: string, status: string, metadata?: any): Promise<void> {
    try {
      const normalizedPhone = normalizePhone(phone);
      const phoneHashValue = hashPhone(normalizedPhone);

      await OTPLog.findOneAndUpdate(
        { phoneHash: phoneHashValue, status: 'pending' },
        {
          channel,
          status,
          ...(metadata && { $set: { metadata } }),
        },
        { sort: { createdAt: -1 } }
      );
    } catch (error: any) {
      logger.error('Error updating OTP log:', error);
    }
  }

  /**
   * Get user's Telegram ID from database
   */
  async getUserTelegramId(phone: string): Promise<string | null> {
    try {
      const normalizedPhone = normalizePhone(phone);
      const phoneHashValue = hashPhone(normalizedPhone);

      const user = await User.findOne({ phoneHash: phoneHashValue });
      return user?.telegramId || null;
    } catch (error: any) {
      logger.error('Error getting user Telegram ID:', error);
      return null;
    }
  }

  /**
   * Delete OTP from Redis
   */
  async deleteOTP(phone: string): Promise<void> {
    try {
      const normalizedPhone = normalizePhone(phone);
      const phoneHashValue = hashPhone(normalizedPhone);
      const redis = getRedisClient();

      const otpKey = `otp:${phoneHashValue}`;
      await redis.del(otpKey);
    } catch (error: any) {
      logger.error('Error deleting OTP:', error);
    }
  }
}

export default new OTPService();
