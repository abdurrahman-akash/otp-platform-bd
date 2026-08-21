import axios from 'axios';
import logger from '../utils/logger';

export interface SMSResponse {
  success: boolean;
  messageId?: string;
  error?: string;
}

class SMSService {
  private apiUrl: string;
  private apiToken: string;
  private sid: string;
  private senderId: string;

  constructor() {
    this.apiUrl = process.env.SMS_API_URL || 'https://smsplus.sslwireless.com/api/v3/send-sms';
    this.apiToken = process.env.SMS_API_TOKEN || '';
    this.sid = process.env.SMS_SID || '';
    this.senderId = process.env.SMS_SENDER_ID || 'OTP-BD';

    if (!this.apiToken || !this.sid) {
      logger.warn('SMS API credentials not configured');
    }
  }

  /**
   * Send OTP via SSL Wireless SMS
   * @param phone - User's phone number
   * @param otp - OTP code
   */
  async sendOTP(phone: string, otp: string): Promise<SMSResponse> {
    try {
      if (!this.apiToken || !this.sid) {
        throw new Error('SMS API credentials not configured');
      }

      const message = this.formatOTPMessage(otp);
      const formattedPhone = this.formatPhoneNumber(phone);

      const response = await axios.post(
        this.apiUrl,
        {
          api_token: this.apiToken,
          sid: this.sid,
          sms: message,
          msisdn: formattedPhone,
          csms_id: this.generateCSMSId(),
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        }
      );

      // SSL Wireless response format
      if (response.data.status === 'SUCCESS' || response.data.status_code === 200) {
        logger.info(`OTP sent successfully via SMS to ${formattedPhone}`);
        return {
          success: true,
          messageId: response.data.smsId || response.data.request_id,
        };
      } else {
        throw new Error(response.data.error_message || 'SMS API error');
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.error_message || error.message;
      logger.error('SMS OTP send failed:', errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Send OTP via alternative SMS gateway (generic)
   */
  async sendOTPGeneric(phone: string, otp: string): Promise<SMSResponse> {
    try {
      const message = this.formatOTPMessage(otp);
      const formattedPhone = this.formatPhoneNumber(phone);

      // Generic SMS API call - adjust according to your provider
      const response = await axios.get(this.apiUrl, {
        params: {
          user: process.env.SMS_USERNAME,
          pass: process.env.SMS_PASSWORD,
          sender: this.senderId,
          phone: formattedPhone,
          text: message,
        },
      });

      logger.info(`OTP sent via generic SMS API to ${formattedPhone}`);
      return {
        success: true,
        messageId: response.data.messageId || 'generic-sms-id',
      };
    } catch (error: any) {
      logger.error('Generic SMS send failed:', error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Format phone number for SMS API
   * Bangladesh: 01XXXXXXXXX -> 8801XXXXXXXXX
   */
  private formatPhoneNumber(phone: string): string {
    let formatted = phone.replace(/\D/g, '');
    
    // If starts with 0, replace with 880
    if (formatted.startsWith('0')) {
      formatted = '880' + formatted.substring(1);
    }
    
    // If doesn't start with 880, add it
    if (!formatted.startsWith('880')) {
      formatted = '880' + formatted;
    }
    
    return formatted;
  }

  /**
   * Format OTP message for SMS
   */
  private formatOTPMessage(otp: string): string {
    return `Your OTP is: ${otp}. Valid for 5 minutes. Do not share. - OTP Platform BD`;
  }

  /**
   * Generate unique CSMS ID
   */
  private generateCSMSId(): string {
    return `OTP-${Date.now()}-${Math.random().toString(36).substring(7)}`;
  }

  /**
   * Check SMS balance (SSL Wireless specific)
   */
  async checkBalance(): Promise<any> {
    try {
      const balanceUrl = process.env.SMS_BALANCE_URL || 'https://smsplus.sslwireless.com/api/v3/balance';
      
      const response = await axios.post(
        balanceUrl,
        {
          api_token: this.apiToken,
          sid: this.sid,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      logger.info('SMS Balance:', response.data);
      return response.data;
    } catch (error: any) {
      logger.error('Failed to check SMS balance:', error.message);
      return null;
    }
  }

  /**
   * Check if SMS service is configured
   */
  isConfigured(): boolean {
    return !!(this.apiToken && this.sid);
  }
}

export default new SMSService();
