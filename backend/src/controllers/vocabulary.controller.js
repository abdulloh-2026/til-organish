import Vocabulary from '../models/Vocabulary.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, wordKey, shuffle } from '../utils/text.js';
import { recordActivity, syncLearnedWords } from '../services/progress.service.js';

const DAY = 86_400_000;
const BOX_INTERVALS_DAYS = [0, 1, 2, 4, 8, 16]; // Leitner qutilari
const LEARNED_BOX = 3; // shu qutiga yetganda so'z "yodlangan" deb belgilanadi

// GET /api/vocabulary?language=ru&q=&status=&sort=&page=&limit=
export const list = asyncHandler(async (req, res) => {
  const { language, q, status, partOfSpeech, sort, page, limit } = req.validatedQuery;
  const filter = { userId: req.user._id, language };
  if (status === 'learned') filter.isLearned = true;
  if (status === 'unlearned') filter.isLearned = false;
  if (partOfSpeech) filter.partOfSpeech = partOfSpeech;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ word: rx }, { translation: rx }, { example: rx }];
  }
  const sorts = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, alpha: { wordKey: 1 }, hard: { 'srs.wrong': -1, createdAt: -1 } };
  const base = { userId: req.user._id, language };
  const [items, total, parts, all, learned] = await Promise.all([
    Vocabulary.find(filter).sort(sorts[sort]).skip((page - 1) * limit).limit(limit).select('-wordKey'),
    Vocabulary.countDocuments(filter),
    Vocabulary.distinct('partOfSpeech', base),
    Vocabulary.countDocuments(base),
    Vocabulary.countDocuments({ ...base, isLearned: true }),
  ]);
  res.json({
    items, total, page, pages: Math.max(1, Math.ceil(total / limit)),
    partsOfSpeech: parts.filter(Boolean).sort(),
    counts: { total: all, learned, unlearned: all - learned },
  });
});

// POST /api/vocabulary
export const create = asyncHandler(async (req, res) => {
  const key = wordKey(req.body.word);
  const dup = await Vocabulary.findOne({ userId: req.user._id, language: req.body.language, wordKey: key }).select('_id word');
  if (dup) throw new ApiError(409, `"${dup.word}" so‘zi bu lug‘atda allaqachon bor`, 'DUPLICATE', { id: dup._id });
  const item = await Vocabulary.create({ ...req.body, userId: req.user._id });
  res.status(201).json({ item });
});

// POST /api/vocabulary/bulk  — AI taklif qilgan so'zlarni saqlash (takrorlari o'tkazib yuboriladi)
export const bulkCreate = asyncHandler(async (req, res) => {
  const { language, words } = req.body;
  const userId = req.user._id;
  const keyed = [];
  const seen = new Set();
  for (const w of words) {
    const k = wordKey(w.word);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    keyed.push({ ...w, wordKey: k });
  }
  const existing = await Vocabulary.find({ userId, language, wordKey: { $in: keyed.map((w) => w.wordKey) } }).select('wordKey');
  const existingKeys = new Set(existing.map((e) => e.wordKey));
  const fresh = keyed.filter((w) => !existingKeys.has(w.wordKey));
  let added = [];
  if (fresh.length) {
    added = await Vocabulary.insertMany(fresh.map((w) => ({ ...w, userId, language })), { ordered: false });
  }
  res.status(201).json({ added: added.length, skipped: words.length - added.length, items: added });
});

