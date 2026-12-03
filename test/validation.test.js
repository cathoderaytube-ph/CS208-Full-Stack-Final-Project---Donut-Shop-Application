// Run with: node --test test/validation.test.js   (no packages or database needed)
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateComment, sanitizeText, parsePage } = require('../lib/validation');
const { timeAgo } = require('../lib/time');
const { createRateLimiter } = require('../lib/rateLimit');

test('accepts a normal comment and trims it', () => {
  const r = validateComment({ name: '  Sam  ', comment: '  Best maple bar in town!  ' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.value, { name: 'Sam', comment: 'Best maple bar in town!' });
});

test('rejects missing body (Express 5 leaves req.body undefined)', () => {
  const r = validateComment(undefined);
  assert.equal(r.ok, false);
  assert.ok(r.errors.name && r.errors.comment);
});

test('rejects whitespace-only input (spaces, tabs, newlines, zero-width chars)', () => {
  assert.equal(validateComment({ name: '   ', comment: 'hi' }).ok, false);
  assert.equal(validateComment({ name: 'Sam', comment: ' \n\t \n ' }).ok, false);
  assert.equal(validateComment({ name: 'Sam', comment: '\u200B\u200B' }).ok, false);
});

test('rejects 10,000 characters with a friendly message', () => {
  const r = validateComment({ name: 'Sam', comment: 'a'.repeat(10000) });
  assert.equal(r.ok, false);
  assert.match(r.errors.comment, /500/);
});

test('enforces 500 / 50 limits exactly', () => {
  assert.equal(validateComment({ name: 'n'.repeat(50), comment: 'c'.repeat(500) }).ok, true);
  assert.equal(validateComment({ name: 'n'.repeat(51), comment: 'ok' }).ok, false);
  assert.equal(validateComment({ name: 'ok', comment: 'c'.repeat(501) }).ok, false);
});

test('counts emoji as one character (matches utf8mb4 VARCHAR)', () => {
  assert.equal(validateComment({ name: 'Sam', comment: '🍩'.repeat(500) }).ok, true);
});

test('strips HTML tags to prevent XSS', () => {
  assert.equal(sanitizeText('<script>alert(1)</script>Yum'), 'alert(1)Yum');
  assert.equal(sanitizeText('<img src=x onerror=alert(1)>Glazed'), 'Glazed');
  assert.equal(sanitizeText('I <3 donuts'), 'I <3 donuts');
});

test('rejects comments that are only HTML', () => {
  assert.equal(validateComment({ name: 'Sam', comment: '<b></b><i></i>' }).ok, false);
});

test('rejects non-string types', () => {
  assert.equal(validateComment({ name: ['a'], comment: { x: 1 } }).ok, false);
});

test('parsePage handles junk', () => {
  assert.equal(parsePage('3'), 3);
  assert.equal(parsePage('-2'), 1);
  assert.equal(parsePage('abc'), 1);
  assert.equal(parsePage(undefined), 1);
});

test('timeAgo formats server timestamps', () => {
  const now = new Date('2026-12-02T12:00:00Z');
  assert.equal(timeAgo(new Date('2026-12-02T11:59:50Z'), now), 'just now');
  assert.equal(timeAgo(new Date('2026-12-02T11:55:00Z'), now), '5 minutes ago');
  assert.equal(timeAgo(new Date('2026-12-02T10:00:00Z'), now), '2 hours ago');
  assert.equal(timeAgo(new Date('2026-11-30T12:00:00Z'), now), '2 days ago');
  assert.match(timeAgo(new Date('2026-10-01T12:00:00Z'), now), /2026/);
});

test('rate limiter blocks after max requests in the window', () => {
  const limited = createRateLimiter({ windowMs: 60000, max: 2 });
  assert.equal(limited('ip', 0), false);
  assert.equal(limited('ip', 1), false);
  assert.equal(limited('ip', 2), true);
  assert.equal(limited('ip', 60001), false);
});
