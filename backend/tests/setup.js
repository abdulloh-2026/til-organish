// Testlar .env talab qilmasligi uchun env.js dan oldin import qilinadi
process.env.NODE_ENV = 'test';
process.env.AI_API_KEY = 'test-key';
process.env.AI_MODEL = 'test-model';
process.env.AI_API_URL = 'http://mock.local/v1/messages';
process.env.AI_SECOND_CHECK = 'true';
