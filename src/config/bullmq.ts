import { Queue, QueueOptions, WorkerOptions } from 'bullmq';
import logger from '../utils/logger';

// Redis connection configuration for BullMQ
export const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

// Queue options
export const queueOptions: QueueOptions = {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 86400, // Keep completed jobs for 24 hours
      count: 1000,
    },
    removeOnFail: {
      age: 86400 * 7, // Keep failed jobs for 7 days
    },
  },
};

// Worker options
export const workerOptions: WorkerOptions = {
  connection: redisConnection,
  concurrency: 5,
  limiter: {
    max: 50,
    duration: 1000, // 50 jobs per second
  },
};

// Create OTP Queue
export const createOTPQueue = (): Queue => {
  try {
    const otpQueue = new Queue('otp-delivery', queueOptions);

    otpQueue.on('error', (error) => {
      logger.error('OTP Queue Error:', error);
    });

    logger.info('OTP Queue created successfully');
    return otpQueue;
  } catch (error) {
    logger.error('Failed to create OTP Queue:', error);
    throw error;
  }
};
