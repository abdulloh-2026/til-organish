import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  signAccessToken, createRefreshToken, rotateRefreshToken, revokeRefreshToken, setAuthCookies, clearAuthCookies,
} from '../services/token.service.js';

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

export const publicUser = (u) => ({
  id: u._id,
  googleId: u.googleId,
  name: u.name,
  email: u.email,
  avatar: u.avatar,
  settings: {
    defaultLanguage: u.settings?.defaultLanguage || 'ru',
    dailyGoal: u.settings?.dailyGoal || 10,
    levels: u.settings?.levels || {},
  },
  createdAt: u.createdAt,
});

// POST /api/auth/google  { credential }  — Google Identity Services bergan ID token
export const googleLogin = asyncHandler(async (req, res) => {
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: req.body.credential, audience: env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, 'Google tokeni yaroqsiz yoki muddati o‘tgan', 'INVALID_GOOGLE_TOKEN');
  }
  if (!payload?.sub || !payload.email || !payload.email_verified) {
    throw new ApiError(401, 'Google hisobingiz emaili tasdiqlanmagan', 'EMAIL_NOT_VERIFIED');
  }

  let user = await User.findOne({ googleId: payload.sub });
  if (!user) user = await User.findOne({ email: payload.email.toLowerCase() });
  if (!user) {
    user = new User({ googleId: payload.sub, email: payload.email, name: payload.name || payload.email, avatar: payload.picture || '' });
  }
  user.googleId = payload.sub;
  user.name = payload.name || user.name;
  user.avatar = payload.picture || user.avatar;
  await user.save();

  const refresh = await createRefreshToken(user._id, req.headers['user-agent']);
  setAuthCookies(res, signAccessToken(user._id), refresh);
  res.json({ user: publicUser(user) });
});

// POST /api/auth/refresh
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw new ApiError(401, 'Refresh token topilmadi', 'INVALID_REFRESH');
  try {
    const { user, accessToken, refreshToken } = await rotateRefreshToken(token, req.headers['user-agent']);
    setAuthCookies(res, accessToken, refreshToken);
    res.json({ user: publicUser(user) });
  } catch (err) {
    clearAuthCookies(res);
    throw err;
  }
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  if (req.cookies?.refreshToken) await revokeRefreshToken(req.cookies.refreshToken);
  clearAuthCookies(res);
  res.json({ success: true });
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => res.json({ user: publicUser(req.user) }));

// PUT /api/auth/settings
export const updateSettings = asyncHandler(async (req, res) => {
  const { defaultLanguage, dailyGoal, levels } = req.body;
  const u = req.user;
  if (defaultLanguage) u.settings.defaultLanguage = defaultLanguage;
  if (dailyGoal) u.settings.dailyGoal = dailyGoal;
  if (levels) {
    u.settings.levels = { ...(u.settings.levels || {}), ...levels };
    u.markModified('settings.levels');
  }
  await u.save();
  res.json({ user: publicUser(u) });
});
