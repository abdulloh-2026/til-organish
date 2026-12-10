import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from '../src/config/env.js';
import { generateVocabulary } from '../src/services/ai/vocabularyAI.js';
import { chatReply } from '../src/services/ai/chatAI.js';
import { generateHomework, gradeSentences } from '../src/services/ai/homeworkAI.js';
import { callModel } from '../src/services/ai/aiClient.js';

/** fetch ni almashtiradi: handler(body) -> matn. So'rovlar `calls` ga yoziladi. */
function mockFetch(handler) {
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push({ url, headers: opts.headers, body });
    const text = await handler(body, calls.length);
    return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text }], stop_reason: 'end_turn' }) };
  };
  return calls;
}
const w = (word) => ({ word, translation: `${word}-uz`, pronunciation: word, partOfSpeech: 'ot', example: `${word}.`, exampleTranslation: 'x' });

test('generateVocabulary: aniq son — kam/takroriy javobni to\'ldiradi', async () => {
  const calls = mockFetch((body, n) =>
    JSON.stringify({ words: n === 1 ? [w('дом'), w('дом'), w('кот'), w('мир')] : n === 2 ? [w('река'), w('лес'), w('кот'), w('город')] : [w('озеро'), w('море')] })
  );
  const r = await generateVocabulary({ language: 'ru', count: 6, level: 'A1', request: '6 ta so\'z', exclude: new Set(['мир']) });
  assert.equal(r.words.length, 6);
  assert.equal(new Set(r.words.map((x) => x.word)).size, 6); // takrorlar yo'q
  assert.ok(!r.words.some((x) => x.word === 'мир')); // foydalanuvchida bor so'z chiqarilmadi
  assert.equal(r.warning, null);
  assert.ok(calls.length >= 2);
  assert.equal(calls[0].headers['x-api-key'], 'test-key');
  assert.equal(calls[0].body.model, 'test-model');
});

test('generateVocabulary: ko\'p kelsa kesadi, yetmasa ogohlantiradi', async () => {
  mockFetch(() => JSON.stringify({ words: [w('a'), w('b'), w('c'), w('d'), w('e')] }));
  const r = await generateVocabulary({ language: 'en', count: 3, level: 'A1' });
  assert.equal(r.words.length, 3);
  mockFetch(() => JSON.stringify({ words: [w('only')] }));
  const r2 = await generateVocabulary({ language: 'en', count: 4, level: 'A1' });
  assert.equal(r2.words.length, 1);
  assert.match(r2.warning, /4 ta/);
});

test('chatReply: rasm modelga base64 blok sifatida yuboriladi + ikkinchi tekshiruv', async () => {
  const calls = mockFetch((body) => (body.system.includes('quality controller') ? 'TUZATILGAN JAVOB' : 'qoralama javob'));
  const out = await chatReply({
    language: 'ru', level: 'A1', mode: 'general', message: 'Shu mavzuni tushuntir', history: [],
    image: { buffer: Buffer.from('fakepng'), mediaType: 'image/png' }, vocabulary: [], onlyVocabulary: false,
  });
  const first = calls[0].body.messages.at(-1).content;
  assert.equal(first[0].type, 'image');
  assert.equal(first[0].source.type, 'base64');
  assert.equal(first[0].source.media_type, 'image/png');
  assert.equal(first[0].source.data, Buffer.from('fakepng').toString('base64'));
  assert.equal(first[1].text, 'Shu mavzuni tushuntir');
  assert.equal(calls.length, 2); // draft + review
  assert.equal(out.text, 'TUZATILGAN JAVOB');
});

test('chatReply: matnli savolda ikkinchi tekshiruv yo\'q, vocab bloki ajratiladi, shaxsiy lug\'at promptga qo\'shiladi', async () => {
  const calls = mockFetch(() => 'Mana:\n<vocab>[{"word":"дом","translation":"uy"}]</vocab>');
  const out = await chatReply({
    language: 'ru', level: 'A2', mode: 'general', message: 'x', history: [{ role: 'user', content: 'avval' }, { role: 'assistant', content: 'javob' }],
    image: null, vocabulary: [{ word: 'кот', translation: 'mushuk' }], onlyVocabulary: true,
  });
  assert.equal(calls.length, 1);
  assert.equal(out.suggestions[0].word, 'дом');
  assert.equal(out.text, 'Mana:');
  assert.match(calls[0].body.system, /кот — mushuk/);
  assert.match(calls[0].body.system, /ONLY these words/);
  assert.equal(calls[0].body.messages.length, 3);
});

test('generateHomework: savollarni tekshiradi, variantlarni aralashtiradi, kerakli sonni to\'ldiradi', async () => {
  const q = (i) => ({ type: 'choice', prompt: `savol ${i}`, options: ['a', 'b', 'c', 'd'], answer: 'a', explanation: 'x', word: 'w' });
  let call = 0;
  mockFetch(() => {
    call += 1;
    if (call === 1) return JSON.stringify({ title: 'Test', questions: [q(1), q(2), { type: 'bad' }] });
    if (call === 2) return JSON.stringify({ title: 'Test', questions: [q(3), q(1)] }); // 1 takror
    return JSON.stringify({ title: 'Tekshirilgan', questions: [q(1), q(2), q(3)] }); // verifier
  });
  const hw = await generateHomework({ language: 'ru', level: 'A1', type: 'multiple_choice', count: 3, words: [{ word: 'дом', translation: 'uy' }] });
  assert.equal(hw.questions.length, 3);
  assert.equal(hw.title, 'Tekshirilgan');
  for (const x of hw.questions) assert.ok(x.options.includes(x.answer));
});

test('gradeSentences: natijalarni indeks bo\'yicha qaytaradi', async () => {
  mockFetch(() => JSON.stringify({ results: [{ i: 0, correct: true, feedback: 'To\'g\'ri' }, { i: 1, correct: false, feedback: 'Xato' }] }));
  const m = await gradeSentences({ language: 'ru', items: [{ i: 0 }, { i: 1 }] });
  assert.equal(m.get(0).correct, true);
  assert.equal(m.get(1).correct, false);
});

test('AI sozlanmagan bo\'lsa — tushunarli xato, soxta javob yo\'q', async () => {
  const saved = env.AI_API_KEY;
  env.AI_API_KEY = '';
  let called = false;
  globalThis.fetch = async () => { called = true; };
  await assert.rejects(() => callModel({ system: 's', messages: [] }), (e) => e.status === 503 && e.code === 'AI_NOT_CONFIGURED');
  assert.equal(called, false);
  env.AI_API_KEY = saved;
});

test('AI 401 xatosi tushunarli xabarga aylanadi', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'invalid x-api-key' } }) });
  await assert.rejects(() => callModel({ system: 's', messages: [] }), (e) => e.code === 'AI_AUTH');
});
