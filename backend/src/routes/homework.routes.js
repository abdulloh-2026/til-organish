import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as v from '../validators/index.js';
import * as ctrl from '../controllers/homework.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', validate({ query: v.homeworkQuery }), ctrl.list);
router.post('/', validate({ body: v.homeworkCreate }), ctrl.create);
router.get('/:id', validate({ params: v.idParams }), ctrl.getOne);
router.post('/:id/submit', validate({ params: v.idParams, body: v.homeworkSubmit }), ctrl.submit);
router.post('/:id/retry', validate({ params: v.idParams, body: v.homeworkRetry }), ctrl.retry);
router.delete('/:id', validate({ params: v.idParams }), ctrl.remove);

export default router;
