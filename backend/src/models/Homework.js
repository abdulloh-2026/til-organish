import mongoose from 'mongoose';
import { LANGUAGE_CODES, HOMEWORK_TYPES } from '../config/languages.js';

const questionSchema = new mongoose.Schema({
  type: { type: String, enum: ['choice', 'text', 'sentence'], required: true },
  prompt: { type: String, required: true },
  options: { type: [String], default: [] },
  answer: { type: String, required: true },
  acceptedAnswers: { type: [String], default: [] },
  explanation: { type: String, default: '' },
  word: { type: String, default: '' },
});

const detailSchema = new mongoose.Schema(
  {
    questionId: mongoose.Schema.Types.ObjectId,
    isCorrect: Boolean,
    userAnswer: String,
    correctAnswer: String,
    explanation: String,
    feedback: String,
  },
  { _id: false }
);

const homeworkSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    language: { type: String, enum: LANGUAGE_CODES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    type: { type: String, enum: HOMEWORK_TYPES, default: 'mixed' },
    level: { type: String, default: '' },
    source: { type: String, enum: ['myVocabulary', 'topic', 'manual'], default: 'topic' },
    questions: { type: [questionSchema], default: [] },
    answers: {
      type: [new mongoose.Schema({ questionId: mongoose.Schema.Types.ObjectId, answer: String }, { _id: false })],
      default: [],
    },
    result: {
      type: new mongoose.Schema(
        { correct: Number, total: Number, percent: Number, details: [detailSchema] },
        { _id: false }
      ),
      default: undefined,
    },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    completedAt: { type: Date, default: null },
    retryOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Homework', default: null },
  },
  { timestamps: true }
);

homeworkSchema.index({ userId: 1, language: 1, createdAt: -1 });

export default mongoose.model('Homework', homeworkSchema);
