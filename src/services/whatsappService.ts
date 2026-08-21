import axios from 'axios';
import logger from '../utils/logger';

export interface WhatsAppResponse {
  success: boolean;
  messageId?: string;
  error?: string;
}

class WhatsAppService {
  private phoneNumberId: string;
  private accessToken: string;
  private apiUrl: string;
  private apiVersion: string;

  constructor() {
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
    this.apiVersion = process.env.WHATSAPP_API_VERSION || 'v17.0';
    this.apiUrl = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages`;

    if (!this.phoneNumberId || !this.accessToken) {
      logger.warn('WhatsApp credentials not configured');
    }
  }

  /**
   * Send OTP via WhatsApp
   * @param phone - User's phone number (with country code)
   * @param otp - OTP code
   */
  async sendOTP(phone: string, otp: string): Promise<WhatsAppResponse> {
    try {
      if (!this.phoneNumberId || !this.accessToken) {
        throw new Error('WhatsApp credentials not configured');
      }

      // Format phone number for WhatsApp (remove leading 0, add 880 for Bangladesh)
      const formattedPhone = this.formatPhoneNumber(phone);

      const message = this.formatOTPMessage(otp);

      const response = await axios.post(
        this.apiUrl,
        {
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'text',
          text: {
            body: message,
          },
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.data.messages && response.data.messages[0]) {
        logger.info(`OTP sent successfully via WhatsApp to ${formattedPhone}`);
        return {
          success: true,
          messageId: response.data.messages[0].id,
        };
      } else {
        throw new Error('Invalid WhatsApp API response');
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.error?.message || error.message;
      logger.error('WhatsApp OTP send failed:', errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Format phone number for WhatsApp API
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
   * Format OTP message for WhatsApp
   */
  private formatOTPMessage(otp: string): string {
    return `🔐 *Your OTP Verification Code*

Your OTP is: *${otp}*

Valid for: 5 minutes

⚠️ Do not share this code with anyone.

- OTP Platform BD`;
  }

  /**
   * Send OTP using WhatsApp template (if you have an approved template)
   * @param phone - User's phone number
   * @param otp - OTP code
   * @param templateName - Template name
   */
  async sendOTPTemplate(phone: string, otp: string, templateName: string = 'otp_template'): Promise<WhatsAppResponse> {
    try {
      const formattedPhone = this.formatPhoneNumber(phone);

      const response = await axios.post(
        this.apiUrl,
        {
          messaging_product: 'whatsapp',
          to: formattedPhone,
          type: 'template',
          template: {
            name: templateName,
            language: {
              code: 'en',
            },
            components: [
              {
                type: 'body',
                parameters: [
                  {
                    type: 'text',
                    text: otp,
                  },
                ],
              },
            ],
          },
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.data.messages && response.data.messages[0]) {
        logger.info(`OTP sent via WhatsApp template to ${formattedPhone}`);
        return {
          success: true,
          messageId: response.data.messages[0].id,
        };
      }

      throw new Error('Invalid WhatsApp API response');
    } catch (error: any) {
      const errorMessage = error.response?.data?.error?.message || error.message;
      logger.error('WhatsApp template OTP send failed:', errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Check if WhatsApp is configured
   */
  isConfigured(): boolean {
    return !!(this.phoneNumberId && this.accessToken);
  }
}

export default new WhatsAppService();
