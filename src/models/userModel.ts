import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  phone: string;
  phoneHash: string;
  telegramId?: string;
  telegramUsername?: string;
  whatsappId?: string;
  isActive: boolean;
  metadata?: {
    name?: string;
    email?: string;
    preferredChannel?: 'telegram' | 'whatsapp' | 'sms';
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    phone: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    phoneHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    telegramId: {
      type: String,
      sparse: true,
      index: true,
    },
    telegramUsername: String,
    whatsappId: {
      type: String,
      sparse: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    metadata: {
      name: String,
      email: String,
      preferredChannel: {
        type: String,
        enum: ['telegram', 'whatsapp', 'sms'],
        default: 'telegram',
      },
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IUser>('User', UserSchema);
