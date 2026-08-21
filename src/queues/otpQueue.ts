import { Queue } from 'bullmq';
import { createOTPQueue } from '../config/bullmq';
import logger from '../utils/logger';

export interface OTPJobData {
  phone: string;
  otp: string;
  telegramId?: string;
  attemptCount?: number;
  metadata?: any;
}

class OTPQueue {
  private queue: Queue;

  constructor() {
    this.queue = createOTPQueue();
  }

  /**
   * Add OTP delivery job to queue
   */
  async addOTPJob(data: OTPJobData): Promise<string> {
    try {
      const job = await this.queue.add(
        'send-otp',
        data,
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
          removeOnComplete: {
            age: 86400, // 24 hours
          },
          removeOnFail: {
            age: 604800, // 7 days
          },
        }
      );

      logger.info(`OTP job added to queue: ${job.id}`);
      return job.id || 'unknown';
    } catch (error: any) {
      logger.error('Failed to add OTP job to queue:', error);
      throw error;
    }
  }

  /**
   * Get job by ID
   */
  async getJob(jobId: string) {
    try {
      return await this.queue.getJob(jobId);
    } catch (error: any) {
      logger.error(`Failed to get job ${jobId}:`, error);
      return null;
    }
  }

  /**
   * Get queue stats
   */
  async getStats() {
    try {
      const [waiting, active, completed, failed, delayed] = await Promise.all([
        this.queue.getWaitingCount(),
        this.queue.getActiveCount(),
        this.queue.getCompletedCount(),
        this.queue.getFailedCount(),
        this.queue.getDelayedCount(),
      ]);

      return {
        waiting,
        active,
        completed,
        failed,
        delayed,
      };
    } catch (error: any) {
      logger.error('Failed to get queue stats:', error);
      return null;
    }
  }

  /**
   * Pause queue
   */
  async pause() {
    await this.queue.pause();
    logger.info('OTP queue paused');
  }

  /**
   * Resume queue
   */
  async resume() {
    await this.queue.resume();
    logger.info('OTP queue resumed');
  }

  /**
   * Close queue
   */
  async close() {
    await this.queue.close();
    logger.info('OTP queue closed');
  }

  /**
   * Get queue instance
   */
  getQueue(): Queue {
    return this.queue;
  }
}

export default new OTPQueue();
