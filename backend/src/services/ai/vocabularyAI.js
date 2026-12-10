import { callModelJSON } from './aiClient.js';
import { LANGUAGES } from '../../config/languages.js';
import { wordKey } from '../../utils/text.js';

const s = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function cleanWord(w) {
  if (!w || typeof w !== 'object') return null;
  const word = s(w.word, 120);
  const translation = s(w.translation, 200);
  if (!word || !translation) return null;
  return {
    word,
    translation,
    pronunciation: s(w.pronunciation, 120),
    partOfSpeech: s(w.partOfSpeech, 40),
    example: s(w.example, 400),
    exampleTranslation: s(w.exampleTranslation, 400),
  };
}

/**
 * Aynan `count` ta so'z yaratadi. Model xato qilsa (kam/takroriy so'z) yetishmaganini qayta so'raydi.
 * @param exclude Set<string> — wordKey qiymatlari (foydalanuvchida bor so'zlar)
 */
export async function generateVocabulary({ language, count, level, topic, request, exclude = new Set() }) {
  const L = LANGUAGES[language];
  const seen = new Set(exclude);
  const result = [];
  const maxAttempts = Math.ceil(count / 30) + 2;

  for (let attempt = 0; attempt < maxAttempts && result.length < count; attempt++) {
    const need = Math.min(count - result.length, 30);
    const avoid = result.map((w) => w.word).slice(-150);
    const avoidExisting = [...exclude].slice(0, 80);
    const prompt = `Generate EXACTLY ${need} ${L.name} vocabulary words for an Uzbek-speaking student.
${request ? `Student's original request (authoritative for topic and difficulty): "${request}"\n` : ''}${topic ? `Topic: ${topic}\n` : ''}Default level if the request names none: ${level}.
Rules:
- Dictionary form (nouns: nominative singular; verbs: infinitive). No duplicates. Useful, real words matching the requested topic/difficulty.
- "translation": concise Uzbek (Latin script). "partOfSpeech": Uzbek (ot, fe'l, sifat, ravish, olmosh, predlog, bog'lovchi, son, ibora, undov).
- "pronunciation": Uzbek-Latin transcription with the stressed syllable in CAPITALS.
- "example": one short natural ${L.name} sentence at the stated level; "exampleTranslation": its Uzbek translation. Sentences must be grammatically perfect.
${avoid.length ? `- Do NOT use these words (already given): ${avoid.join(', ')}\n` : ''}${avoidExisting.length ? `- The student already knows these, avoid them: ${avoidExisting.join(', ')}\n` : ''}Return ONLY JSON: {"words":[{"word":"","translation":"","pronunciation":"","partOfSpeech":"","example":"","exampleTranslation":""}]}`;

    const data = await callModelJSON({
      system: `You are a precise ${L.name} lexicographer and teacher. You output only valid JSON and always obey the requested item count.`,
      messages: [{ role: 'user', content: prompt }],
      maxTokens: 5000,
    });
    const list = Array.isArray(data) ? data : data?.words;
    for (const raw of Array.isArray(list) ? list : []) {
      const w = cleanWord(raw);
      if (!w) continue;
      const key = wordKey(w.word);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      result.push(w);
      if (result.length >= count) break;
    }
  }

  const words = result.slice(0, count);
  return {
    words,
    requested: count,
    warning: words.length < count ? `${count} ta so‘z so‘ralgan edi, ${words.length} ta noyob so‘z topildi.` : null,
  };
}

/** Chatda ko'rsatish uchun ixcham Markdown ro'yxat */
export function formatVocabMessage({ words, requested, warning }, { compact = false } = {}) {
  const lines = [`**${words.length} ta so‘z** tayyor:`, ''];
  words.forEach((w, i) => {
    const pron = w.pronunciation ? ` \`${w.pronunciation}\`` : '';
    const pos = w.partOfSpeech ? ` · _${w.partOfSpeech}_` : '';
    lines.push(`${i + 1}. **${w.word}**${compact ? '' : pron} — ${w.translation}${compact ? '' : pos}`);
    if (!compact && w.example) lines.push(`   ${w.example} — _${w.exampleTranslation}_`);
  });
  if (warning) lines.push('', `⚠️ ${warning}`);
  lines.push('', 'Kerakli so‘zlarni quyidan tanlab, **lug‘atimga saqlashingiz** mumkin.');
  return lines.join('\n');
}
