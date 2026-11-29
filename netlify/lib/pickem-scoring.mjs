// Pro League Pick'em scoring and leaderboards (Season 2 format playbook).
// Pure functions: no storage, no network. Shared by the API function and its tests.

export const POINTS = { winner: 10, method: 5, upset: 10, prop: 5, perfect: 15, streak: 2 };
export const METHODS = ['ko', 'decision', 'damage'];
export const CORNERS = ['red', 'blue'];

/**
 * Scores one ballot against an episode's results.
 * - Correct winner: 10 (x2 on a finale episode via winnerMultiplier).
 * - Lock of the Week: that fight's winner points again.
 * - Correct method: +5, only when the winner is also right.
 * - Upset call: +10 (x upsetMultiplier on rivalry weeks) when the called underdog wins.
 * - Prop: +5. Perfect card (every scored winner right): +15.
 * - Streak: +2 for every correct pick inside a run of 3+ correct in a row (voided fights are skipped).
 */
export function scoreBallot(episode, ballot) {
  const results = episode.results ?? { fights: {} };
  const voided = new Set(results.voided ?? []);
  const f = episode.features ?? {};
  const winnerPts = POINTS.winner * (episode.winnerMultiplier ?? 1);
  const b = { winners: 0, lock: 0, methods: 0, upset: 0, prop: 0, perfect: 0, streak: 0 };
  const seq = [];
  for (const fight of episode.fights) {
    const res = results.fights?.[fight.id];
    if (voided.has(fight.id) || !res?.winner) continue;
    const pick = ballot.picks?.[fight.id];
    const ok = !!pick && pick.winner === res.winner;
    seq.push(ok);
    if (!ok) continue;
    b.winners += winnerPts;
    if (f.lock !== false && ballot.lock === fight.id) b.lock += winnerPts;
    if (f.method && pick.method && res.method && pick.method === res.method) b.methods += POINTS.method;
    if (f.upset && ballot.upset === fight.id && fight.underdog && pick.winner === fight.underdog) b.upset += POINTS.upset * (episode.upsetMultiplier ?? 1);
  }
  let run = 0;
  for (const ok of [...seq, false]) {
    if (ok) run++;
    else {
      if (run >= 3) b.streak += run * POINTS.streak;
      run = 0;
    }
  }
  const correct = seq.filter(Boolean).length;
  if (seq.length > 0 && correct === seq.length) b.perfect = POINTS.perfect;
  if (f.prop && episode.prop && typeof results.prop === 'boolean' && ballot.prop === results.prop) b.prop = POINTS.prop;
  const total = Object.values(b).reduce((a, n) => a + n, 0);
  return { total, breakdown: b, correct, scored: seq.length, seq, perfect: b.perfect > 0 };
}

const byScore = (a, b) => b.score - a.score || (a.tiebreak ?? 0) - (b.tiebreak ?? 0);
const ranked = (rows) => rows.sort(byScore).map((r, i) => ({ ...r, rank: i + 1 }));

/** Weekly board rows for one episode: highest score first, earliest final lock wins a tie. */
export function weeklyRows(episode, ballots) {
  return ranked(
    ballots.map((bal) => {
      const s = scoreBallot(episode, bal);
      return {
        userId: bal.userId,
        name: bal.name,
        score: s.total,
        breakdown: s.breakdown,
        correct: s.correct,
        scored: s.scored,
        perfect: s.perfect,
        seq: s.seq,
        tiebreak: Date.parse(bal.submittedAt) || 0,
      };
    }),
  );
}

/**
 * Season, Second Half and Streaks boards from the scored episodes of one season.
 * `scored` is [{ episode, rows }] with rows from weeklyRows.
 */
