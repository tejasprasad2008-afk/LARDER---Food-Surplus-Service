import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { config } from './config/env.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import accountRouter from './routes/account.js';
import businessRouter from './routes/business.js';
import listingsRouter from './routes/listings.js';
import pickupRouter from './routes/pickup.js';
import reservationsRouter from './routes/reservations.js';
import { AppError } from './utils/AppError.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://maps.googleapis.com'],
        imgSrc: ["'self'", 'data:', 'https://*.supabase.co', 'https://maps.gstatic.com'],
        connectSrc: ["'self'", 'https://*.supabase.co', 'https://maps.googleapis.com'],
      },
    },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError('Not allowed by CORS', 403, 'CORS_FORBIDDEN'));
    },
    credentials: true,
  })
);

app.use(compression());
app.use(express.json({ limit: '100kb' }));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/account', accountRouter);
app.use('/api/business', businessRouter);
app.use('/api/listings', listingsRouter);
app.use('/api/pickup', pickupRouter);
app.use('/api/reservations', reservationsRouter);

app.use((_req, _res, next) => {
  next(new AppError('Route not found', 404, 'NOT_FOUND'));
});

app.use(errorHandler);

export default app;
