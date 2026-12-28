import { Router } from 'express';
import {
  sendOTP,
  verifyOTP,
  resendOTP,
  getQueueStats,
  healthCheck,
} from '../controllers/otpController';

const router: ReturnType<typeof Router> = Router();

/**
 * @route   POST /api/v1/otp/send
 * @desc    Send OTP to phone number
 * @access  Public
 */
router.post('/send', sendOTP);

/**
 * @route   POST /api/v1/otp/verify
 * @desc    Verify OTP
 * @access  Public
 */
router.post('/verify', verifyOTP);

/**
 * @route   POST /api/v1/otp/resend
 * @desc    Resend OTP
 * @access  Public
 */
router.post('/resend', resendOTP);

/**
 * @route   GET /api/v1/otp/stats
 * @desc    Get queue statistics
 * @access  Private (add auth middleware in production)
 */
router.get('/stats', getQueueStats);

/**
 * @route   GET /api/v1/otp/health
 * @desc    Health check
 * @access  Public
 */
router.get('/health', healthCheck);

export default router;
