import mongoose from 'mongoose';
import { LANGUAGE_CODES } from '../config/languages.js';
import { wordKey } from '../utils/text.js';

const vocabularySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    language: { type: String, enum: LANGUAGE_CODES, required: true },
    word: { type: String, required: true, trim: true, maxlength: 120 },
    wordKey: { type: String, required: true }, // takroriy so'zlarni aniqlash uchun
    translation: { type: String, required: true, trim: true, maxlength: 200 },
    pronunciation: { type: String, default: '', trim: true },
    partOfSpeech: { type: String, default: '', trim: true },
    example: { type: String, default: '', trim: true },
    exampleTranslation: { type: String, default: '', trim: true },
    isLearned: { type: Boolean, default: false },
    learnedAt: { type: Date, default: null },
    // Takrorlash tizimi (Leitner qutilari)
    srs: {
      box: { type: Number, default: 0 },
      correct: { type: Number, default: 0 },
      wrong: { type: Number, default: 0 },
      lastReviewed: { type: Date, default: null },
      nextReview: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

vocabularySchema.index({ userId: 1, language: 1, wordKey: 1 }, { unique: true });
vocabularySchema.index({ userId: 1, language: 1, isLearned: 1 });

vocabularySchema.pre('validate', function setKey(next) {
  if (this.word) this.wordKey = wordKey(this.word);
  next();
});

export default mongoose.model('Vocabulary', vocabularySchema);
