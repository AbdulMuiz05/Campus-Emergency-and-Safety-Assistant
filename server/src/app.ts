import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { ensureDatabase, isDatabaseConnected } from './config/db';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler, notFound } from './middleware/error';
import { ApiError } from './utils/ApiError';
import { maybeRunTimerSweep } from './services/timerScheduler.service';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import emergencyRoutes from './routes/emergency.routes';
import medicalRoutes from './routes/medical.routes';
import incidentRoutes from './routes/incident.routes';
import alertRoutes from './routes/alert.routes';
import lostFoundRoutes from './routes/lostfound.routes';
import claimRoutes from './routes/claim.routes';
import contactRoutes from './routes/contact.routes';
import locationRoutes from './routes/location.routes';
import timerRoutes from './routes/timer.routes';
import notificationRoutes from './routes/notification.routes';
import dashboardRoutes from './routes/dashboard.routes';
import adminRoutes from './routes/admin.routes';
import uploadRoutes from './routes/upload.routes';

const localOrigin = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|exp\.direct|[a-z0-9-]+\.exp\.direct)(:\d+)?$/i;

function corsOrigin(origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) {
  if (!origin) return callback(null, true);
  if (env.clientUrls.includes(origin)) return callback(null, true);
  if (!env.isProduction && localOrigin.test(origin)) return callback(null, true);
  return callback(new Error('Not allowed by CORS'));
}

export interface CreateAppOptions {
  /** Serverless runtimes have no boot phase, so each request ensures the DB connection. */
  awaitDatabase?: boolean;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  if (!env.isTest) app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      message: 'Campus Safety API is running',
      data: {
        status: 'ok',
        database: isDatabaseConnected() ? 'connected' : 'disconnected',
        environment: env.nodeEnv,
        uptime: Math.round(process.uptime()),
      },
    });
  });

  app.use('/api', apiLimiter);

  if (options.awaitDatabase) {
    app.use(async (_req, _res, next) => {
      try {
        await ensureDatabase();
        maybeRunTimerSweep();
        next();
      } catch (error) {
        console.error('[db] Connection unavailable:', (error as Error).message);
        next(new ApiError(503, 'The service is temporarily unavailable. Please try again.'));
      }
    });
  }

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/emergencies', emergencyRoutes);
  app.use('/api/medical', medicalRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use('/api/alerts', alertRoutes);
  app.use('/api/lost-found', lostFoundRoutes);
  app.use('/api/claims', claimRoutes);
  app.use('/api/contacts', contactRoutes);
  app.use('/api/locations', locationRoutes);
  app.use('/api/safety-timer', timerRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/uploads', uploadRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

// Vercel's Express integration looks for a default export (app.ts/index.ts).
// Local development still uses createApp() explicitly from src/index.ts.
const serverlessApp = createApp({ awaitDatabase: env.isVercel });
export default serverlessApp;
