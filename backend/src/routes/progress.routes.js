import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { progressQuery } from '../validators/index.js';
import { getProgress } from '../controllers/progress.controller.js';

const router = Router();
router.get('/', requireAuth, validate({ query: progressQuery }), getProgress);
export default router;
