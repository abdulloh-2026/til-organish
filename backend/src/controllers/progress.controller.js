import { asyncHandler } from '../utils/asyncHandler.js';
import { getOverview } from '../services/progress.service.js';

// GET /api/progress?language=ru&days=14
export const getProgress = asyncHandler(async (req, res) => {
  const data = await getOverview(req.user, req.validatedQuery, req.tzOffset);
  res.json(data);
});