// PUT /api/vocabulary/:id
export const update = asyncHandler(async (req, res) => {
  const item = await Vocabulary.findOne({ _id: req.params.id, userId: req.user._id });
  if (!item) throw new ApiError(404, 'So‘z topilmadi', 'NOT_FOUND');

  const { isLearned, ...fields } = req.body;
  if (fields.word && wordKey(fields.word) !== item.wordKey) {
    const dup = await Vocabulary.findOne({ userId: req.user._id, language: item.language, wordKey: wordKey(fields.word), _id: { $ne: item._id } });
    if (dup) throw new ApiError(409, `"${dup.word}" so‘zi allaqachon mavjud`, 'DUPLICATE');
  }
  Object.assign(item, fields);

  let learnedChanged = false;
  if (typeof isLearned === 'boolean' && isLearned !== item.isLearned) {
    item.isLearned = isLearned;
    item.learnedAt = isLearned ? new Date() : null;
    if (!isLearned) {
      item.srs.box = 0; // "yodlanmagan" deb belgilansa — qaytadan o'rganiladi
      item.srs.nextReview = null;
    }
    learnedChanged = true;
  }
  await item.save();
  if (learnedChanged) {
    if (item.isLearned) await recordActivity(req.user._id, item.language, { learned: 1 }, req.tzOffset);
    await syncLearnedWords(req.user._id, item.language);
  }
  res.json({ item });
});

// DELETE /api/vocabulary/:id
export const remove = asyncHandler(async (req, res) => {
  const item = await Vocabulary.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!item) throw new ApiError(404, 'So‘z topilmadi', 'NOT_FOUND');
  await syncLearnedWords(req.user._id, item.language);
  res.json({ success: true });
});

// GET /api/vocabulary/flashcards?language=&mode=smart|all|unlearned&limit=20
// Qiyin (ko'p xato qilingan) va muddati kelgan so'zlar ko'proq chiqadi.
export const flashcards = asyncHandler(async (req, res) => {
  const { language, mode, limit } = req.validatedQuery;
  const filter = { userId: req.user._id, language };
  if (mode === 'unlearned') filter.isLearned = false;
  const words = await Vocabulary.find(filter).limit(1000).select('-wordKey');
  const now = Date.now();

  const scored = words.map((w) => {
    const next = w.srs?.nextReview ? w.srs.nextReview.getTime() : 0;
    const overdueDays = w.srs?.nextReview ? Math.max(0, (now - next) / DAY) : 2; // hali ko'rilmagan so'z
    const wrong = w.srs?.wrong || 0;
    const correct = w.srs?.correct || 0;
    let score = Math.min(overdueDays, 10) + wrong * 1.5 - correct * 0.3 + (w.isLearned ? 0 : 1.5) + Math.random() * 1.5;
    if (mode === 'smart' && w.srs?.nextReview && next > now) score -= 100; // vaqti hali kelmagan so'zlar oxirida
    return { w, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const cards = shuffle(scored.slice(0, limit).map((s) => s.w));
  res.json({ cards, total: words.length });
});

// POST /api/vocabulary/:id/review  { known }
export const review = asyncHandler(async (req, res) => {
  const item = await Vocabulary.findOne({ _id: req.params.id, userId: req.user._id });
  if (!item) throw new ApiError(404, 'So‘z topilmadi', 'NOT_FOUND');
  const { known } = req.body;
  const now = new Date();
  let newlyLearned = false;

  if (known) {
    item.srs.box = Math.min((item.srs.box || 0) + 1, BOX_INTERVALS_DAYS.length - 1);
    item.srs.correct += 1;
    item.srs.nextReview = new Date(now.getTime() + BOX_INTERVALS_DAYS[item.srs.box] * DAY);
    if (item.srs.box >= LEARNED_BOX && !item.isLearned) {
      item.isLearned = true;
      item.learnedAt = now;
      newlyLearned = true;
    }
  } else {
    item.srs.box = 0;
    item.srs.wrong += 1;
    item.srs.nextReview = new Date(now.getTime() + 10 * 60_000); // tez orada qayta chiqadi
  }
  item.srs.lastReviewed = now;
  await item.save();

  await recordActivity(req.user._id, item.language, { reviewed: 1, learned: newlyLearned ? 1 : 0 }, req.tzOffset);
  if (newlyLearned) await syncLearnedWords(req.user._id, item.language);
  res.json({ item, newlyLearned });
});
