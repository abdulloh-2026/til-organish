import LearningProgress from '../models/LearningProgress.js';
import Vocabulary from '../models/Vocabulary.js';
import Homework from '../models/Homework.js';
import User from '../models/User.js';
import { dayKey, addDays } from '../utils/date.js';
import { LANGUAGE_CODES } from '../config/languages.js';

const FIELDS = ['learned', 'reviewed', 'tasks', 'correct', 'total', 'aiMessages'];

/** Bugungi kun statistikasiga qiymat qo'shadi (inc: { learned: 1, ... }) */
export async function recordActivity(userId, language, inc = {}, tzOffset = 0) {
  const key = dayKey(tzOffset);
  const clean = Object.fromEntries(FIELDS.filter((f) => inc[f]).map((f) => [f, inc[f]]));
  if (!Object.keys(clean).length) return;

  const incPaths = Object.fromEntries(Object.entries(clean).map(([k, v]) => [`dailyProgress.$.${k}`, v]));
  if (clean.tasks) incPaths.completedTasks = clean.tasks;

  const res = await LearningProgress.updateOne({ userId, language, 'dailyProgress.date': key }, { $inc: incPaths });
  if (res.matchedCount) return;

  const entry = { date: key, learned: 0, reviewed: 0, tasks: 0, correct: 0, total: 0, aiMessages: 0, ...clean };
  await LearningProgress.updateOne(
    { userId, language },
    { $push: { dailyProgress: { $each: [entry], $slice: -400 } }, ...(clean.tasks ? { $inc: { completedTasks: clean.tasks } } : {}) },
    { upsert: true }
  );
}

/** learnedWords hisoblagichini haqiqiy lug'at ma'lumotiga moslaydi */
export async function syncLearnedWords(userId, language) {
  const learned = await Vocabulary.countDocuments({ userId, language, isLearned: true });
  await LearningProgress.updateOne({ userId, language }, { $set: { learnedWords: learned } }, { upsert: true });
  return learned;
}

const sumDay = (a, b) => Object.fromEntries(FIELDS.map((f) => [f, (a[f] || 0) + (b[f] || 0)]));
const activityOf = (d) => (d.learned || 0) + (d.reviewed || 0) + (d.tasks || 0) + (d.aiMessages || 0);

