import { z } from 'zod';
import { LANGUAGE_CODES, LEVELS, HOMEWORK_TYPES } from '../config/languages.js';

export const language = z.enum(LANGUAGE_CODES, { errorMap: () => ({ message: `Til quyidagilardan biri bo‘lishi kerak: ${LANGUAGE_CODES.join(', ')}` }) });
export const level = z.enum(LEVELS);
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Noto‘g‘ri ID');
const str = (max) => z.string().trim().max(max);
const boolish = z.preprocess((v) => v === true || v === 'true' || v === '1', z.boolean());

export const idParams = z.object({ id: objectId });

// ---------- Vocabulary ----------
export const wordFields = {
  word: str(120).min(1, 'So‘z kiritilishi shart'),
  translation: str(200).min(1, 'Tarjima kiritilishi shart'),
  pronunciation: str(120).optional().default(''),
  partOfSpeech: str(40).optional().default(''),
  example: str(400).optional().default(''),
  exampleTranslation: str(400).optional().default(''),
};
export const vocabCreate = z.object({ language, ...wordFields });
export const vocabUpdate = z
  .object({
    word: wordFields.word,
    translation: wordFields.translation,
    pronunciation: str(120),
    partOfSpeech: str(40),
    example: str(400),
    exampleTranslation: str(400),
    isLearned: z.boolean(),
  })
  .partial();
export const vocabBulk = z.object({ language, words: z.array(z.object(wordFields)).min(1).max(200) });
export const vocabQuery = z.object({
  language,
  q: str(100).optional(),
  status: z.enum(['all', 'learned', 'unlearned']).default('all'),
  partOfSpeech: str(40).optional(),
  sort: z.enum(['newest', 'oldest', 'alpha', 'hard']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});
export const flashcardQuery = z.object({
  language,
  mode: z.enum(['smart', 'all', 'unlearned']).default('smart'),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export const reviewBody = z.object({ known: z.boolean() });

// ---------- Auth / settings ----------
export const googleBody = z.object({ credential: z.string().min(20, 'Google credential yo‘q') });
export const settingsBody = z.object({
  defaultLanguage: language.optional(),
  dailyGoal: z.number().int().min(1).max(200).optional(),
  levels: z.record(language, level).optional(),
});

// ---------- Progress ----------
export const progressQuery = z.object({
  language: language.optional(),
  days: z.coerce.number().int().min(7).max(180).default(14),
});

// ---------- AI ----------
export const chatBody = z.object({
  language,
  message: str(4000).min(1, 'Xabar bo‘sh bo‘lmasligi kerak'),
  level: level.optional(),
  mode: z.enum(['general', 'conversation']).default('general'),
  useMyVocabulary: boolish.default(false),
});
export const imageBody = z.object({
  language,
  message: str(4000).optional().default(''),
  level: level.optional(),
  mode: z.enum(['general', 'conversation']).default('general'),
  useMyVocabulary: boolish.default(false),
});
export const aiVocabBody = z.object({
  language,
  count: z.coerce.number().int().min(1, 'Kamida 1 ta so‘z').max(100, 'Bir martada 100 tagacha'),
  level: level.optional(),
  topic: str(200).optional(),
  request: str(500).optional(),
  excludeExisting: z.boolean().default(true),
});
export const aiHomeworkBody = z.object({
  language,
  type: z.enum(HOMEWORK_TYPES).default('mixed'),
  count: z.coerce.number().int().min(3).max(30).default(10),
  level: level.optional(),
  topic: str(200).optional(),
  source: z.enum(['myVocabulary', 'topic']).default('myVocabulary'),
  onlyUnlearned: z.boolean().default(false),
});
export const explainBody = z.object({
  language,
  topic: str(1500).min(2, 'Mavzu kiriting'),
  style: z.enum(['simple', 'detailed', 'examples', 'different']).default('simple'),
  level: level.optional(),
  previous: str(6000).optional(),
});
export const translateBody = z.object({
  text: str(5000).min(1, 'Matn kiriting'),
  from: z.enum(['uz', ...LANGUAGE_CODES]),
  to: z.enum(['uz', ...LANGUAGE_CODES]),
});
export const historyQuery = z.object({ language });

// ---------- Homework ----------
export const questionInput = z.object({
  type: z.enum(['choice', 'text', 'sentence']),
  prompt: str(600).min(1),
  options: z.array(str(200)).max(8).optional().default([]),
  answer: str(400).min(1),
  acceptedAnswers: z.array(str(400)).max(10).optional().default([]),
  explanation: str(800).optional().default(''),
  word: str(120).optional().default(''),
});
export const homeworkCreate = z.object({
  language,
  title: str(160).min(1),
  type: z.enum(HOMEWORK_TYPES).default('mixed'),
  questions: z.array(questionInput).min(1).max(50),
});
export const homeworkQuery = z.object({
  language: language.optional(),
  status: z.enum(['pending', 'completed']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export const homeworkSubmit = z.object({
  answers: z.array(z.object({ questionId: objectId, answer: str(1000).default('') })).max(60),
});
export const homeworkRetry = z.object({ onlyWrong: z.boolean().default(false) });
