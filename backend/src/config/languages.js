// Yangi til qo'shish uchun shu yerga bitta yozuv qo'shing (frontend/src/config/languages.js ga ham).
export const LANGUAGES = {
  ru: { code: 'ru', name: 'Russian', uzName: 'Rus tili', native: 'Русский' },
  en: { code: 'en', name: 'English', uzName: 'Ingliz tili', native: 'English' },
  de: { code: 'de', name: 'German', uzName: 'Nemis tili', native: 'Deutsch' },
};
export const LANGUAGE_CODES = Object.keys(LANGUAGES);
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const HOMEWORK_TYPES = [
  'translate_word', 'write_word', 'sentence_building', 'fill_blank', 'multiple_choice',
  'find_error', 'translate_sentence', 'memorize', 'grammar', 'mixed',
];
