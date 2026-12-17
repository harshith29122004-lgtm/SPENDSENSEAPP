import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTransactions } from './validation.mjs';

const valid = {
  amount: 125.5,
  category: 'Food',
  date: '2026-10-30',
  type: 'expense',
  note: 'Lunch',
};

test('accepts a valid transaction list', () => {
  assert.deepEqual(validateTransactions([valid]), { ok: true });
});

test('rejects an empty or oversized transaction list', () => {
  assert.equal(validateTransactions([]).ok, false);
  assert.equal(validateTransactions(Array(501).fill(valid)).ok, false);
});

test('rejects invalid amounts', () => {
  assert.equal(validateTransactions([{ ...valid, amount: -1 }]).ok, false);
  assert.equal(validateTransactions([{ ...valid, amount: '125' }]).ok, false);
});

test('rejects unsupported types and categories', () => {
  assert.equal(validateTransactions([{ ...valid, type: 'transfer' }]).ok, false);
  assert.equal(validateTransactions([{ ...valid, category: 'Unknown' }]).ok, false);
});

test('rejects excessively long notes', () => {
  assert.equal(validateTransactions([{ ...valid, note: 'x'.repeat(301) }]).ok, false);
});

test('rejects invalid calendar dates and non-text notes', () => {
  for (const date of ['', 'not-a-date', '2026-02-30', '2026-13-01']) {
    assert.equal(validateTransactions([{ ...valid, date }]).ok, false);
  }
  assert.equal(validateTransactions([{ ...valid, note: { text: 'invalid' } }]).ok, false);
  assert.equal(validateTransactions([{ ...valid, date: '2024-02-29' }]).ok, true);
  assert.equal(validateTransactions([{ ...valid, date: '2026-10-30T12:00:00Z' }]).ok, true);
});
