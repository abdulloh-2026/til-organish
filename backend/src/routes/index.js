import { Router } from 'express';
import authRoutes from './auth.routes.js';
import vocabularyRoutes from './vocabulary.routes.js';
import progressRoutes from './progress.routes.js';
import aiRoutes from './ai.routes.js';
import homeworkRoutes from './homework.routes.js';

const router = Router();
router.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
router.use('/auth', authRoutes);
router.use('/vocabulary', vocabularyRoutes);
router.use('/progress', progressRoutes);
router.use('/ai', aiRoutes);
router.use('/homework', homeworkRoutes);

export default router;
