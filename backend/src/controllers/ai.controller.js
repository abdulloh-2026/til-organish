import Chat from '../models/Chat.js';
import Vocabulary from '../models/Vocabulary.js';
import Homework from '../models/Homework.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isAiConfigured } from '../services/ai/aiClient.js';
import { chatReply, explainTopic, translateText } from '../services/ai/chatAI.js';
import { generateVocabulary, formatVocabMessage } from '../services/ai/vocabularyAI.js';
import { generateHomework } from '../services/ai/homeworkAI.js';
import { detectVocabRequest, wantsOnlyMyVocabulary } from '../services/ai/intent.js';
import { recordActivity } from '../services/progress.service.js';
import { wordKey } from '../utils/text.js';
import { sanitizeHomework } from './homework.controller.js';

const userLevel = (user, language, override) => override || user.settings?.levels?.[language] || 'A1';

async function existingKeys(userId, language) {
  const rows = await Vocabulary.find({ userId, language }).select('wordKey').limit(5000).lean();
  return new Set(rows.map((r) => r.wordKey));
}

// GET /api/ai/status
export const status = (req, res) =>
  res.json({ configured: isAiConfigured(), model: isAiConfigured() ? env.AI_MODEL : null, secondCheck: env.AI_SECOND_CHECK, maxImageMb: env.MAX_IMAGE_MB });

/** chat va image uchun umumiy oqim */
async function processChat(req, { language, message, mode, useMyVocabulary, level, image = null }) {
  const userId = req.user._id;
  const chat = await Chat.findOne({ userId, language }).select('messages').lean();
  const stored = chat?.messages ?? [];
  const history = stored.slice(-16).map((m) => ({ role: m.role, content: m.hasImage ? `[Rasm yuborilgan] ${m.content}` : m.content }));
  // model tarixi har doim "user" dan boshlanishi kerak
  while (history.length && history[0].role !== 'user') history.shift();

  const onlyMine = wantsOnlyMyVocabulary(message);
  let vocabulary = [];
  if (useMyVocabulary || onlyMine) {
    vocabulary = await Vocabulary.find({ userId, language }).sort({ isLearned: 1, createdAt: -1 }).limit(150).select('word translation').lean();
    if (onlyMine && !vocabulary.length) {
      throw new ApiError(400, 'Shaxsiy lug‘atingiz bo‘sh. Avval "My Vocabulary" bo‘limiga so‘z qo‘shing.', 'EMPTY_VOCABULARY');
    }
  }

  let text;
  let suggestions = [];
  const vocabRequest = !image && mode === 'general' && !onlyMine ? detectVocabRequest(message) : null;

  if (vocabRequest) {
    // Qat'iy son bilan lug'at so'rovi: server sonni tekshiradi
    const exclude = await existingKeys(userId, language);
    const gen = await generateVocabulary({ language, count: vocabRequest.count, level, request: message, exclude });
    if (!gen.words.length) throw new ApiError(502, 'AI mos so‘zlar topa olmadi. So‘rovni boshqacha yozib ko‘ring.', 'AI_NO_WORDS');
    text = formatVocabMessage(gen, { compact: vocabRequest.compact });
    suggestions = gen.words;
  } else {
    const reply = await chatReply({ language, level, mode, message, image, history, vocabulary, onlyVocabulary: onlyMine });
    text = reply.text;
    suggestions = reply.suggestions;
  }

  const now = new Date();
  const userMsg = { role: 'user', content: message || (image ? 'Rasmdagi mazmunni tushuntirib bering' : ''), hasImage: Boolean(image), imageName: image?.name?.slice(0, 120) || '', createdAt: now };
  const aiMsg = { role: 'assistant', content: text, suggestions, createdAt: new Date() };
  await Chat.updateOne({ userId, language }, { $push: { messages: { $each: [userMsg, aiMsg], $slice: -200 } } }, { upsert: true });
  await recordActivity(userId, language, { aiMessages: 1 }, req.tzOffset);

  return { message: aiMsg, kind: vocabRequest ? 'vocabulary' : 'chat' };
}

