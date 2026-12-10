import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as v from '../validators/index.js';
import * as ctrl from '../controllers/vocabulary.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/', validate({ query: v.vocabQuery }), ctrl.list);
router.post('/', validate({ body: v.vocabCreate }), ctrl.create);
// Aniq yo'llar :id dan oldin turishi kerak
router.get('/flashcards', validate({ query: v.flashcardQuery }), ctrl.flashcards);
router.post('/bulk', validate({ body: v.vocabBulk }), ctrl.bulkCreate);
router.put('/:id', validate({ params: v.idParams, body: v.vocabUpdate }), ctrl.update);
router.delete('/:id', validate({ params: v.idParams }), ctrl.remove);
router.post('/:id/review', validate({ params: v.idParams, body: v.reviewBody }), ctrl.review);

export default router;
