import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRollingSaoPauloDateKeys,
  getSaoPauloDateKey,
  summarizeRecentCompletions,
} from '../lib/server/services/homeService.ts';

test('converts completion timestamps at the São Paulo calendar boundary', () => {
  assert.equal(
    getSaoPauloDateKey('2026-07-30T02:59:59.000Z'),
    '2026-07-29',
  );
  assert.equal(
    getSaoPauloDateKey('2026-07-30T03:00:00.000Z'),
    '2026-07-30',
  );
  assert.equal(getSaoPauloDateKey('invalid'), null);
});

test('builds a seven-day rolling calendar window in São Paulo', () => {
  const keys = getRollingSaoPauloDateKeys(
    new Date('2026-07-30T12:00:00.000Z'),
  );

  assert.equal(keys.size, 7);
  assert.ok(keys.has('2026-07-30'));
  assert.ok(keys.has('2026-07-24'));
  assert.ok(!keys.has('2026-07-23'));
});

test('counts unique days rather than duplicate completion rows', () => {
  const summary = summarizeRecentCompletions(
    [
      { completed_at: '2026-07-30T03:05:00.000Z' },
      { completed_at: '2026-07-30T12:00:00.000Z' },
      { completed_at: '2026-07-30T02:59:59.000Z' },
      { completed_at: '2026-07-23T12:00:00.000Z' },
    ],
    new Date('2026-07-30T15:00:00.000Z'),
  );

  assert.deepEqual(summary, {
    week_count: 2,
    completed_date_keys: ['2026-07-29', '2026-07-30'],
  });
});