export function seasonBoards(scored, { secondHalfFrom = 9 } = {}) {
  const eps = [...scored].sort((a, b) => a.episode.number - b.episode.number);
  const users = new Map();
  const user = (row) => {
    if (!users.has(row.userId)) users.set(row.userId, { userId: row.userId, name: row.name, season: 0, secondHalf: 0, firstAt: row.tiebreak, entered: new Set(), perfect: 0, foundingFan: false, picks: [] });
    const u = users.get(row.userId);
    u.name = row.name; // latest name wins
    return u;
  };
  for (const { episode, rows } of eps) {
    for (const row of rows) {
      const u = user(row);
      u.season += row.score;
      if (episode.number >= secondHalfFrom) u.secondHalf += row.score;
      u.firstAt = Math.min(u.firstAt, row.tiebreak);
      u.entered.add(episode.number);
      if (row.perfect) u.perfect++;
      if (episode.number === 1) u.foundingFan = true;
    }
  }
  // Win streaks run across episodes in fight order; a missed episode breaks the streak.
  const numbers = eps.map((e) => e.episode.number);
  for (const u of users.values()) {
    let run = 0;
    let best = 0;
    for (const { episode, rows } of eps) {
      const row = rows.find((r) => r.userId === u.userId);
      if (!row) {
        run = 0;
        continue;
      }
      for (const ok of row.seq) {
        run = ok ? run + 1 : 0;
        best = Math.max(best, run);
      }
      void episode;
    }
    u.bestStreak = best;
    u.currentStreak = run;
    let iron = 0;
    for (let i = numbers.length - 1; i >= 0 && u.entered.has(numbers[i]); i--) iron++;
    u.ironFan = iron;
  }
  const all = [...users.values()];
  const base = (u) => ({ userId: u.userId, name: u.name, foundingFan: u.foundingFan, perfect: u.perfect });
  const season = ranked(all.map((u) => ({ ...base(u), score: u.season, tiebreak: u.firstAt })));
  const hasSecondHalf = numbers.some((n) => n >= secondHalfFrom);
  const secondHalf = hasSecondHalf
    ? ranked(all.filter((u) => [...u.entered].some((n) => n >= secondHalfFrom)).map((u) => ({ ...base(u), score: u.secondHalf, tiebreak: u.firstAt })))
    : [];
  const streaks = all
    .map((u) => ({ ...base(u), score: u.bestStreak, current: u.currentStreak, ironFan: u.ironFan, tiebreak: -u.ironFan }))
    .sort((a, b) => b.score - a.score || b.ironFan - a.ironFan || a.name.localeCompare(b.name))
    .map((r, i) => ({ ...r, rank: i + 1 }));
  return { season, secondHalf, streaks, ironFans: all.filter((u) => u.ironFan === numbers.length && numbers.length > 0).length };
}

/** Pick splits for graphics: share of ballots on each corner, method, lock and upset per fight. */
export function pickSplits(episode, ballots) {
  const fights = {};
  for (const fight of episode.fights) fights[fight.id] = { red: 0, blue: 0, methods: { ko: 0, decision: 0, damage: 0 }, locks: 0, upsets: 0 };
  let propYes = 0;
  let propNo = 0;
  for (const b of ballots) {
    for (const fight of episode.fights) {
      const p = b.picks?.[fight.id];
      const s = fights[fight.id];
      if (p?.winner === 'red' || p?.winner === 'blue') s[p.winner]++;
      if (p?.method && s.methods[p.method] !== undefined) s.methods[p.method]++;
      if (b.lock === fight.id) s.locks++;
      if (b.upset === fight.id) s.upsets++;
    }
    if (b.prop === true) propYes++;
    if (b.prop === false) propNo++;
  }
  return { total: ballots.length, fights, prop: { yes: propYes, no: propNo }, computedAt: new Date().toISOString() };
}

/** Checks a fan's ballot against the episode. Returns { ballot } or { error }. */
export function validateBallot(episode, input, now = Date.now()) {
  if (episode.status !== 'open') return { error: 'This ballot is not open.' };
  if (now >= Date.parse(episode.lockAt)) return { error: 'Picks are locked. Late picks do not count.' };
  const f = episode.features ?? {};
  const picks = {};
  for (const fight of episode.fights) {
    const p = input.picks?.[fight.id];
    if (!p || !CORNERS.includes(p.winner)) return { error: `Pick a winner for ${fight.red.name} vs ${fight.blue.name}.` };
    picks[fight.id] = { winner: p.winner };
    if (f.method && p.method) {
      if (!METHODS.includes(p.method)) return { error: 'Unknown method.' };
      picks[fight.id].method = p.method;
    }
  }
  const ids = new Set(episode.fights.map((x) => x.id));
  const lock = f.lock !== false && input.lock && ids.has(input.lock) ? input.lock : null;
  let upset = null;
  if (f.upset && input.upset) {
    const fight = episode.fights.find((x) => x.id === input.upset);
    if (!fight || !fight.underdog) return { error: 'That fight has no underdog to call.' };
    if (picks[fight.id].winner !== fight.underdog) return { error: 'An upset call needs your pick on the underdog.' };
    upset = fight.id;
  }
  const prop = f.prop && episode.prop && typeof input.prop === 'boolean' ? input.prop : null;
  return { ballot: { picks, lock, upset, prop } };
}
