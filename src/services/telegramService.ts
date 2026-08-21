import axios from 'axios';
import logger from '../utils/logger';

export interface TelegramResponse {
  success: boolean;
  messageId?: number;
  error?: string;
}

class TelegramService {
  private botToken: string;
  private apiUrl: string;

  constructor() {
    this.botToken = process.env.TELEGRAM_BOT_TOKEN || '';
    this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
    
    if (!this.botToken) {
      logger.warn('Telegram Bot Token not configured');
    }
  }

  /**
   * Send OTP via Telegram
   * @param telegramId - User's Telegram ID
   * @param otp - OTP code
   * @param phone - User's phone number
   */
  async sendOTP(telegramId: string, otp: string, phone: string): Promise<TelegramResponse> {
    try {
      if (!this.botToken) {
        throw new Error('Telegram Bot Token not configured');
      }

      const message = this.formatOTPMessage(otp, phone);

      const response = await axios.post(`${this.apiUrl}/sendMessage`, {
        chat_id: telegramId,
        text: message,
        parse_mode: 'HTML',
      });

      if (response.data.ok) {
        logger.info(`OTP sent successfully via Telegram to ${telegramId}`);
        return {
          success: true,
          messageId: response.data.result.message_id,
        };
      } else {
        throw new Error(response.data.description || 'Unknown Telegram API error');
      }
    } catch (error: any) {
      logger.error('Telegram OTP send failed:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Format OTP message for Telegram
   */
  private formatOTPMessage(otp: string, phone: string): string {
    return `
🔐 <b>Your OTP Verification Code</b>

Your OTP is: <b>${otp}</b>

Valid for: 5 minutes
Phone: ${phone}

⚠️ Do not share this code with anyone.

- OTP Platform BD
    `.trim();
  }

  /**
   * Get user info from Telegram
   */
  async getUserInfo(telegramId: string): Promise<any> {
    try {
      const response = await axios.post(`${this.apiUrl}/getChat`, {
        chat_id: telegramId,
      });

      if (response.data.ok) {
        return response.data.result;
      }
      return null;
    } catch (error: any) {
      logger.error('Failed to get Telegram user info:', error.message);
      return null;
    }
  }

  /**
   * Check if bot token is configured
   */
  isConfigured(): boolean {
    return !!this.botToken;
  }
}

export default new TelegramService();
