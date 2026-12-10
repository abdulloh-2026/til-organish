import 'dotenv/config';
import { parseDuration } from '../utils/duration.js';

const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'GOOGLE_CLIENT_ID', 'CLIENT_URL'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length && process.env.NODE_ENV !== 'test') {
  console.error(`❌ .env faylida quyidagilar yetishmayapti: ${missing.join(', ')}`);
  console.error('   backend/.env.example faylini .env ga nusxalab, to‘ldiring (README ga qarang).');
  process.exit(1);
}

const stripSlash = (s) => s.trim().replace(/\/$/, '');

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  ACCESS_EXPIRES: process.env.ACCESS_EXPIRES || '15m',
  REFRESH_EXPIRES: process.env.REFRESH_EXPIRES || '30d',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  CLIENT_ORIGINS: (process.env.CLIENT_URL || '').split(',').map(stripSlash).filter(Boolean),
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || '',
  AI_PROVIDER: (process.env.AI_PROVIDER || 'anthropic').toLowerCase(), // anthropic | gemini
  AI_API_URL:
    process.env.AI_API_URL ||
    ((process.env.AI_PROVIDER || '').toLowerCase() === 'gemini'
      ? 'https://generativelanguage.googleapis.com/v1beta'
      : 'https://api.anthropic.com/v1/messages'),
  AI_SECOND_CHECK: (process.env.AI_SECOND_CHECK ?? 'true') !== 'false',
  MAX_IMAGE_MB: Number(process.env.MAX_IMAGE_MB) || 5,
};
env.IS_PROD = env.NODE_ENV === 'production';
env.ACCESS_MS = parseDuration(env.ACCESS_EXPIRES);
env.REFRESH_MS = parseDuration(env.REFRESH_EXPIRES);