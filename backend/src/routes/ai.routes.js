import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { uploadImage, verifyImage } from '../middleware/upload.js';
import * as v from '../validators/index.js';
import * as ctrl from '../controllers/ai.controller.js';

const router = Router();
router.use(requireAuth);

// Har bir foydalanuvchiga daqiqasiga 30 ta AI so'rovi (xarajatni nazorat qilish uchun)
const aiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, code: 'RATE_LIMIT', message: 'AI so‘rovlari juda tez-tez. Bir daqiqadan so‘ng urinib ko‘ring.' },
});

router.get('/status', ctrl.status);
router.get('/chat/history', validate({ query: v.historyQuery }), ctrl.history);
router.delete('/chat/history', validate({ query: v.historyQuery }), ctrl.clearHistory);

router.post('/chat', aiLimiter, validate({ body: v.chatBody }), ctrl.chat);
router.post('/image', aiLimiter, uploadImage, verifyImage, validate({ body: v.imageBody }), ctrl.image);
router.post('/vocabulary', aiLimiter, validate({ body: v.aiVocabBody }), ctrl.vocabulary);
router.post('/homework', aiLimiter, validate({ body: v.aiHomeworkBody }), ctrl.homework);
router.post('/explain', aiLimiter, validate({ body: v.explainBody }), ctrl.explain);
router.post('/translate', aiLimiter, validate({ body: v.translateBody }), ctrl.translate);

export default router;