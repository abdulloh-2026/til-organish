import Homework from '../models/Homework.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isAnswerCorrect } from '../utils/text.js';
import { gradeSentences } from '../services/ai/homeworkAI.js';
import { recordActivity } from '../services/progress.service.js';

/** Bajarilmagan vazifada to'g'ri javoblar mijozga yuborilmaydi (cheating oldini olish) */
export function sanitizeHomework(hw) {
  const o = hw.toObject ? hw.toObject() : hw;
  const done = o.status === 'completed';
  return {
    ...o,
    questions: o.questions.map((q) =>
      done ? q : { _id: q._id, type: q.type, prompt: q.prompt, options: q.options, word: q.word }
    ),
  };
}

const own = (req) => ({ _id: req.params.id, userId: req.user._id });

// GET /api/homework?language=&status=
export const list = asyncHandler(async (req, res) => {
  const { language, status, limit } = req.validatedQuery;
  const filter = { userId: req.user._id, ...(language ? { language } : {}), ...(status ? { status } : {}) };
  const items = await Homework.find(filter).sort({ createdAt: -1 }).limit(limit).select('-questions.answer -questions.acceptedAnswers -questions.explanation');
  res.json({
    items: items.map((h) => {
      const o = h.toObject();
      return { ...o, questionCount: o.questions.length, questions: undefined };
    }),
  });
});

// GET /api/homework/:id
export const getOne = asyncHandler(async (req, res) => {
  const hw = await Homework.findOne(own(req));
  if (!hw) throw new ApiError(404, 'Vazifa topilmadi', 'NOT_FOUND');
  res.json({ homework: sanitizeHomework(hw) });
});

// POST /api/homework  — qo'lda vazifa yaratish
export const create = asyncHandler(async (req, res) => {
  const { language, title, type, questions } = req.body;
  for (const q of questions) {
    if (q.type === 'choice' && (q.options.length < 2 || !q.options.includes(q.answer))) {
      throw new ApiError(400, '"choice" savolida kamida 2 ta variant bo‘lishi va javob ularning biri bo‘lishi kerak', 'VALIDATION_ERROR');
    }
  }
  const hw = await Homework.create({ userId: req.user._id, language, title, type, source: 'manual', questions });
  res.status(201).json({ homework: sanitizeHomework(hw) });
});

// POST /api/homework/:id/submit
export const submit = asyncHandler(async (req, res) => {
  const hw = await Homework.findOne(own(req));
  if (!hw) throw new ApiError(404, 'Vazifa topilmadi', 'NOT_FOUND');
  if (hw.status === 'completed') throw new ApiError(409, 'Bu vazifa allaqachon topshirilgan. "Qayta ishlash" tugmasidan foydalaning.', 'ALREADY_COMPLETED');

  const given = new Map(req.body.answers.map((a) => [a.questionId, a.answer]));
  const details = [];
  const toGrade = [];

  hw.questions.forEach((q, index) => {
    const userAnswer = (given.get(String(q._id)) ?? '').trim();
    const base = { questionId: q._id, userAnswer, correctAnswer: q.answer, explanation: q.explanation, feedback: '' };
    if (q.type === 'sentence' && userAnswer && !isAnswerCorrect(userAnswer, q)) {
      details[index] = { ...base, isCorrect: false };
      toGrade.push({ index, i: toGrade.length, prompt: q.prompt, reference: q.answer, acceptedAnswers: q.acceptedAnswers, studentAnswer: userAnswer });
    } else {
      details[index] = { ...base, isCorrect: isAnswerCorrect(userAnswer, q) };
    }
  });

  if (toGrade.length) {
    // AI baholaydi; sozlanmagan bo'lsa 503 qaytadi va vazifa topshirilmagan holda qoladi (soxta baho yo'q)
    const graded = await gradeSentences({
      language: hw.language,
      items: toGrade.map(({ i, prompt, reference, acceptedAnswers, studentAnswer }) => ({ i, prompt, reference, acceptedAnswers, studentAnswer })),
    });
    for (const g of toGrade) {
      const r = graded.get(g.i);
      if (r) {
        details[g.index].isCorrect = r.correct;
        details[g.index].feedback = r.feedback;
      } else {
        details[g.index].feedback = 'AI bu javobni baholay olmadi.';
      }
    }
  }

  const correct = details.filter((d) => d.isCorrect).length;
  const total = hw.questions.length;
  hw.answers = req.body.answers.map((a) => ({ questionId: a.questionId, answer: a.answer }));
  hw.result = { correct, total, percent: total ? Math.round((correct / total) * 100) : 0, details };
  hw.status = 'completed';
  hw.completedAt = new Date();
  await hw.save();
  await recordActivity(req.user._id, hw.language, { tasks: 1, correct, total }, req.tzOffset);

  res.json({ homework: sanitizeHomework(hw) });
});

// POST /api/homework/:id/retry  { onlyWrong }
export const retry = asyncHandler(async (req, res) => {
  const hw = await Homework.findOne(own(req));
  if (!hw) throw new ApiError(404, 'Vazifa topilmadi', 'NOT_FOUND');
  if (hw.status !== 'completed') throw new ApiError(400, 'Avval vazifani topshiring', 'NOT_COMPLETED');

  let questions = hw.questions.map((q) => q.toObject());
  if (req.body.onlyWrong) {
    const wrong = new Set((hw.result?.details || []).filter((d) => !d.isCorrect).map((d) => String(d.questionId)));
    questions = hw.questions.filter((q) => wrong.has(String(q._id))).map((q) => q.toObject());
    if (!questions.length) throw new ApiError(400, 'Xato javob yo‘q — hammasi to‘g‘ri!', 'NO_WRONG');
  }
  questions = questions.map(({ _id, ...rest }) => rest);
  const copy = await Homework.create({
    userId: req.user._id, language: hw.language, level: hw.level, type: hw.type, source: hw.source,
    title: `${hw.title.replace(/ \(qayta.*\)$/, '')} (qayta${req.body.onlyWrong ? ': xatolar' : ''})`,
    questions, retryOf: hw._id,
  });
  res.status(201).json({ homework: sanitizeHomework(copy) });
});

// DELETE /api/homework/:id
export const remove = asyncHandler(async (req, res) => {
  const hw = await Homework.findOneAndDelete(own(req));
  if (!hw) throw new ApiError(404, 'Vazifa topilmadi', 'NOT_FOUND');
  res.json({ success: true });
});
