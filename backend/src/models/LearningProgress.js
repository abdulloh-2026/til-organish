import mongoose from 'mongoose';
import { LANGUAGE_CODES } from '../config/languages.js';

const dailySchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD
    learned: { type: Number, default: 0 },
    reviewed: { type: Number, default: 0 },
    tasks: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    aiMessages: { type: Number, default: 0 },
  },
  { _id: false }
);

const learningProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    language: { type: String, enum: LANGUAGE_CODES, required: true },
    learnedWords: { type: Number, default: 0 },
    completedTasks: { type: Number, default: 0 },
    dailyProgress: { type: [dailySchema], default: [] },
  },
  { timestamps: true }
);

learningProgressSchema.index({ userId: 1, language: 1 }, { unique: true });

export default mongoose.model('LearningProgress', learningProgressSchema);
