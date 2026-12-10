const norm = (s) => String(s).toLowerCase().replace(/[ʻʼ’‘`´]/g, "'");

const WORD_RX = /(so'z|lug'at|leksika|vocab|\bwords?\b|слов)/;
const VERB_RX = /(ber\b|bering|yoz\b|yozib|yarat|chiqar|tayyorla|kerak|top\b|ayt\b|tavsiya|generate|give)/;
const BLOCK_RX = /(tushuntir|tekshir|tarjima qil|tarjimasini qil|gap tuz|gaplar tuz|gap yoz|mashq|test\b|savol|ishlab|yech\b|rasm|qaysi|nima uchun|nega)/;

/**
 * "20 ta ruscha lug'at ber" kabi so'rovni aniqlaydi.
 * Son bo'lgandagina maxsus (qat'iy hisoblanadigan) lug'at generatoriga yo'naltiriladi.
 * @returns {{count:number, compact:boolean}|null}
 */
export function detectVocabRequest(message) {
  const t = norm(message);
  if (t.length > 400) return null;
  if (!WORD_RX.test(t) || !VERB_RX.test(t) || BLOCK_RX.test(t)) return null;
  const m = /(?<![a-z\d])(\d{1,3})(?!\d)/.exec(t); // "B1" dagi 1 ni hisobga olmaydi
  if (!m) return null;
  const count = Number(m[1]);
  if (count < 1) return null;
  return { count: Math.min(count, 100), compact: /(faqat (tarjima|so'z)|tushuntirma|misolsiz|misol kerak emas)/.test(t) };
}

/** "Faqat men bergan lug'atlardan foydalan" kabi cheklovni aniqlaydi */
export function wantsOnlyMyVocabulary(message) {
  const t = norm(message);
  return (
    /faqat[^.]{0,40}(men bergan|mening|o'zim|shaxsiy|saqlagan)[^.]{0,30}(lug'at|so'z)/.test(t) ||
    /(mening|shaxsiy|saqlagan)[^.]{0,20}(lug'at|so'z)[^.]{0,30}faqat/.test(t) ||
    /(lug'at|so'z)[^.]{0,25}faqat[^.]{0,20}(foydalan|ishlat)/.test(t)
  );
}
