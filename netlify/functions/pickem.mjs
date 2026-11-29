// Pro League Pick'em API: ballots, sign-in, scoring and leaderboards.
//
// Environment (Netlify → Site configuration → Environment variables):
//   PICKEM_ADMIN_KEY       required for the producer page (/ballot#admin)
//   GOOGLE_CLIENT_ID       OAuth web client ID for one-tap Google/YouTube sign-in. Until it is set,
//                          name-only test sign-in is on for pilots; setting it switches test sign-in off.
//   PICKEM_TEST_SIGNIN     optional override: "1" forces test sign-in on, "0" forces it off
//   PICKEM_SESSION_SECRET  optional: signs fan sessions. If unset, one is generated and kept in Blobs.
//   PICKEM_LOCAL_STORE     local dev only: folder used instead of Netlify Blobs
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { keys, listValues, store, getMany } from '../lib/pickem-store.mjs';
import { pickSplits, seasonBoards, validateBallot, weeklyRows } from '../lib/pickem-scoring.mjs';

const BOARD_SIZE = 100;
const env = (k) => process.env[k] ?? '';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (status, error) => json({ error }, status);

// ---------- sessions ----------
const b64 = (s) => Buffer.from(s).toString('base64url');
// The signing secret comes from PICKEM_SESSION_SECRET, or is generated once and kept in Blobs.
let secret = '';
async function loadSecret() {
  if (secret) return;
  if (env('PICKEM_SESSION_SECRET')) {
    secret = env('PICKEM_SESSION_SECRET');
    return;
  }
  const stored = await store().get(keys.secret);
  if (stored?.value) {
    secret = stored.value;
    return;
  }
  await store().setJSON(keys.secret, { value: randomBytes(32).toString('base64url'), createdAt: new Date().toISOString() });
  // Read back so two first-ever requests racing each other settle on the same value.
  secret = (await store().get(keys.secret)).value;
}
const testSignIn = () => (env('PICKEM_TEST_SIGNIN') ? env('PICKEM_TEST_SIGNIN') === '1' : !env('GOOGLE_CLIENT_ID'));
const sign = (data) => createHmac('sha256', secret).update(data).digest('base64url');
function issueToken(userId) {
  const body = b64(JSON.stringify({ sub: userId, exp: Date.now() + 1000 * 60 * 60 * 24 * 60 }));
  return `${body}.${sign(body)}`;
}
function readToken(req) {
  const raw = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!raw || !secret) return null;
  const [body, sig] = raw.split('.');
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { sub, exp } = JSON.parse(Buffer.from(body, 'base64url').toString());
    return exp > Date.now() ? sub : null;
  } catch {
    return null;
  }
}
function isAdmin(req) {
  const want = env('PICKEM_ADMIN_KEY');
  const got = req.headers.get('x-admin-key') ?? '';
  if (!want) return false;
  const a = Buffer.from(want);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---------- helpers ----------
const cleanName = (s) =>
  String(s ?? '')
    .replace(/[^\p{L}\p{N} ._'-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
const defaultName = (given, family) => cleanName([given, family ? `${family[0]}.` : ''].filter(Boolean).join(' ')) || 'Fan';

async function readJSON(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

/** What fans may see of an episode: results stay hidden until scored. */
function publicEpisode(ep, splits) {
  if (!ep) return null;
  const { results, ...rest } = ep;
  const locked = Date.now() >= Date.parse(ep.lockAt);
  return { ...rest, locked, results: ep.status === 'final' ? results : undefined, splits: locked ? splits ?? undefined : undefined };
}

async function currentEpisode() {
  const cfg = (await store().get(keys.config)) ?? {};
  if (!cfg.currentEpisodeId) return { cfg, ep: null };
  const ep = await store().get(keys.episode(cfg.currentEpisodeId));
  return { cfg, ep: ep && ep.status !== 'draft' ? ep : null };
}

// Public rows never carry account ids (a Google id is a stable identifier) or tie-break timestamps.
const publicRow = ({ userId: _u, seq: _s, tiebreak: _t, ...r }) => (void _u, void _s, void _t, r);
const mine = (rows, userId) => {
  const i = rows.findIndex((r) => r.userId === userId);
  if (i < 0) return null;
  return { ...publicRow(rows[i]), above: i > 0 ? { name: rows[i - 1].name, score: rows[i - 1].score, rank: rows[i - 1].rank } : null };
};
const trim = (rows) => rows.slice(0, BOARD_SIZE).map(({ breakdown: _b, ...r }) => (void _b, publicRow(r)));

// ---------- scoring ----------
async function scoreEpisode(ep) {
  const ballots = await listValues(keys.ballots(ep.id));
  const rows = weeklyRows(ep, ballots);
  await store().setJSON(keys.scores(ep.id), { episodeId: ep.id, number: ep.number, rows, scoredAt: new Date().toISOString() });
  await store().setJSON(keys.splits(ep.id), pickSplits(ep, ballots));
  await rebuildBoards(ep.season);
  return rows;
}

async function rebuildBoards(season) {
  const cfg = (await store().get(keys.config)) ?? {};
  const eps = (await listValues(keys.episodes)).filter((e) => e.season === season && e.status === 'final');
  const scored = [];
  for (const episode of eps) {
    const s = await store().get(keys.scores(episode.id));
    if (s) scored.push({ episode, rows: s.rows });
  }
  scored.sort((a, b) => a.episode.number - b.episode.number);
  const boards = seasonBoards(scored, { secondHalfFrom: cfg.secondHalfFrom ?? 9 });
  const latest = scored.at(-1);
  await store().setJSON(keys.boards(season), {
    season,
    updatedAt: new Date().toISOString(),
    weekly: latest ? { episodeId: latest.episode.id, number: latest.episode.number, rows: latest.rows } : null,
    ...boards,
  });
}

// ---------- routes ----------
async function route(req, path) {
  const m = req.method;
  const s = store();

  if (m === 'GET' && path === 'config') {
    return json({ googleClientId: env('GOOGLE_CLIENT_ID') || null, testSignIn: testSignIn(), ready: true });
  }

  // Sign-in
  if (m === 'POST' && (path === 'auth/google' || path === 'auth/test')) {
    const body = await readJSON(req);
    let id;
    let profile;
    if (path === 'auth/google') {
      const clientId = env('GOOGLE_CLIENT_ID');
      if (!clientId) return fail(503, 'Google sign-in is not set up yet.');
      const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(body.credential ?? ''))}`);
      const info = await r.json().catch(() => ({}));
      if (!r.ok || info.aud !== clientId || String(info.email_verified) !== 'true') return fail(401, 'Google sign-in failed. Try again.');
      id = `g-${info.sub}`;
      profile = { email: info.email, name: defaultName(info.given_name, info.family_name) };
    } else {
      if (!testSignIn()) return fail(403, 'Test sign-in is off.');
      const name = cleanName(body.name);
      if (name.length < 2) return fail(400, 'Enter a name of at least 2 characters.');
      id = `t-${randomBytes(9).toString('base64url')}`;
      profile = { email: null, name };
    }
    const existing = await s.get(keys.user(id));
    const user = existing ?? { id, name: profile.name, email: profile.email, test: id.startsWith('t-'), createdAt: new Date().toISOString() };
    if (!existing) await s.setJSON(keys.user(id), user);
    return json({ token: issueToken(id), user: { id: user.id, name: user.name, isNew: !existing } });
  }

  if (m === 'GET' && path === 'current') {
    const { ep } = await currentEpisode();
    const splits = ep ? await s.get(keys.splits(ep.id)) : null;
    const userId = readToken(req);
    const ballot = ep && userId ? await s.get(keys.ballot(ep.id, userId)) : null;
    const scores = ep && ep.status === 'final' && ballot ? await s.get(keys.scores(ep.id)) : null;
    return json({ episode: publicEpisode(ep, splits), ballot, myScore: scores ? mine(scores.rows, userId) : null });
  }

  if (path === 'me') {
    const userId = readToken(req);
    if (!userId) return fail(401, 'Sign in first.');
    const user = await s.get(keys.user(userId));
    if (!user) return fail(401, 'Sign in again.');
    if (m === 'PUT') {
      const name = cleanName((await readJSON(req)).name);
      if (name.length < 2) return fail(400, 'Your leaderboard name needs at least 2 characters.');
      user.name = name;
      await s.setJSON(keys.user(userId), user);
    }
    return json({ user: { id: user.id, name: user.name } });
  }

  if (m === 'PUT' && path === 'ballot') {
    const userId = readToken(req);
    if (!userId) return fail(401, 'Sign in to save your picks.');
    const user = await s.get(keys.user(userId));
    if (!user) return fail(401, 'Sign in again.');
    const body = await readJSON(req);
    const { ep } = await currentEpisode();
    if (!ep || ep.id !== body.episodeId) return fail(409, 'That ballot is no longer open. Reload for the current card.');
    const checked = validateBallot(ep, body);
    if (checked.error) return fail(400, checked.error);
    const prev = await s.get(keys.ballot(ep.id, userId));
    const now = new Date().toISOString();
    const ballot = { episodeId: ep.id, userId, name: user.name, ...checked.ballot, submittedAt: now, firstSubmittedAt: prev?.firstSubmittedAt ?? now };
    await s.setJSON(keys.ballot(ep.id, userId), ballot);
    return json({ ballot });
  }

  if (m === 'GET' && path === 'boards') {
    const { cfg, ep } = await currentEpisode();
    const season = Number(new URL(req.url).searchParams.get('season')) || ep?.season || cfg.season;
    const b = season ? await s.get(keys.boards(season)) : null;
    if (!b) return json({ season: season ?? null, boards: null });
    const userId = readToken(req);
    const view = (rows) => ({ rows: trim(rows ?? []), total: rows?.length ?? 0, mine: userId ? mine(rows ?? [], userId) : null });
    return json({
      season,
      updatedAt: b.updatedAt,
      ironFans: b.ironFans,
      boards: {
        weekly: b.weekly ? { episodeId: b.weekly.episodeId, number: b.weekly.number, ...view(b.weekly.rows) } : null,
        season: view(b.season),
        secondHalf: b.secondHalf?.length ? view(b.secondHalf) : null,
        streaks: view(b.streaks),
      },
    });
  }

  // ---------- producer ----------
  if (path.startsWith('admin/')) {
    if (!env('PICKEM_ADMIN_KEY')) return fail(503, 'Set PICKEM_ADMIN_KEY in Netlify to use the producer page.');
    if (!isAdmin(req)) return fail(401, 'Wrong producer key.');
    const sub = path.slice(6);

    if (m === 'GET' && sub === 'state') {
      const cfg = (await s.get(keys.config)) ?? {};
      const episodes = (await listValues(keys.episodes)).sort((a, b) => b.season - a.season || b.number - a.number);
      return json({ config: cfg, episodes });
    }
    if (m === 'PUT' && sub === 'config') {
      const body = await readJSON(req);
      const cfg = (await s.get(keys.config)) ?? {};
      if (body.currentEpisodeId !== undefined) cfg.currentEpisodeId = body.currentEpisodeId || null;
      if (body.secondHalfFrom) cfg.secondHalfFrom = Number(body.secondHalfFrom);
      if (body.season) cfg.season = Number(body.season);
      await s.setJSON(keys.config, cfg);
      return json({ config: cfg });
    }
    if (m === 'PUT' && sub === 'episode') {
      const e = await readJSON(req);
      const season = Number(e.season);
      const number = Number(e.number);
      if (!season || !number) return fail(400, 'Season and episode number are required.');
      if (!Date.parse(e.lockAt)) return fail(400, 'Set the lock time.');
      const fights = (e.fights ?? []).filter((f) => f?.red?.name?.trim() && f?.blue?.name?.trim());
      if (!fights.length) return fail(400, 'Add at least one fight.');
      const id = `s${season}-e${String(number).padStart(2, '0')}`;
      const prev = await s.get(keys.episode(id));
      if (prev?.status === 'final' && e.status !== 'final') return fail(409, 'This episode is already scored. Re-score it from the results panel instead.');
      const episode = {
        id,
        season,
        number,
        title: String(e.title ?? '').slice(0, 80),
        lockAt: new Date(e.lockAt).toISOString(),
        status: ['draft', 'open'].includes(e.status) ? e.status : prev?.status ?? 'draft',
        fights: fights.map((f, i) => ({
          id: f.id || `f${i + 1}`,
          red: { name: f.red.name.trim().slice(0, 40), record: String(f.red.record ?? '').slice(0, 20) },
          blue: { name: f.blue.name.trim().slice(0, 40), record: String(f.blue.record ?? '').slice(0, 20) },
          stat: String(f.stat ?? '').slice(0, 140),
          underdog: ['red', 'blue'].includes(f.underdog) ? f.underdog : null,
        })),
        prop: String(e.prop ?? '').trim().slice(0, 140) || null,
        features: { lock: true, method: !!e.features?.method, upset: !!e.features?.upset, prop: !!e.features?.prop },
        winnerMultiplier: e.winnerMultiplier === 2 ? 2 : 1,
        upsetMultiplier: e.upsetMultiplier === 2 ? 2 : 1,
        results: prev?.results,
        createdAt: prev?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await s.setJSON(keys.episode(id), episode);
      return json({ episode });
    }
    if (m === 'GET' && sub === 'splits') {
      const id = new URL(req.url).searchParams.get('episode');
      const ep = id && (await s.get(keys.episode(id)));
      if (!ep) return fail(404, 'No such episode.');
      const splits = pickSplits(ep, await listValues(keys.ballots(ep.id)));
      // Fans see splits only after lock, so only publish them then.
      if (Date.now() >= Date.parse(ep.lockAt)) await s.setJSON(keys.splits(ep.id), splits);
      return json({ splits, published: Date.now() >= Date.parse(ep.lockAt) });
    }
    if (m === 'POST' && sub === 'score') {
      const body = await readJSON(req);
      const ep = await s.get(keys.episode(String(body.episodeId)));
      if (!ep) return fail(404, 'No such episode.');
      if (Date.now() < Date.parse(ep.lockAt)) return fail(409, 'Picks have not locked yet. Score after the episode airs.');
      const r = body.results ?? {};
      const voided = (r.voided ?? []).filter((v) => ep.fights.some((f) => f.id === v));
      const fights = {};
      for (const f of ep.fights) {
        if (voided.includes(f.id)) continue;
        const res = r.fights?.[f.id];
        if (!['red', 'blue'].includes(res?.winner)) return fail(400, `Enter the winner of ${f.red.name} vs ${f.blue.name}, or void it.`);
        fights[f.id] = { winner: res.winner, method: ['ko', 'decision', 'damage'].includes(res.method) ? res.method : null };
      }
      ep.results = { fights, voided, prop: typeof r.prop === 'boolean' ? r.prop : null };
      ep.status = 'final';
      ep.scoredAt = new Date().toISOString();
      await s.setJSON(keys.episode(ep.id), ep);
      const rows = await scoreEpisode(ep);
      return json({ episode: ep, players: rows.length, top: trim(rows).slice(0, 10) });
    }
    if (m === 'GET' && sub === 'export') {
      const q = new URL(req.url).searchParams;
      const ep = await s.get(keys.episode(String(q.get('episode'))));
      if (!ep) return fail(404, 'No such episode.');
      const csv = (rows) => rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const label = (f) => `${f.red.name} vs ${f.blue.name}`;
      let rows;
      if (q.get('kind') === 'scores') {
        const sc = await s.get(keys.scores(ep.id));
        if (!sc) return fail(409, 'Score the episode first.');
        const users = new Map((await getMany(sc.rows.map((r) => keys.user(r.userId)))).map((u) => [u.id, u]));
        rows = [['rank', 'name', 'email', 'score', 'winners', 'lock', 'methods', 'upset', 'prop', 'perfect', 'streak', 'submitted_at']];
        for (const r of sc.rows) rows.push([r.rank, r.name, users.get(r.userId)?.email, r.score, ...Object.values(r.breakdown), new Date(r.tiebreak).toISOString()]);
      } else {
        const ballots = await listValues(keys.ballots(ep.id));
        rows = [['name', 'submitted_at', ...ep.fights.flatMap((f) => [`${label(f)}: winner`, `${label(f)}: method`]), 'lock', 'upset', 'prop']];
        const corner = (f, c) => (c ? f[c].name : '');
        for (const b of ballots) {
          rows.push([
            b.name,
            b.submittedAt,
            ...ep.fights.flatMap((f) => [corner(f, b.picks[f.id]?.winner), b.picks[f.id]?.method ?? '']),
            b.lock ? label(ep.fights.find((f) => f.id === b.lock)) : '',
            b.upset ? label(ep.fights.find((f) => f.id === b.upset)) : '',
            b.prop === null || b.prop === undefined ? '' : b.prop ? 'yes' : 'no',
          ]);
        }
      }
      return new Response(csv(rows), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${ep.id}-${q.get('kind') === 'scores' ? 'scores' : 'ballots'}.csv"`, 'cache-control': 'no-store' } });
    }
  }
  return fail(404, 'Not found.');
}

export default async (req) => {
  const path = new URL(req.url).pathname.replace(/^\/api\/pickem\/?/, '').replace(/\/$/, '');
  try {
    await loadSecret();
    return await route(req, path);
  } catch (err) {
    console.error(err);
    return fail(500, 'Something went wrong. Try again in a moment.');
  }
};

export const config = { path: '/api/pickem/*' };
