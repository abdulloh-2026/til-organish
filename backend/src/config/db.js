import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
    console.log('✅ MongoDB ulandi');
  } catch (err) {
    console.error('❌ MongoDB ulanmadi. MONGODB_URI va Atlas "Network Access" (IP) sozlamasini tekshiring.');
    console.error(err.message);
    process.exit(1);
  }
}
