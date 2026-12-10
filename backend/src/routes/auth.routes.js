import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as ctrl from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { googleBody, settingsBody } from '../validators/index.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, code: 'RATE_LIMIT', message: 'Juda ko‘p urinish. Birozdan so‘ng qayta urining.' },
});

router.post('/google', authLimiter, validate({ body: googleBody }), ctrl.googleLogin);
router.post('/refresh', authLimiter, ctrl.refresh);
router.post('/logout', ctrl.logout);
router.get('/me', requireAuth, ctrl.me);
router.put('/settings', requireAuth, validate({ body: settingsBody }), ctrl.updateSettings);

export default router;
