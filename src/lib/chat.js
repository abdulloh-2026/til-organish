import { IMAGE_TYPES, MAX_IMAGE_MB } from '../config/languages.js';

/** Rasm faylini tekshiradi. Xato bo'lsa matn, aks holda null qaytaradi. */
export function validateImage(file) {
  if (!file) return 'Fayl tanlanmadi';
  if (!IMAGE_TYPES.includes(file.type)) return 'Faqat PNG, JPG, JPEG yoki WEBP rasm yuborish mumkin';
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Rasm hajmi ${MAX_IMAGE_MB} MB dan oshmasligi kerak (hozir ${(file.size / 1048576).toFixed(1)} MB)`;
  return null;
}

let counter = 0;
export const uid = () => `m${Date.now().toString(36)}${(counter++).toString(36)}`;

export function speak(text, lang) {
  if (!('speechSynthesis' in window) || !text) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
  return true;
}
