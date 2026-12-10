// Yangi til qo'shish: shu yerga + backend/src/config/languages.js ga yozuv qo'shing.
export const LANGUAGES = {
  ru: { code: 'ru', name: 'Rus tili', native: 'Русский', short: 'RU', color: '#6ea8ff', speech: 'ru-RU' },
  en: { code: 'en', name: 'Ingliz tili', native: 'English', short: 'EN', color: '#ff7a85', speech: 'en-US' },
  de: { code: 'de', name: 'Nemis tili', native: 'Deutsch', short: 'DE', color: '#f5c542', speech: 'de-DE' },
};
export const LANGUAGE_LIST = Object.values(LANGUAGES);
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const MAX_IMAGE_MB = 5;
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export const HOMEWORK_TYPES = {
  mixed: 'Aralash test',
  translate_word: 'So‘zning tarjimasini topish',
  write_word: 'Tarjimaga qarab so‘zni yozish',
  sentence_building: 'Gap tuzish',
  fill_blank: 'Bo‘sh joylarni to‘ldirish',
  multiple_choice: 'To‘g‘ri javobni tanlash',
  find_error: 'Xatoni topish',
  translate_sentence: 'Gaplarni tarjima qilish',
  memorize: 'Lug‘atlarni yodlash',
  grammar: 'Grammatik mashqlar',
};

export const PARTS_OF_SPEECH = ['ot', 'fe’l', 'sifat', 'ravish', 'olmosh', 'predlog', 'bog‘lovchi', 'son', 'ibora', 'undov'];
