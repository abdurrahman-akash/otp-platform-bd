import mongoose, { Schema, Document } from 'mongoose';

export interface IOTPLog extends Document {
  phone: string;
  phoneHash: string;
  otp?: string;
  channel: 'telegram' | 'whatsapp' | 'sms';
  status: 'pending' | 'sent' | 'failed' | 'verified' | 'expired';
  attemptCount: number;
  verificationAttempts: number;
  metadata?: {
    telegramId?: string;
    whatsappId?: string;
    errorMessage?: string;
    ipAddress?: string;
    userAgent?: string;
  };
  expiresAt: Date;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OTPLogSchema: Schema = new Schema(
  {
    phone: {
      type: String,
      required: true,
      index: true,
    },
    phoneHash: {
      type: String,
      required: true,
      index: true,
    },
    otp: {
      type: String,
      select: false, // Don't return OTP by default
    },
    channel: {
      type: String,
      enum: ['telegram', 'whatsapp', 'sms'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed', 'verified', 'expired'],
      default: 'pending',
      index: true,
    },
    attemptCount: {
      type: Number,
      default: 0,
    },
    verificationAttempts: {
      type: Number,
      default: 0,
    },
    metadata: {
      telegramId: String,
      whatsappId: String,
      errorMessage: String,
      ipAddress: String,
      userAgent: String,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    verifiedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Index for cleanup of expired OTPs
OTPLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Compound index for querying
OTPLogSchema.index({ phoneHash: 1, status: 1, createdAt: -1 });

export default mongoose.model<IOTPLog>('OTPLog', OTPLogSchema);
