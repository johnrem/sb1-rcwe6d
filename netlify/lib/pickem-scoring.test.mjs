import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickSplits, scoreBallot, seasonBoards, validateBallot, weeklyRows } from './pickem-scoring.mjs';

const fight = (id, underdog) => ({ id, red: { name: `${id}-red` }, blue: { name: `${id}-blue` }, underdog });
const episode = (over = {}) => ({
  id: 's2-e05',
  number: 5,
  status: 'final',
  lockAt: '2030-01-01T00:00:00Z',
  features: { lock: true, method: true, upset: true, prop: true },
  prop: 'A fight ends in under 60 seconds',
  fights: [fight('f1'), fight('f2', 'blue'), fight('f3'), fight('f4'), fight('f5')],
  results: {
    fights: { f1: { winner: 'red', method: 'ko' }, f2: { winner: 'blue', method: 'decision' }, f3: { winner: 'red', method: 'ko' }, f4: { winner: 'blue', method: 'damage' }, f5: { winner: 'red', method: 'decision' } },
    prop: true,
  },
  ...over,
});
const allRight = { f1: { winner: 'red', method: 'ko' }, f2: { winner: 'blue', method: 'decision' }, f3: { winner: 'red', method: 'ko' }, f4: { winner: 'blue', method: 'damage' }, f5: { winner: 'red', method: 'decision' } };

test('playbook worked example: 4 of 5 winners, 2 methods, made lock = 60 (before streak points)', () => {
  const picks = { ...allRight, f1: { winner: 'red', method: 'decision' }, f2: { winner: 'blue', method: 'ko' }, f3: { winner: 'red', method: 'ko' }, f4: { winner: 'blue', method: 'damage' }, f5: { winner: 'blue' } };
  const s = scoreBallot(episode(), { picks, lock: 'f1', upset: null, prop: false });
  assert.equal(s.breakdown.winners, 40);
  assert.equal(s.breakdown.methods, 10);
  assert.equal(s.breakdown.lock, 10);
  assert.equal(s.breakdown.upset + s.breakdown.prop + s.breakdown.perfect, 0);
  // f1..f4 right in a row is a 4-pick run: +8.
  assert.equal(s.breakdown.streak, 8);
  assert.equal(s.total, 68);
});

test('perfect card with everything tops out at 125', () => {
  const s = scoreBallot(episode(), { picks: allRight, lock: 'f1', upset: 'f2', prop: true });
  assert.deepEqual(s.breakdown, { winners: 50, lock: 10, methods: 25, upset: 10, prop: 5, perfect: 15, streak: 10 });
  assert.equal(s.total, 125);
  assert.equal(s.perfect, true);
});

test('method only counts with the right winner', () => {
  const s = scoreBallot(episode(), { picks: { ...allRight, f1: { winner: 'blue', method: 'ko' } } });
  assert.equal(s.breakdown.methods, 20);
});

test('voided fights are skipped, not counted as misses', () => {
  const ep = episode({ results: { ...episode().results, voided: ['f3'] } });
  const s = scoreBallot(ep, { picks: { ...allRight, f3: { winner: 'blue' } } });
  assert.equal(s.scored, 4);
  assert.equal(s.perfect, true);
  assert.equal(s.breakdown.streak, 8);
});

test('finale doubles winner points and rivalry weeks double the upset bonus', () => {
  const s = scoreBallot(episode({ winnerMultiplier: 2, upsetMultiplier: 2 }), { picks: allRight, lock: 'f1', upset: 'f2' });
  assert.equal(s.breakdown.winners, 100);
  assert.equal(s.breakdown.lock, 20);
  assert.equal(s.breakdown.upset, 20);
});

test('features not yet live score nothing', () => {
  const s = scoreBallot(episode({ features: { lock: true } }), { picks: allRight, upset: 'f2', prop: true });
  assert.equal(s.breakdown.methods + s.breakdown.upset + s.breakdown.prop, 0);
});

test('validateBallot enforces the lock and the rules', () => {
  const open = episode({ status: 'open', lockAt: '2030-01-01T00:00:00Z', results: undefined });
  const now = Date.parse('2029-12-31T23:00:00Z');
  assert.match(validateBallot(open, { picks: allRight }, Date.parse('2030-01-01T00:00:00Z')).error, /locked/);
  assert.match(validateBallot({ ...open, status: 'draft' }, { picks: allRight }, now).error, /not open/);
  assert.match(validateBallot(open, { picks: { f1: { winner: 'red' } } }, now).error, /Pick a winner/);
  assert.match(validateBallot(open, { picks: allRight, upset: 'f1' }, now).error, /no underdog/);
  assert.match(validateBallot(open, { picks: { ...allRight, f2: { winner: 'red' } }, upset: 'f2' }, now).error, /underdog/);
  const ok = validateBallot(open, { picks: allRight, lock: 'f3', upset: 'f2', prop: true, extra: 1 }, now);
  assert.deepEqual(ok.ballot, { picks: allRight, lock: 'f3', upset: 'f2', prop: true });
});

test('weekly ties go to the earliest lock; season boards, streaks and Iron Fans', () => {
  const ep1 = episode({ id: 's2-e01', number: 1 });
  const ep2 = episode({ id: 's2-e02', number: 2 });
  const a = { userId: 'a', name: 'A', picks: allRight, submittedAt: '2029-12-30T10:00:00Z' };
  const b = { userId: 'b', name: 'B', picks: allRight, submittedAt: '2029-12-30T09:00:00Z' };
  const c = { userId: 'c', name: 'C', picks: { ...allRight, f5: { winner: 'blue' } }, submittedAt: '2029-12-30T08:00:00Z' };
  const w1 = weeklyRows(ep1, [a, b, c]);
  assert.deepEqual(w1.map((r) => r.userId), ['b', 'a', 'c']);
  const w2 = weeklyRows(ep2, [a, c]);
  const boards = seasonBoards([{ episode: ep1, rows: w1 }, { episode: ep2, rows: w2 }], { secondHalfFrom: 9 });
  assert.equal(boards.season[0].userId, 'a');
  assert.equal(boards.secondHalf.length, 0);
  assert.equal(boards.ironFans, 2);
  const sa = boards.streaks.find((r) => r.userId === 'a');
  assert.equal(sa.score, 10);
  assert.equal(sa.ironFan, 2);
  assert.equal(boards.streaks.find((r) => r.userId === 'b').ironFan, 0);
  assert.equal(boards.season.find((r) => r.userId === 'b').foundingFan, true);
});

test('pick splits count corners, methods, locks, upsets and the prop', () => {
  const ep = episode();
  const s = pickSplits(ep, [
    { picks: allRight, lock: 'f1', upset: 'f2', prop: true },
    { picks: { ...allRight, f1: { winner: 'blue' } }, lock: 'f1', prop: false },
  ]);
  assert.equal(s.total, 2);
  assert.deepEqual([s.fights.f1.red, s.fights.f1.blue, s.fights.f1.locks, s.fights.f2.upsets], [1, 1, 2, 1]);
  assert.deepEqual(s.prop, { yes: 1, no: 1 });
});
