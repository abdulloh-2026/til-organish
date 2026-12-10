import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';
import { originGuard } from './middleware/originGuard.js';

const app = express();
app.set('trust proxy', 1); // Render / Netlify proxy ortida

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || env.CLIENT_ORIGINS.includes(origin.replace(/\/$/, ''))),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
if (env.NODE_ENV !== 'test') app.use(morgan(env.IS_PROD ? 'combined' : 'dev'));

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, code: 'RATE_LIMIT', message: 'So‘rovlar juda ko‘p. Birozdan so‘ng urinib ko‘ring.' },
  })
);
app.use('/api', originGuard);
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
