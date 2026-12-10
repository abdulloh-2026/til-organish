import { env } from './src/config/env.js';
import { connectDB } from './src/config/db.js';
import app from './src/app.js';

await connectDB();

const server = app.listen(env.PORT, () => {
  console.log(`🚀 API ishga tushdi: http://localhost:${env.PORT}/api/health (${env.NODE_ENV})`);
  if (!env.AI_API_KEY || !env.AI_MODEL) {
    console.warn('⚠️  AI_API_KEY yoki AI_MODEL kiritilmagan: AI funksiyalari tushunarli xato qaytaradi.');
  }
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
