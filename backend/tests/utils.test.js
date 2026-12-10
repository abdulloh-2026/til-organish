import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText, isAnswerCorrect, wordKey } from '../src/utils/text.js';
import { parseDuration } from '../src/utils/duration.js';
import { dayKey, addDays } from '../src/utils/date.js';
import { sniffImageType } from '../src/utils/image.js';

test('normalizeText: registr, ё/е, urg\'u, tinish belgilari', () => {
  assert.equal(normalizeText('  Привет, МИР!  '), 'привет мир');
  assert.equal(normalizeText('ёлка'), 'елка');
  assert.equal(normalizeText('мама\u0301'), 'мама');
  assert.equal(normalizeText("O‘zbek"), "o'zbek");
});

test('wordKey: takroriy so\'zlarni bir xil kalitga keltiradi', () => {
  assert.equal(wordKey('Ёлка'), wordKey('елка '));
});

test('isAnswerCorrect: variantlar va acceptedAnswers', () => {
  const q = { answer: 'salom / assalomu alaykum', acceptedAnswers: ['hayrli kun'] };
  assert.ok(isAnswerCorrect('Salom', q));
  assert.ok(isAnswerCorrect('assalomu alaykum!', q));
  assert.ok(isAnswerCorrect('Hayrli kun', q));
  assert.ok(!isAnswerCorrect('xayr', q));
  assert.ok(!isAnswerCorrect('', q));
});

test('parseDuration', () => {
  assert.equal(parseDuration('15m'), 900000);
  assert.equal(parseDuration('30d'), 30 * 86400000);
  assert.throws(() => parseDuration('abc'));
});

test('dayKey / addDays vaqt mintaqasi bilan', () => {
  const d = new Date('2026-03-10T21:30:00Z');
  assert.equal(dayKey(0, d), '2026-03-10');
  assert.equal(dayKey(-300, d), '2026-03-11'); // UTC+5 da allaqachon ertasi kun
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('sniffImageType: magic bytes', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBP')]);
  const fake = Buffer.from('<?php echo 1; ?>....');
  assert.equal(sniffImageType(png), 'image/png');
  assert.equal(sniffImageType(jpg), 'image/jpeg');
  assert.equal(sniffImageType(webp), 'image/webp');
  assert.equal(sniffImageType(fake), null);
});
