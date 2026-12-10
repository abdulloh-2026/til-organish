import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { detectVocabRequest, wantsOnlyMyVocabulary } from '../src/services/ai/intent.js';
import { extractJSON } from '../src/services/ai/aiClient.js';
import { parseVocabBlock } from '../src/services/ai/chatAI.js';
import { normalizeQuestion } from '../src/services/ai/homeworkAI.js';
import { formatVocabMessage } from '../src/services/ai/vocabularyAI.js';

test('detectVocabRequest: aniq son bilan lug\'at so\'rovlari', () => {
  assert.deepEqual(detectVocabRequest('Menga 20 ta ruscha lug‘at ber'), { count: 20, compact: false });
  assert.equal(detectVocabRequest('10 ta oson ruscha so\'z ber').count, 10);
  assert.equal(detectVocabRequest('B1 darajadagi 15 ta so\'z ber').count, 15); // "B1" son deb olinmaydi
  assert.equal(detectVocabRequest('IT haqida 12 ta lug\'at yozib ber').count, 12);
  assert.equal(detectVocabRequest('Yana 5 ta so\'z ber').count, 5);
  assert.equal(detectVocabRequest('10 ta so\'z ber, faqat tarjimasini yoz').compact, true);
});

test('detectVocabRequest: boshqa so\'rovlar chatga ketadi', () => {
  assert.equal(detectVocabRequest('Shu 10 ta so\'z bilan gap tuz'), null);
  assert.equal(detectVocabRequest('Падеж mavzusini tushuntir'), null);
  assert.equal(detectVocabRequest('Menga lug\'at ber'), null); // son yo'q
  assert.equal(detectVocabRequest('Yana 5 ta misol ber'), null);
  assert.equal(detectVocabRequest('Shu mashqni ishlab ber, 5 ta so\'z bor'), null);
});

test('wantsOnlyMyVocabulary', () => {
  assert.ok(wantsOnlyMyVocabulary('Faqat men bergan lug‘atlardan foydalan'));
  assert.ok(wantsOnlyMyVocabulary('faqat mening so\'zlarimdan gap tuz'));
  assert.ok(!wantsOnlyMyVocabulary('10 ta so\'z ber'));
});

test('extractJSON: ```json va ortiqcha matnga chidamli', () => {
  assert.deepEqual(extractJSON('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJSON('Mana: {"words":[{"word":"x"}]} tayyor'), { words: [{ word: 'x' }] });
  assert.deepEqual(extractJSON('[1,2,3]'), [1, 2, 3]);
  assert.equal(extractJSON('hech narsa'), null);
});

test('parseVocabBlock: blokni ajratadi va matndan olib tashlaydi', () => {
  const txt = 'Mana so‘zlar\n<vocab>[{"word":"дом","translation":"uy","partOfSpeech":"ot"},{"word":""}]</vocab>';
  const r = parseVocabBlock(txt);
  assert.equal(r.text, 'Mana so‘zlar');
  assert.equal(r.suggestions.length, 1);
  assert.equal(r.suggestions[0].word, 'дом');
  assert.equal(parseVocabBlock('oddiy <vocab>[buzuq').text, 'oddiy');
});

test('normalizeQuestion: choice javobi variantlar orasida bo\'lishini kafolatlaydi', () => {
  const q = normalizeQuestion({ type: 'choice', prompt: 'p', options: ['a', 'b', 'c'], answer: 'zzz' });
  assert.ok(q.options.includes('zzz'));
  assert.equal(q.options.length, 3);
  assert.equal(normalizeQuestion({ type: 'choice', prompt: 'p', options: ['a'], answer: 'a' }), null);
  assert.equal(normalizeQuestion({ type: 'text', prompt: '', answer: 'x' }), null);
  assert.equal(normalizeQuestion({ type: 'weird', prompt: 'p', answer: 'x' }), null);
  assert.equal(normalizeQuestion({ type: 'text', prompt: 'p', answer: 'x' }).type, 'text');
});

test('formatVocabMessage: soni to\'g\'ri', () => {
  const w = [{ word: 'дом', translation: 'uy', pronunciation: 'dom', partOfSpeech: 'ot', example: 'Это мой дом.', exampleTranslation: 'Bu mening uyim.' }];
  const t = formatVocabMessage({ words: w, requested: 1, warning: null });
  assert.match(t, /1 ta so‘z/);
  assert.match(t, /\*\*дом\*\*/);
});
