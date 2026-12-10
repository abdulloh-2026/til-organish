import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/** Access tokenni HttpOnly cookie (yoki Bearer header) dan o'qiydi va req.user ni o'rnatadi */
export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  const token = req.cookies?.accessToken || (header?.startsWith('Bearer ') ? header.slice(7) : null);
  if (!token) throw new ApiError(401, 'Tizimga kirish talab qilinadi', 'UNAUTHENTICATED');

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    throw new ApiError(401, expired ? 'Sessiya muddati tugadi' : 'Token yaroqsiz', expired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'Foydalanuvchi topilmadi', 'UNAUTHENTICATED');
  req.user = user;
  req.tzOffset = Number.parseInt(req.headers['x-tz-offset'], 10) || 0;
  next();
});
