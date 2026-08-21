# 🇧🇩 Multi-Channel OTP Platform for Bangladesh

A production-ready OTP (One-Time Password) microservice built with Node.js, TypeScript, Express.js, MongoDB, Redis, and BullMQ. This platform provides secure OTP delivery through multiple channels with intelligent fallback mechanisms.

## 🌟 Features

- ✅ **Multi-Channel Delivery**: Telegram → WhatsApp → SMS (intelligent fallback)
- ✅ **Cost-Effective**: Minimizes SMS costs by prioritizing free channels
- ✅ **Secure**: Hash-based phone storage, rate limiting, and attempt tracking
- ✅ **Scalable**: Queue-based architecture with BullMQ
- ✅ **Production-Ready**: Comprehensive logging, error handling, and monitoring
- ✅ **Bangladesh-Optimized**: Built specifically for BD phone numbers and providers

## 📋 Table of Contents

- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Configuration](#configuration)
- [API Endpoints](#api-endpoints)
- [Usage Examples](#usage-examples)
- [Running the Application](#running-the-application)
- [Project Structure](#project-structure)
- [Security Features](#security-features)
- [Monitoring](#monitoring)

## 🛠️ Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Databases**: 
  - MongoDB (User metadata & OTP logs)
  - Redis (OTP storage & caching)
- **Queue**: BullMQ
- **Messaging**:
  - Telegram Bot API
  - WhatsApp Cloud API
  - SSL Wireless SMS Gateway
- **Security**: Helmet, CORS, Rate Limiting, Sanitization
- **Logging**: Winston

## 📦 Installation

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- Redis (v6 or higher)
- npm or yarn

### Steps

1. **Clone the repository**
```bash
git clone <repository-url>
cd otp_platform_bd
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Build TypeScript**
```bash
npm run build
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Server
NODE_ENV=development
PORT=3000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/otp_platform

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Security
PHONE_HASH_SALT=your-secure-random-salt

# Telegram Bot
TELEGRAM_BOT_TOKEN=your-telegram-bot-token

# WhatsApp Cloud API
WHATSAPP_PHONE_NUMBER_ID=your-phone-number-id
WHATSAPP_ACCESS_TOKEN=your-access-token
WHATSAPP_API_VERSION=v17.0

# SMS Gateway (SSL Wireless)
SMS_API_URL=https://smsplus.sslwireless.com/api/v3/send-sms
SMS_API_TOKEN=your-api-token
SMS_SID=your-sid
SMS_SENDER_ID=OTP-BD
```

### Setting Up Services

#### 1. Telegram Bot

1. Create a bot via [@BotFather](https://t.me/botfather)
2. Get your bot token
3. Add it to `.env` as `TELEGRAM_BOT_TOKEN`

#### 2. WhatsApp Cloud API

1. Create a Meta Developer account
2. Set up WhatsApp Business API
3. Get Phone Number ID and Access Token
4. Add credentials to `.env`

#### 3. SSL Wireless SMS

1. Register at [SSL Wireless](https://sslwireless.com/)
2. Get API credentials (API Token, SID)
3. Add credentials to `.env`

## 🚀 API Endpoints

### Send OTP
```http
POST /api/v1/otp/send
Content-Type: application/json

{
  "phone": "01712345678",
  "telegramId": "123456789" // Optional
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "data": {
    "remainingAttempts": 2,
    "expiresIn": 300
  }
}
```

### Verify OTP
```http
POST /api/v1/otp/verify
Content-Type: application/json

{
  "phone": "01712345678",
  "otp": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP verified successfully"
}
```

### Resend OTP
```http
POST /api/v1/otp/resend
Content-Type: application/json

{
  "phone": "01712345678",
  "telegramId": "123456789" // Optional
}
```

### Health Check
```http
GET /api/v1/otp/health
```

### Queue Statistics (Monitoring)
```http
GET /api/v1/otp/stats
```

## 💡 Usage Examples

### Node.js/JavaScript
```javascript
const axios = require('axios');

// Send OTP
async function sendOTP(phone) {
  try {
    const response = await axios.post('http://localhost:3000/api/v1/otp/send', {
      phone: phone
    });
    console.log(response.data);
  } catch (error) {
    console.error(error.response.data);
  }
}

// Verify OTP
async function verifyOTP(phone, otp) {
  try {
    const response = await axios.post('http://localhost:3000/api/v1/otp/verify', {
      phone: phone,
      otp: otp
    });
    console.log(response.data);
  } catch (error) {
    console.error(error.response.data);
  }
}

sendOTP('01712345678');
verifyOTP('01712345678', '123456');
```

### cURL
```bash
# Send OTP
curl -X POST http://localhost:3000/api/v1/otp/send \
  -H "Content-Type: application/json" \
  -d '{"phone":"01712345678"}'

# Verify OTP
curl -X POST http://localhost:3000/api/v1/otp/verify \
  -H "Content-Type: application/json" \
  -d '{"phone":"01712345678","otp":"123456"}'
```

## 🏃 Running the Application

### Development Mode

**Terminal 1 - API Server:**
```bash
npm run dev
```

**Terminal 2 - Worker:**
```bash
npm run dev:worker
```

### Production Mode

```bash
# Build TypeScript
npm run build

# Start API Server
npm start

# Start Worker (in separate terminal)
npm run worker
```

### Using PM2 (Recommended for Production)

```bash
# Install PM2
npm install -g pm2

# Start API Server
pm2 start dist/server.js --name otp-api

# Start Worker
pm2 start dist/workers/otpWorker.js --name otp-worker

# View logs
pm2 logs

# Monitor
pm2 monit
```

## 📁 Project Structure

```
otp_platform_bd/
├── src/
│   ├── config/
│   │   ├── redis.ts           # Redis connection
│   │   ├── db.ts              # MongoDB connection
│   │   └── bullmq.ts          # BullMQ configuration
│   ├── controllers/
│   │   └── otpController.ts   # OTP endpoints logic
│   ├── services/
│   │   ├── otpService.ts      # OTP business logic
│   │   ├── telegramService.ts # Telegram integration
│   │   ├── whatsappService.ts # WhatsApp integration
│   │   └── smsService.ts      # SMS integration
│   ├── queues/
│   │   └── otpQueue.ts        # BullMQ queue setup
│   ├── workers/
│   │   └── otpWorker.ts       # Message delivery worker
│   ├── routes/
│   │   └── otpRoutes.ts       # API routes
│   ├── middleware/
│   │   ├── rateLimiter.ts     # Rate limiting
│   │   ├── errorHandler.ts    # Error handling
│   │   ├── requestLogger.ts   # Request logging
│   │   └── validator.ts       # Input validation
│   ├── utils/
│   │   ├── generateOtp.ts     # OTP generation
│   │   ├── hashPhone.ts       # Phone hashing
│   │   └── logger.ts          # Winston logger
│   ├── models/
│   │   ├── otpLogModel.ts     # OTP log schema
│   │   └── userModel.ts       # User schema
│   ├── app.ts                 # Express app setup
│   └── server.ts              # Server entry point
├── logs/                      # Application logs
├── dist/                      # Compiled JavaScript
├── .env.example              # Environment template
├── tsconfig.json             # TypeScript config
├── package.json              # Dependencies
└── README.md                 # Documentation
```

## 🔐 Security Features

- **Phone Hashing**: Phone numbers are hashed before storage
- **Rate Limiting**: 
  - 5 OTP requests per 15 minutes per IP
  - 10 verify attempts per 15 minutes per IP
- **Attempt Tracking**:
  - Max 3 send attempts per 5 minutes
  - Max 5 verification attempts
- **OTP Expiry**: 5-minute validity
- **Input Sanitization**: MongoDB injection prevention
- **Security Headers**: Helmet.js integration
- **CORS**: Configurable cross-origin policies

## 📊 Monitoring

### Queue Statistics
```bash
curl http://localhost:3000/api/v1/otp/stats
```

Response:
```json
{
  "success": true,
  "data": {
    "waiting": 5,
    "active": 2,
    "completed": 150,
    "failed": 3,
    "delayed": 0
  }
}
```

### Logs
Logs are stored in the `logs/` directory:
- `combined.log` - All logs
- `error.log` - Error logs only
- `exceptions.log` - Uncaught exceptions
- `rejections.log` - Unhandled promise rejections

## 🔄 Delivery Flow

1. User requests OTP
2. System generates 6-digit secure OTP
3. OTP stored in Redis (5-min expiry)
4. Job added to BullMQ queue
5. Worker processes job:
   - Try Telegram (if Telegram ID available) ✅
   - If failed → Try WhatsApp ✅
   - If failed → Try SMS (fallback) ✅
6. Update log in MongoDB
7. Return success/failure response

## 🧪 Testing

### Manual Testing
```bash
# Send OTP
curl -X POST http://localhost:3000/api/v1/otp/send \
  -H "Content-Type: application/json" \
  -d '{"phone":"01712345678"}'

# Verify OTP (use OTP from logs or message)
curl -X POST http://localhost:3000/api/v1/otp/verify \
  -H "Content-Type: application/json" \
  -d '{"phone":"01712345678","otp":"123456"}'
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📄 License

MIT License

## 🆘 Support

For issues and questions:
- Create an issue in the repository
- Contact: [your-email@example.com]

## 🚀 Future Enhancements

- [ ] Add more SMS providers
- [ ] Implement WebSocket for real-time updates
- [ ] Add admin dashboard
- [ ] Support for email OTP
- [ ] Multi-language support
- [ ] Analytics and reporting
- [ ] Docker containerization
- [ ] Kubernetes deployment configs

---

**Built with ❤️ for Bangladesh**
