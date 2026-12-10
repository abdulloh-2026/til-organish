import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/** Cookie asosidagi autentifikatsiyada CSRF'dan himoya: o'zgartiruvchi so'rovlar faqat ruxsat etilgan frontend originidan */
export function originGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && !env.CLIENT_ORIGINS.includes(origin.replace(/\/$/, ''))) {
    return next(new ApiError(403, 'Bu manbadan so‘rov yuborish taqiqlangan', 'BAD_ORIGIN'));
  }
  next();
}
