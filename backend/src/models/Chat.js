import mongoose from 'mongoose';
import { LANGUAGE_CODES } from '../config/languages.js';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, default: '' },
  hasImage: { type: Boolean, default: false },
  imageName: { type: String, default: '' },
  suggestions: { type: [mongoose.Schema.Types.Mixed], default: [] }, // AI taklif qilgan lug'atlar
  createdAt: { type: Date, default: Date.now },
});

const chatSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    language: { type: String, enum: LANGUAGE_CODES, required: true },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

chatSchema.index({ userId: 1, language: 1 }, { unique: true });

export default mongoose.model('Chat', chatSchema);
