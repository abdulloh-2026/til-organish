/** Matnni solishtirish uchun normallashtiradi (registr, urg'u belgisi, ё/е, tinish belgilari). */
export function normalizeText(input) {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[\u0300\u0301]/g, '') // urg'u belgilari
    .normalize('NFC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[ʻʼ’‘`´]/g, "'")
    .replace(/[.,!?;:"«»“”()[\]{}…¿¡]/g, ' ')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export const wordKey = (word) => normalizeText(word);

export function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Javob to'g'rimi? answer va acceptedAnswers bilan solishtiradi ("a / b" kabi variantlarni ham qabul qiladi). */
export function isAnswerCorrect(userAnswer, question) {
  const user = normalizeText(userAnswer);
  if (!user) return false;
  const variants = [question.answer, ...(question.acceptedAnswers || [])]
    .flatMap((a) => String(a).split(/\s*[/;|]\s*/))
    .map(normalizeText)
    .filter(Boolean);
  const full = normalizeText(question.answer);
  return user === full || variants.includes(user);
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
