import { Worker, Job } from 'bullmq';
import { workerOptions } from '../config/bullmq';
import { connectDB } from '../config/db';
import { connectRedis } from '../config/redis';
import telegramService from '../services/telegramService';
import whatsappService from '../services/whatsappService';
import smsService from '../services/smsService';
import otpService from '../services/otpService';
import logger from '../utils/logger';
import dotenv from 'dotenv';

dotenv.config();

export interface OTPJobData {
  phone: string;
  otp: string;
  telegramId?: string;
  attemptCount?: number;
  metadata?: any;
}

/**
 * Process OTP delivery job
 * Priority: Telegram → WhatsApp → SMS
 */
const processOTPJob = async (job: Job<OTPJobData>) => {
  const { phone, otp, telegramId } = job.data;

  logger.info(`Processing OTP job ${job.id} for ${phone}`);

  try {
    // Try Telegram first if Telegram ID is available
    if (telegramId) {
      logger.info(`Attempting Telegram delivery for ${phone}`);
      const telegramResult = await telegramService.sendOTP(telegramId, otp, phone);

      if (telegramResult.success) {
        await otpService.updateOTPLog(phone, 'telegram', 'sent', {
          messageId: telegramResult.messageId,
          telegramId,
        });
        logger.info(`OTP sent via Telegram to ${phone}`);
        return { channel: 'telegram', success: true };
      }

      logger.warn(`Telegram delivery failed for ${phone}: ${telegramResult.error}`);
    } else {
      // Try to get Telegram ID from database
      const dbTelegramId = await otpService.getUserTelegramId(phone);
      
      if (dbTelegramId) {
        logger.info(`Found Telegram ID from DB for ${phone}`);
        const telegramResult = await telegramService.sendOTP(dbTelegramId, otp, phone);

        if (telegramResult.success) {
          await otpService.updateOTPLog(phone, 'telegram', 'sent', {
            messageId: telegramResult.messageId,
            telegramId: dbTelegramId,
          });
          logger.info(`OTP sent via Telegram to ${phone}`);
          return { channel: 'telegram', success: true };
        }
      }
    }

    // Try WhatsApp if Telegram failed or not available
    if (whatsappService.isConfigured()) {
      logger.info(`Attempting WhatsApp delivery for ${phone}`);
      const whatsappResult = await whatsappService.sendOTP(phone, otp);

      if (whatsappResult.success) {
        await otpService.updateOTPLog(phone, 'whatsapp', 'sent', {
          messageId: whatsappResult.messageId,
        });
        logger.info(`OTP sent via WhatsApp to ${phone}`);
        return { channel: 'whatsapp', success: true };
      }

      logger.warn(`WhatsApp delivery failed for ${phone}: ${whatsappResult.error}`);
    }

    // Fallback to SMS
    if (smsService.isConfigured()) {
      logger.info(`Attempting SMS delivery for ${phone}`);
      const smsResult = await smsService.sendOTP(phone, otp);

      if (smsResult.success) {
        await otpService.updateOTPLog(phone, 'sms', 'sent', {
          messageId: smsResult.messageId,
        });
        logger.info(`OTP sent via SMS to ${phone}`);
        return { channel: 'sms', success: true };
      }

      logger.error(`SMS delivery failed for ${phone}: ${smsResult.error}`);
      await otpService.updateOTPLog(phone, 'sms', 'failed', {
        errorMessage: smsResult.error,
      });
      throw new Error(`All delivery channels failed for ${phone}`);
    }

    // All channels failed
    logger.error(`All delivery channels failed or not configured for ${phone}`);
    await otpService.updateOTPLog(phone, 'sms', 'failed', {
      errorMessage: 'All delivery channels failed or not configured',
    });
    throw new Error('All delivery channels failed or not configured');
  } catch (error: any) {
    logger.error(`Error processing OTP job for ${phone}:`, error);
    throw error;
  }
};

/**
 * Initialize and start OTP worker
 */
const startWorker = async () => {
  try {
    // Connect to databases
    await connectDB();
    await connectRedis();

    logger.info('Starting OTP Worker...');

    // Create worker
    const worker = new Worker('otp-delivery', processOTPJob, workerOptions);

    // Worker event handlers
    worker.on('completed', (job: Job, result: any) => {
      logger.info(`Job ${job.id} completed successfully via ${result.channel}`);
    });

    worker.on('failed', (job: Job | undefined, error: Error) => {
      logger.error(`Job ${job?.id} failed:`, error.message);
    });

    worker.on('error', (error: Error) => {
      logger.error('Worker error:', error);
    });

    worker.on('stalled', (jobId: string) => {
      logger.warn(`Job ${jobId} stalled`);
    });

    logger.info('OTP Worker started successfully');

    // Graceful shutdown
    const gracefulShutdown = async () => {
      logger.info('Shutting down OTP Worker...');
      await worker.close();
      process.exit(0);
    };

    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);

    return worker;
  } catch (error) {
    logger.error('Failed to start OTP Worker:', error);
    process.exit(1);
  }
};

// Start worker if this file is run directly
if (require.main === module) {
  startWorker();
}

export default startWorker;
