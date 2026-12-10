import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import RefreshToken from '../models/RefreshToken.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const MAX_SESSIONS = 10;

const cookieBase = () => ({
  httpOnly: true,
  secure: env.IS_PROD,
  // Frontend va backend turli domenda (Netlify + Render) bo'lsa 'none' kerak; HTTPS bilan ishlaydi
  sameSite: env.IS_PROD ? 'none' : 'lax',
});

export const signAccessToken = (userId) =>
  jwt.sign({ sub: String(userId) }, env.JWT_ACCESS_SECRET, { expiresIn: Math.floor(env.ACCESS_MS / 1000) });

/**
 * Refresh token = JWT { sub, sid (DB yozuv id), jti }.
 * Bazada faqat bcrypt(jti) saqlanadi — token bazadan o'g'irlansa ham ishlatib bo'lmaydi.
 */
export async function createRefreshToken(userId, userAgent = '') {
  const jti = randomUUID();
  const doc = await RefreshToken.create({
    userId,
    tokenHash: await bcrypt.hash(jti, 10),
    userAgent: userAgent.slice(0, 200),
    expiresAt: new Date(Date.now() + env.REFRESH_MS),
  });
  // eski sessiyalarni tozalash
  const old = await RefreshToken.find({ userId }).sort({ expiresAt: -1 }).skip(MAX_SESSIONS).select('_id');
  if (old.length) await RefreshToken.deleteMany({ _id: { $in: old.map((d) => d._id) } });

  return jwt.sign({ sub: String(userId), sid: String(doc._id), jti }, env.JWT_REFRESH_SECRET, {
    expiresIn: Math.floor(env.REFRESH_MS / 1000),
  });
}

/** Refresh tokenni tekshiradi, eskisini o'chiradi (rotation) va yangi juftlik qaytaradi */
export async function rotateRefreshToken(token, userAgent = '') {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, 'Sessiya tugagan, qayta kiring', 'INVALID_REFRESH');
  }
  const doc = await RefreshToken.findById(payload.sid);
  if (!doc || String(doc.userId) !== payload.sub || !(await bcrypt.compare(payload.jti, doc.tokenHash))) {
    throw new ApiError(401, 'Sessiya tugagan, qayta kiring', 'INVALID_REFRESH');
  }
  await doc.deleteOne();
  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'Foydalanuvchi topilmadi', 'INVALID_REFRESH');
  return { user, accessToken: signAccessToken(user._id), refreshToken: await createRefreshToken(user._id, userAgent) };
}

export async function revokeRefreshToken(token) {
  try {
    const payload = jwt.verify(token, env.JWT_REFRESH_SECRET, { ignoreExpiration: true });
    await RefreshToken.deleteOne({ _id: payload.sid });
  } catch {
    /* token yaroqsiz — hech narsa qilinmaydi */
  }
}

export function setAuthCookies(res, accessToken, refreshToken) {
  res.cookie('accessToken', accessToken, { ...cookieBase(), path: '/', maxAge: env.ACCESS_MS });
  res.cookie('refreshToken', refreshToken, { ...cookieBase(), path: '/api/auth', maxAge: env.REFRESH_MS });
}

export function clearAuthCookies(res) {
  res.clearCookie('accessToken', { ...cookieBase(), path: '/' });
  res.clearCookie('refreshToken', { ...cookieBase(), path: '/api/auth' });
}