// POST /api/ai/chat
export const chat = asyncHandler(async (req, res) => {
  const { language, message, mode, useMyVocabulary } = req.body;
  res.json(await processChat(req, { language, message, mode, useMyVocabulary, level: userLevel(req.user, language, req.body.level) }));
});

// POST /api/ai/image  (multipart: image, message, language, ...)
export const image = asyncHandler(async (req, res) => {
  const { language, message, mode, useMyVocabulary } = req.body;
  const img = { buffer: req.file.buffer, mediaType: req.file.detectedType, name: req.file.originalname };
  res.json(await processChat(req, { language, message, mode, useMyVocabulary, level: userLevel(req.user, language, req.body.level), image: img }));
});

// GET /api/ai/chat/history?language=ru
export const history = asyncHandler(async (req, res) => {
  const chatDoc = await Chat.findOne({ userId: req.user._id, language: req.validatedQuery.language }).lean();
  res.json({ messages: chatDoc?.messages ?? [] });
});

// DELETE /api/ai/chat/history?language=ru
export const clearHistory = asyncHandler(async (req, res) => {
  await Chat.deleteOne({ userId: req.user._id, language: req.validatedQuery.language });
  res.json({ success: true });
});

// POST /api/ai/vocabulary
export const vocabulary = asyncHandler(async (req, res) => {
  const { language, count, topic, request, excludeExisting } = req.body;
  const keys = await existingKeys(req.user._id, language);
  const gen = await generateVocabulary({
    language, count, topic, request,
    level: userLevel(req.user, language, req.body.level),
    exclude: excludeExisting ? keys : new Set(),
  });
  const words = gen.words.map((w) => ({ ...w, isDuplicate: keys.has(wordKey(w.word)) }));
  res.json({ words, requested: gen.requested, warning: gen.warning });
});

// POST /api/ai/homework  — AI vazifa yaratadi va saqlaydi
export const homework = asyncHandler(async (req, res) => {
  const { language, type, count, topic, source, onlyUnlearned } = req.body;
  const level = userLevel(req.user, language, req.body.level);
  let words = [];
  if (source === 'myVocabulary') {
    const filter = { userId: req.user._id, language, ...(onlyUnlearned ? { isLearned: false } : {}) };
    words = await Vocabulary.find(filter).sort({ 'srs.wrong': -1, isLearned: 1, createdAt: -1 }).limit(40).select('word translation partOfSpeech').lean();
    if (words.length < 3) {
      throw new ApiError(400, 'Shaxsiy lug‘atdan vazifa yaratish uchun kamida 3 ta so‘z kerak. So‘z qo‘shing yoki mavzu bo‘yicha vazifa tanlang.', 'NOT_ENOUGH_WORDS');
    }
  } else if (!topic) {
    throw new ApiError(400, 'Mavzu bo‘yicha vazifa uchun mavzu kiriting (masalan: "Sayohat" yoki "Present Perfect")', 'TOPIC_REQUIRED');
  }

  const gen = await generateHomework({ language, level, type, count, topic, words });
  if (!gen.questions.length) throw new ApiError(502, 'AI vazifa tuza olmadi. Qayta urinib ko‘ring.', 'AI_NO_QUESTIONS');
  const hw = await Homework.create({
    userId: req.user._id, language, level, type,
    title: gen.title, source: source === 'myVocabulary' ? 'myVocabulary' : 'topic', questions: gen.questions,
  });
  res.status(201).json({
    homework: sanitizeHomework(hw),
    warning: gen.questions.length < count ? `${count} ta savol so‘ralgan edi, ${gen.questions.length} ta tayyor bo‘ldi.` : null,
  });
});

// POST /api/ai/explain
export const explain = asyncHandler(async (req, res) => {
  const { language, topic, style, previous } = req.body;
  const text = await explainTopic({ language, topic, style, previous, level: userLevel(req.user, language, req.body.level) });
  await recordActivity(req.user._id, language, { aiMessages: 1 }, req.tzOffset);
  res.json({ text });
});

// POST /api/ai/translate
export const translate = asyncHandler(async (req, res) => {
  const { text, from, to } = req.body;
  if (from === to) throw new ApiError(400, 'Manba va maqsad tillari bir xil bo‘lmasligi kerak', 'SAME_LANGUAGE');
  res.json(await translateText({ text, from, to }));
});
