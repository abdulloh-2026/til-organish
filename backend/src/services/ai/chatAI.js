import { callModel, callModelJSON, imageBlock } from './aiClient.js';
import { buildSystemPrompt, REVIEWER_SYSTEM } from './prompts.js';
import { cleanWord } from './vocabularyAI.js';
import { LANGUAGES } from '../../config/languages.js';
import { env } from '../../config/env.js';

/** <vocab>[...]</vocab> blokini matndan ajratadi */
export function parseVocabBlock(text) {
  let suggestions = [];
  const m = /<vocab>([\s\S]*?)<\/vocab>/i.exec(text);
  if (m) {
    try {
      const arr = JSON.parse(m[1].trim());
      if (Array.isArray(arr)) suggestions = arr.map(cleanWord).filter(Boolean).slice(0, 100);
    } catch { /* blok buzilgan bo'lsa e'tiborsiz qoldiramiz */ }
  }
  const clean = text.replace(/<vocab>[\s\S]*?<\/vocab>/gi, '').replace(/<vocab>[\s\S]*$/i, '').trim();
  return { text: clean, suggestions };
}

/** Ikkinchi tekshiruv: javobni so'rovga va grammatikaga qarshi tekshiradi */
async function review({ language, request, draft, imageContent }) {
  const L = LANGUAGES[language];
  const content = [
    ...(imageContent ? [imageContent] : []),
    { type: 'text', text: `TARGET LANGUAGE: ${L.name}\n\nSTUDENT REQUEST:\n${request}\n\nDRAFT ANSWER:\n${draft}` },
  ];
  try {
    const { text } = await callModel({ system: REVIEWER_SYSTEM, messages: [{ role: 'user', content }], maxTokens: 3500 });
    return text;
  } catch {
    return draft; // tekshiruv ishlamasa, asl javob yo'qolmaydi
  }
}

/** Oddiy chat / rasm tahlili / suhbat rejimi */
export async function chatReply({ language, level, mode, message, image, history, vocabulary, onlyVocabulary, forceReview = false }) {
  const system = buildSystemPrompt({ language, level, vocabulary, onlyVocabulary, mode });
  const userText = message?.trim() || 'Rasmdagi mazmunni aniqlab, menga tushuntirib ber.';
  const imgBlock = image ? imageBlock(image.buffer, image.mediaType) : null;
  const content = imgBlock ? [imgBlock, { type: 'text', text: userText }] : userText;

  const { text: draft, truncated } = await callModel({
    system,
    messages: [...history, { role: 'user', content }],
    maxTokens: image ? 3500 : 2500,
  });

  let final = draft;
  if (env.AI_SECOND_CHECK && (image || forceReview)) {
    final = await review({ language, request: userText, draft, imageContent: imgBlock });
  }
  const parsed = parseVocabBlock(final);
  return { ...parsed, text: truncated ? `${parsed.text}\n\n_…javob uzunligi limitga yetdi. “Davom et” deb yozing._` : parsed.text };
}

const STYLE_HINT = {
  simple: 'Explain very simply, as to a beginner: short sentences, plain words, one clear idea at a time, 2-4 short examples.',
  detailed: 'Explain in detail and systematically: rule, forms (table if useful), exceptions, common mistakes, then 6-8 examples.',
  examples: 'Give mostly examples: a one-sentence rule followed by 8-10 varied examples with translations and a short note on each.',
  different: 'The student did not understand the previous explanation. Explain with a COMPLETELY different approach (analogy, comparison with Uzbek, step-by-step algorithm). Do not paraphrase the previous text.',
};

export async function explainTopic({ language, level, topic, style, previous }) {
  const system = buildSystemPrompt({ language, level });
  const prompt = `Explain this topic for the student: "${topic}"\n${STYLE_HINT[style]}${previous ? `\n\nPrevious explanation (student did not fully understand it):\n${previous}` : ''}`;
  const { text } = await callModel({ system, messages: [{ role: 'user', content: prompt }], maxTokens: 3000 });
  const final = env.AI_SECOND_CHECK ? await review({ language, request: prompt, draft: text }) : text;
  return parseVocabBlock(final).text;
}

const NAMES = { uz: 'Uzbek (Latin script)', ...Object.fromEntries(Object.values(LANGUAGES).map((l) => [l.code, l.name])) };

export async function translateText({ text, from, to }) {
  const data = await callModelJSON({
    system: 'You are a professional translator. Translate faithfully and naturally, preserving meaning, tone and formatting (line breaks). Output only valid JSON.',
    messages: [
      {
        role: 'user',
        content: `Translate from ${NAMES[from]} to ${NAMES[to]}.\nIf the source text is not actually in ${NAMES[from]}, still translate it but set "note" to a short Uzbek remark about that.\nReturn ONLY JSON: {"translation":"...","pronunciation":"(Uzbek-Latin transcription if target is not Uzbek and text is short, else empty)","note":"(short Uzbek note ONLY if there is a real ambiguity or alternative, else empty)"}\n\nTEXT:\n${text}`,
      },
    ],
    maxTokens: 3000,
  });
  return {
    translation: String(data.translation ?? '').trim(),
    pronunciation: String(data.pronunciation ?? '').trim(),
    note: String(data.note ?? '').trim(),
  };
}
