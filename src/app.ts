import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import otpRoutes from './routes/otpRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { apiLimiter } from './middleware/rateLimiter';

const app: Application = express();

// Security middleware
app.use(helmet()); // Set security headers
app.use(cors()); // Enable CORS
app.use(mongoSanitize()); // Prevent NoSQL injection

// Body parser middleware
app.use(express.json({ limit: '10kb' })); // Parse JSON bodies
app.use(express.urlencoded({ extended: true, limit: '10kb' })); // Parse URL-encoded bodies

// Request logger
app.use(requestLogger);

// Rate limiting
app.use('/api/', apiLimiter);

// Routes
app.use('/api/v1/otp', otpRoutes);

// Root route
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'OTP Platform BD API',
    version: '1.0.0',
    endpoints: {
      send: 'POST /api/v1/otp/send',
      verify: 'POST /api/v1/otp/verify',
      resend: 'POST /api/v1/otp/resend',
      health: 'GET /api/v1/otp/health',
      stats: 'GET /api/v1/otp/stats',
    },
  });
});

// Health check
app.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

export default app;
