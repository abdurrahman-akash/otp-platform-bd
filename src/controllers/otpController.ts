import { Request, Response } from 'express';
import otpService from '../services/otpService';
import otpQueue from '../queues/otpQueue';
import logger from '../utils/logger';
import { isValidBDPhone } from '../utils/hashPhone';

/**
 * Send OTP
 * POST /api/v1/otp/send
 */
export const sendOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone, telegramId } = req.body;

    // Validate input
    if (!phone) {
      res.status(400).json({
        success: false,
        message: 'Phone number is required',
      });
      return;
    }

    if (!isValidBDPhone(phone)) {
      res.status(400).json({
        success: false,
        message: 'Invalid Bangladesh phone number format',
      });
      return;
    }

    // Get client metadata
    const metadata = {
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent'),
      telegramId: telegramId || undefined,
    };

    // Generate OTP
    const result = await otpService.generateOTP(phone, metadata);

    if (!result.success) {
      res.status(400).json(result);
      return;
    }

    // Get OTP data
    const otpData = await otpService.getOTP(phone);

    if (!otpData) {
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve OTP data',
      });
      return;
    }

    // Add to delivery queue
    try {
      await otpQueue.addOTPJob({
        phone,
        otp: otpData.otp,
        telegramId,
        attemptCount: otpData.attemptCount,
        metadata,
      });

      logger.info(`OTP send request processed for ${phone}`);

      res.status(200).json({
        success: true,
        message: 'OTP sent successfully',
        data: {
          remainingAttempts: result.remainingAttempts,
          expiresIn: 300, // 5 minutes in seconds
        },
      });
    } catch (queueError: any) {
      logger.error('Failed to queue OTP:', queueError);
      res.status(500).json({
        success: false,
        message: 'Failed to queue OTP for delivery',
      });
    }
  } catch (error: any) {
    logger.error('Send OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Verify OTP
 * POST /api/v1/otp/verify
 */
export const verifyOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone, otp } = req.body;

    // Validate input
    if (!phone || !otp) {
      res.status(400).json({
        success: false,
        message: 'Phone number and OTP are required',
      });
      return;
    }

    if (!isValidBDPhone(phone)) {
      res.status(400).json({
        success: false,
        message: 'Invalid Bangladesh phone number format',
      });
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      res.status(400).json({
        success: false,
        message: 'OTP must be 6 digits',
      });
      return;
    }

    // Verify OTP
    const result = await otpService.verifyOTP(phone, otp);

    if (!result.success) {
      res.status(400).json(result);
      return;
    }

    logger.info(`OTP verified successfully for ${phone}`);

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
    });
  } catch (error: any) {
    logger.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Resend OTP
 * POST /api/v1/otp/resend
 */
export const resendOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone, telegramId } = req.body;

    // Validate input
    if (!phone) {
      res.status(400).json({
        success: false,
        message: 'Phone number is required',
      });
      return;
    }

    // Delete existing OTP
    await otpService.deleteOTP(phone);

    // Send new OTP
    await sendOTP(req, res);
  } catch (error: any) {
    logger.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Get Queue Stats (for monitoring)
 * GET /api/v1/otp/stats
 */
export const getQueueStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await otpQueue.getStats();

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    logger.error('Get queue stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get queue stats',
    });
  }
};

/**
 * Health check
 * GET /api/v1/otp/health
 */
export const healthCheck = async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    message: 'OTP Service is running',
    timestamp: new Date().toISOString(),
  });
};
