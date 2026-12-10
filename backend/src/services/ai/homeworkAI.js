import { callModelJSON } from './aiClient.js';
import { HOMEWORK_TYPE_RULES } from './prompts.js';
import { LANGUAGES } from '../../config/languages.js';
import { env } from '../../config/env.js';
import { normalizeText, shuffle } from '../../utils/text.js';

const s = (v, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Modeldan kelgan savolni tekshiradi va tozalaydi. Yaroqsiz bo'lsa null. */
export function normalizeQuestion(q) {
  if (!q || typeof q !== 'object') return null;
  const type = ['choice', 'text', 'sentence'].includes(q.type) ? q.type : null;
  const prompt = s(q.prompt);
  const answer = s(q.answer, 400);
  if (!type || !prompt || !answer) return null;

  const out = {
    type,
    prompt,
    answer,
    options: [],
    acceptedAnswers: (Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : []).map((a) => s(a, 400)).filter(Boolean).slice(0, 8),
    explanation: s(q.explanation, 800),
    word: s(q.word, 120),
  };
  if (type === 'choice') {
    const opts = [];
    for (const o of Array.isArray(q.options) ? q.options : []) {
      const t = s(o, 200);
      if (t && !opts.some((x) => normalizeText(x) === normalizeText(t))) opts.push(t);
    }
    if (opts.length < 2) return null;
    const idx = opts.findIndex((o) => normalizeText(o) === normalizeText(answer));
    if (idx === -1) opts[opts.length - 1] = answer; // to'g'ri javob variantlar orasida bo'lishi shart
    else out.answer = opts[idx];
    out.options = shuffle(opts); // to'g'ri javob doim bir joyda bo'lmasligi uchun
  }
  return out;
}

const SCHEMA_HINT = `{"title":"short Uzbek title","questions":[{"type":"choice|text|sentence","prompt":"...","options":["..."],"answer":"...","acceptedAnswers":["..."],"explanation":"1-2 Uzbek sentences","word":"target word if any"}]}`;

export async function generateHomework({ language, level, type, count, topic, words }) {
  const L = LANGUAGES[language];
  const source = words?.length
    ? `Use ONLY these student's words as the material (spread questions across them, focus each question on a different word where possible; if there are fewer words than questions, vary the question form):\n${words.map((w) => `${w.word} — ${w.translation}${w.partOfSpeech ? ` (${w.partOfSpeech})` : ''}`).join('\n')}`
    : `Topic: ${topic || 'general everyday language'}`;

  const base = (n, avoid = []) => `Create a homework with EXACTLY ${n} questions for an Uzbek-speaking student learning ${L.name}, level ${level}.
Exercise type "${type}": ${HOMEWORK_TYPE_RULES[type]}
${source}
Rules:
- Question instructions in Uzbek; target-language content in ${L.name}, grammatically perfect.
- Every question has exactly one unambiguous correct answer (or fully listed acceptedAnswers). No trick questions, no duplicates.
- "explanation": 1-2 short Uzbek sentences explaining why the answer is correct.
${avoid.length ? `- Do NOT repeat these prompts:\n${avoid.map((p) => `  * ${p}`).join('\n')}\n` : ''}Return ONLY JSON: ${SCHEMA_HINT}`;

  const system = `You are an expert ${L.name} teacher and exam writer. Output only valid JSON and obey the requested question count exactly.`;
  const collect = (data, into) => {
    for (const raw of Array.isArray(data?.questions) ? data.questions : []) {
      const q = normalizeQuestion(raw);
      if (q && !into.some((x) => normalizeText(x.prompt) === normalizeText(q.prompt))) into.push(q);
    }
  };

  const questions = [];
  const first = await callModelJSON({ system, messages: [{ role: 'user', content: base(count) }], maxTokens: 6000 });
  collect(first, questions);
  let title = s(first?.title, 150);

  if (questions.length < count) {
    const more = await callModelJSON({
      system,
      messages: [{ role: 'user', content: base(count - questions.length, questions.map((q) => q.prompt)) }],
      maxTokens: 6000,
    });
    collect(more, questions);
  }

  // Ikkinchi tekshiruv: javob kalitlari va grammatikani tekshirish
  let final = questions.slice(0, count);
  if (env.AI_SECOND_CHECK && final.length) {
    try {
      const checked = await callModelJSON({
        system: `You are a strict exam proofreader for ${L.name}. Output only valid JSON.`,
        messages: [
          {
            role: 'user',
            content: `Check this exercise set. Fix: wrong or ambiguous answer keys, grammar/spelling mistakes in ${L.name} text, missing valid alternatives in acceptedAnswers, 'choice' questions whose answer is not exactly one of the options or has more than one correct option, incorrect explanations. Keep the same number of questions, same order, same schema. Return ONLY JSON: ${SCHEMA_HINT}\n\n${JSON.stringify({ title, questions: final })}`,
          },
        ],
        maxTokens: 6000,
      });
      const fixed = [];
      collect(checked, fixed);
      if (fixed.length === final.length) {
        final = fixed;
        title = s(checked.title, 150) || title;
      }
    } catch {
      /* tekshiruv muvaffaqiyatsiz — asl savollar ishlatiladi */
    }
  }
  return { title: title || `${L.uzName}: uyga vazifa`, questions: final, requested: count };
}

/** Erkin javoblarni (gap tuzish, tarjima, xatoni topish) baholaydi */
export async function gradeSentences({ language, items }) {
  const L = LANGUAGES[language];
  const data = await callModelJSON({
    system: `You are a fair, precise ${L.name} teacher grading a student's answers. Output only valid JSON.`,
    messages: [
      {
        role: 'user',
        content: `Grade each student answer. "reference" is one correct answer, but accept ANY answer that is grammatically correct and fulfills the task's meaning (different word order or synonyms are fine; real grammar/spelling errors or wrong meaning are not). For sentence-writing tasks, the sentence must use the requested word/structure and be correct.
For each item return: correct (boolean) and feedback (Uzbek, max 2 sentences: if wrong, give the corrected version and what the error is; if correct, a very short confirmation, plus a better alternative only if useful).
Return ONLY JSON: {"results":[{"i":0,"correct":true,"feedback":"..."}]}

${JSON.stringify(items)}`,
      },
    ],
    maxTokens: 3000,
  });
  const map = new Map();
  for (const r of Array.isArray(data?.results) ? data.results : []) {
    if (Number.isInteger(r.i)) map.set(r.i, { correct: Boolean(r.correct), feedback: s(r.feedback, 500) });
  }
  return map;
}