function computeStreak(activeDates, today) {
  const set = new Set(activeDates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  // eng uzun seriya
  const sorted = [...set].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { current, best };
}

/** Dashboard va Progress sahifalari uchun barcha statistika (haqiqiy MongoDB ma'lumotlari) */
export async function getOverview(user, { language, days = 14 }, tzOffset = 0) {
  const userId = user._id;
  const today = dayKey(tzOffset);
  const now = new Date();
  const langs = language ? [language] : LANGUAGE_CODES;

  const [progressDocs, vocabAgg, hwAgg, dueAgg, pendingHw, recentHomework] = await Promise.all([
    LearningProgress.find({ userId }),
    Vocabulary.aggregate([
      { $match: { userId } },
      { $group: { _id: { language: '$language', learned: '$isLearned' }, n: { $sum: 1 } } },
    ]),
    Homework.aggregate([
      { $match: { userId, status: 'completed' } },
      { $group: { _id: '$language', n: { $sum: 1 }, avg: { $avg: '$result.percent' } } },
    ]),
    Vocabulary.aggregate([
      { $match: { userId, $or: [{ 'srs.nextReview': null }, { 'srs.nextReview': { $lte: now } }] } },
      { $group: { _id: '$language', n: { $sum: 1 } } },
    ]),
    Homework.find({ userId, status: 'pending', ...(language ? { language } : {}) }).sort({ createdAt: -1 }).limit(5).select('title language type createdAt'),
    Homework.find({ userId, status: 'completed', ...(language ? { language } : {}) })
      .sort({ completedAt: -1 })
      .limit(8)
      .select('title language type result completedAt'),
  ]);

  const byLangProgress = Object.fromEntries(progressDocs.map((p) => [p.language, p]));
  const vocabBy = {};
  for (const r of vocabAgg) {
    vocabBy[r._id.language] ??= { learned: 0, unlearned: 0 };
    vocabBy[r._id.language][r._id.learned ? 'learned' : 'unlearned'] += r.n;
  }
  const hwBy = Object.fromEntries(hwAgg.map((h) => [h._id, h]));
  const dueBy = Object.fromEntries(dueAgg.map((d) => [d._id, d.n]));

  const emptyDay = { learned: 0, reviewed: 0, tasks: 0, correct: 0, total: 0, aiMessages: 0 };
  const languages = LANGUAGE_CODES.map((code) => {
    const v = vocabBy[code] || { learned: 0, unlearned: 0 };
    const todayEntry = byLangProgress[code]?.dailyProgress.find((d) => d.date === today);
    return {
      code,
      words: v.learned + v.unlearned,
      learned: v.learned,
      unlearned: v.unlearned,
      due: dueBy[code] || 0,
      homeworkCompleted: hwBy[code]?.n || 0,
      avgScore: hwBy[code] ? Math.round(hwBy[code].avg || 0) : 0,
      today: todayEntry ? Object.fromEntries(FIELDS.map((f) => [f, todayEntry[f] || 0])) : { ...emptyDay },
    };
  });

  // kunlik faollik (tanlangan tillar bo'yicha yig'indi)
  const dayMap = {};
  const activeDates = new Set();
  for (const p of progressDocs) {
    for (const d of p.dailyProgress) {
      if (activityOf(d) > 0) activeDates.add(d.date); // seriya barcha tillar bo'yicha
      if (!langs.includes(p.language)) continue;
      dayMap[d.date] = sumDay(dayMap[d.date] || {}, d);
    }
  }
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    series.push({ date, ...emptyDay, ...(dayMap[date] || {}) });
  }

  const selected = languages.filter((l) => langs.includes(l.code));
  const sum = (f) => selected.reduce((s, l) => s + l[f], 0);
  const totalsHw = selected.reduce((s, l) => ({ n: s.n + l.homeworkCompleted, w: s.w + l.avgScore * l.homeworkCompleted }), { n: 0, w: 0 });
  const todayTotals = selected.reduce((s, l) => sumDay(s, l.today), {});

  const goal = user.settings?.dailyGoal || 10;
  const todaysTasks = [];
  for (const l of selected) {
    if (l.due > 0) todaysTasks.push({ id: `fc-${l.code}`, kind: 'flashcards', language: l.code, title: 'Flashcards takrorlash', detail: `${Math.min(l.due, 20)} ta so‘z takrorlashga tayyor`, to: '/flashcards' });
  }
  for (const h of pendingHw) {
    todaysTasks.push({ id: `hw-${h._id}`, kind: 'homework', language: h.language, title: h.title, detail: 'Bajarilmagan uyga vazifa', to: `/homework/${h._id}` });
  }
  if ((todayTotals.learned || 0) + (todayTotals.reviewed || 0) < goal && sum('words') > 0) {
    todaysTasks.push({ id: 'goal', kind: 'goal', language: language || user.settings?.defaultLanguage || 'ru', title: 'Kunlik maqsad', detail: `Bugun ${goal} ta so‘zni takrorlang`, to: '/flashcards' });
  }

  return {
    totals: {
      words: sum('words'),
      learned: sum('learned'),
      unlearned: sum('unlearned'),
      homeworkCompleted: totalsHw.n,
      avgScore: totalsHw.n ? Math.round(totalsHw.w / totalsHw.n) : 0,
    },
    today: { date: today, goal, ...Object.fromEntries(FIELDS.map((f) => [f, todayTotals[f] || 0])) },
    streak: computeStreak([...activeDates], today),
    days: series,
    languages,
    recentHomework,
    todaysTasks,
  };
}

export async function ensureUserExists(userId) {
  return User.exists({ _id: userId });
}
