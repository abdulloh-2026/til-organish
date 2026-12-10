import mongoose from 'mongoose';
import { LANGUAGE_CODES } from '../config/languages.js';

const userSchema = new mongoose.Schema(
  {
    googleId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    avatar: { type: String, default: '' },
    settings: {
      defaultLanguage: { type: String, enum: LANGUAGE_CODES, default: 'ru' },
      dailyGoal: { type: Number, default: 10, min: 1, max: 200 },
      levels: { type: Object, default: {} }, // { ru: 'A1', en: 'B1' }
    },
  },
  { timestamps: { createdAt: true, updatedAt: true }, minimize: false }
);

export default mongoose.model('User', userSchema);
