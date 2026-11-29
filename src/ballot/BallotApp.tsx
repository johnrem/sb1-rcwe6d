import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, Flame, Loader2, Lock, LogOut, Pencil, Star, Trophy, X } from 'lucide-react';
import { api, getToken, setToken } from './api';
import { METHOD_LABEL, type Ballot, type BallotPicks, type BoardRow, type Boards, type BoardView, type Corner, type Episode, type Fight, type Method } from './types';

interface Config {
  googleClientId: string | null;
  testSignIn: boolean;
  ready: boolean;
}
interface Current {
  episode: Episode | null;
  ballot: Ballot | null;
  myScore: BoardRow | null;
}
type User = { id: string; name: string };

const EMPTY: BallotPicks = { picks: {}, lock: null, upset: null, prop: null };
const draftKey = (id: string) => `pickem:draft:${id}`;
const readDraft = (id: string): BallotPicks | null => {
  try {
    const raw = localStorage.getItem(draftKey(id));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
const writeDraft = (id: string, b: BallotPicks) => {
  try {
    localStorage.setItem(draftKey(id), JSON.stringify(b));
  } catch {
    // Storage blocked: the draft just isn't remembered.
  }
};

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function countdown(ms: number) {
  if (ms <= 0) return 'Locked';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `Locks in ${d}d ${h}h`;
  if (h > 0) return `Locks in ${h}h ${m}m`;
  return `Locks in ${m}m ${s % 60}s`;
}

const lockTimeLabel = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

export function BallotApp() {
  const [config, setConfig] = useState<Config | null>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [boards, setBoards] = useState<Boards | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<'picks' | 'board' | 'rules'>('picks');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [c, cur, b] = await Promise.all([api<Config>('config'), api<Current>('current'), api<Boards>('boards')]);
      setConfig(c);
      setCurrent(cur);
      setBoards(b);
      if (getToken()) {
        try {
          setUser((await api<{ user: User }>('me')).user);
        } catch {
          setToken(null);
        }
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const signOut = () => {
    setToken(null);
    setUser(null);
    load();
  };

  const ep = current?.episode;
  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-100 [font-feature-settings:'tnum']">
      <div className="mx-auto max-w-xl px-4 pb-32">
        <header className="pt-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-blue-600 text-white">
                <Trophy className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Pro League</div>
                <div className="-mt-0.5 text-lg font-black uppercase tracking-tight">Pick'em</div>
              </div>
            </div>
            {user && (
              <AccountChip user={user} onRename={(u) => setUser(u)} onSignOut={signOut} />
            )}
          </div>
          {ep && <EpisodeBar ep={ep} />}
        </header>

        <nav className="sticky top-0 z-20 -mx-4 mt-4 flex gap-1 border-b border-white/10 bg-[#0b0d12]/95 px-4 backdrop-blur" aria-label="Sections">
          {(
            [
              ['picks', 'My picks'],
              ['board', 'Leaderboard'],
              ['rules', 'How it works'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`border-b-2 px-3 py-3 text-sm font-semibold transition ${tab === id ? 'border-white text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
            >
              {label}
            </button>
          ))}
        </nav>

        {error && <p className="mt-6 rounded-xl bg-red-500/10 p-4 text-sm text-red-200 ring-1 ring-red-500/30">{error}</p>}
        {!config || !current ? (
          !error && (
            <div className="flex justify-center py-20 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )
        ) : tab === 'picks' ? (
          <PicksTab config={config} current={current} user={user} onUser={setUser} onSaved={(ballot) => setCurrent((c) => (c ? { ...c, ballot } : c))} />
        ) : tab === 'board' ? (
          <BoardTab boards={boards} signedIn={!!user} />
        ) : (
          <RulesTab />
        )}
      </div>
    </div>
  );
}

function EpisodeBar({ ep }: { ep: Episode }) {
  const now = useNow();
  const left = Date.parse(ep.lockAt) - now;
  const final = ep.status === 'final';
  return (
    <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <div className="text-xs font-medium text-slate-400">
          Season {ep.season} · Episode {ep.number}
        </div>
        <h1 className="text-2xl font-black leading-tight">{ep.title || `Episode ${ep.number} card`}</h1>
      </div>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
          final ? 'bg-emerald-500/15 text-emerald-300' : left > 0 ? 'bg-amber-400/15 text-amber-200' : 'bg-white/10 text-slate-300'
        }`}
      >
        {final ? <Check className="h-3.5 w-3.5" /> : left > 0 ? <Clock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
        {final ? 'Results are in' : countdown(left)}
      </span>
    </div>
  );
}

function AccountChip({ user, onRename, onSignOut }: { user: User; onRename: (u: User) => void; onSignOut: () => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [err, setErr] = useState('');
  if (editing) {
    return (
      <form
        className="flex items-center gap-1"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            onRename((await api<{ user: User }>('me', { method: 'PUT', body: { name } })).user);
            setEditing(false);
          } catch (x) {
            setErr((x as Error).message);
          }
        }}
      >
        <input autoFocus aria-label="Leaderboard name" title={err} maxLength={24} value={name} onChange={(e) => setName(e.target.value)} className="w-32 rounded-lg bg-white/10 px-2 py-1 text-sm text-white ring-1 ring-white/20 focus:outline-none focus:ring-white/50" />
        <button className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-slate-900">Save</button>
      </form>
    );
  }
  return (
    <div className="flex items-center gap-1 text-sm">
      <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium hover:bg-white/15" title="Change your leaderboard name">
        {user.name} <Pencil className="h-3 w-3 text-slate-400" />
      </button>
      <button onClick={onSignOut} className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" title="Sign out" aria-label="Sign out">
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

// ---------------- Picks ----------------

function PicksTab({ config, current, user, onUser, onSaved }: { config: Config; current: Current; user: User | null; onUser: (u: User) => void; onSaved: (b: Ballot) => void }) {
  const ep = current.episode;
  const now = useNow();
  const [draft, setDraft] = useState<BallotPicks>(EMPTY);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [signIn, setSignIn] = useState(false);
  const saveAfterSignIn = useRef(false);

  useEffect(() => {
    if (!ep) return;
    const saved = current.ballot;
    const local = readDraft(ep.id);
    setDraft(local ?? (saved ? { picks: saved.picks, lock: saved.lock, upset: saved.upset, prop: saved.prop } : EMPTY));
    setDirty(!!local && !!saved && JSON.stringify(local) !== JSON.stringify({ picks: saved.picks, lock: saved.lock, upset: saved.upset, prop: saved.prop }));
  }, [ep, current.ballot]);

  if (!ep) {
    return (
      <div className="mt-10 rounded-2xl bg-white/5 p-6 text-center ring-1 ring-white/10">
        <h2 className="text-lg font-bold">No ballot open right now</h2>
        <p className="mt-1 text-sm text-slate-400">The next fight card drops on Monday. Check the leaderboard while you wait.</p>
      </div>
    );
  }

  const locked = now >= Date.parse(ep.lockAt) || ep.status !== 'open';
  const final = ep.status === 'final';
  const editable = !locked;
  const picked = ep.fights.filter((f) => draft.picks[f.id]?.winner).length;
  const complete = picked === ep.fights.length;

  const update = (fn: (d: BallotPicks) => BallotPicks) => {
    if (!editable) return;
    setDraft((d) => {
      const next = fn(d);
      writeDraft(ep.id, next);
      return next;
    });
    setDirty(true);
    setMsg(null);
  };

  const pickWinner = (f: Fight, c: Corner) =>
    update((d) => ({ ...d, picks: { ...d.picks, [f.id]: { ...d.picks[f.id], winner: c } }, upset: d.upset === f.id && f.underdog !== c ? null : d.upset }));
  const pickMethod = (f: Fight, m: Method) =>
    update((d) => ({ ...d, picks: { ...d.picks, [f.id]: { ...d.picks[f.id], method: d.picks[f.id]?.method === m ? undefined : m } } }));
  const toggleLock = (f: Fight) => update((d) => ({ ...d, lock: d.lock === f.id ? null : f.id }));
  const toggleUpset = (f: Fight) =>
    update((d) =>
      d.upset === f.id ? { ...d, upset: null } : { ...d, upset: f.id, picks: { ...d.picks, [f.id]: { ...d.picks[f.id], winner: f.underdog! } } },
    );

  const save = async () => {
    if (!complete) return setMsg({ kind: 'err', text: `Pick a winner in every fight (${picked} of ${ep.fights.length} done).` });
    if (!user) {
      saveAfterSignIn.current = true;
      return setSignIn(true);
    }
    setSaving(true);
    try {
      const { ballot } = await api<{ ballot: Ballot }>('ballot', { method: 'PUT', body: { episodeId: ep.id, ...draft } });
      onSaved(ballot);
      try {
        localStorage.removeItem(draftKey(ep.id));
      } catch {
        // ignore
      }
      setDirty(false);
      setMsg({ kind: 'ok', text: `Picks locked in. You can change them until ${lockTimeLabel(ep.lockAt)}.` });
    } catch (e) {
      setMsg({ kind: 'err', text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const signedIn = (u: User) => {
    onUser(u);
    setSignIn(false);
    if (saveAfterSignIn.current) {
      saveAfterSignIn.current = false;
      setTimeout(() => document.getElementById('save-picks')?.click(), 0);
    }
  };

  const splits = ep.splits;
  return (
    <div className="mt-5 space-y-4">
      {final && current.myScore && <ScoreCard row={current.myScore} />}
      {final && !current.ballot && <Notice>You didn't enter this week. The next card drops Monday: every week is a fresh weekly board.</Notice>}
      {!final && locked && (
        <Notice>
          Picks are locked. {current.ballot ? 'Your ballot is in.' : "You didn't get a ballot in this week."} Results post within 3 hours of the episode.
        </Notice>
      )}
      {editable && ep.number === 1 && <Notice tone="gold">Enter this week to earn the Founding Fan badge. It's never offered again.</Notice>}

      {ep.fights.map((f, i) => (
        <FightCard
          key={f.id}
          index={i}
          fight={f}
          ep={ep}
          pick={draft.picks[f.id]}
          isLock={draft.lock === f.id}
          isUpset={draft.upset === f.id}
          editable={editable}
          split={splits?.fights[f.id] ? { ...splits.fights[f.id], total: splits.total } : undefined}
          onWinner={(c) => pickWinner(f, c)}
          onMethod={(m) => pickMethod(f, m)}
          onLock={() => toggleLock(f)}
          onUpset={() => toggleUpset(f)}
        />
      ))}

      {ep.features.prop && ep.prop && (
        <section className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Prop of the Week · +5</div>
          <p className="mt-1 font-semibold">{ep.prop}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {([true, false] as const).map((v) => {
              const on = draft.prop === v;
              const right = final && ep.results?.prop === v;
              return (
                <button
                  key={String(v)}
                  disabled={!editable}
                  onClick={() => update((d) => ({ ...d, prop: d.prop === v ? null : v }))}
                  className={`rounded-xl py-2.5 text-sm font-bold ring-1 transition ${on ? 'bg-white text-slate-900 ring-white' : 'bg-white/5 text-slate-200 ring-white/10 enabled:hover:bg-white/10'} ${right ? 'outline outline-2 outline-emerald-400' : ''}`}
                >
                  {v ? 'Yes' : 'No'}
                  {splits && <span className="ml-1.5 text-xs font-medium opacity-60">{pct(v ? splits.prop.yes : splits.prop.no, splits.total)}%</span>}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {editable && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0b0d12]/95 backdrop-blur">
          <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="min-w-0 flex-1 text-xs">
              {msg ? (
                <span className={msg.kind === 'ok' ? 'text-emerald-300' : 'text-red-300'}>{msg.text}</span>
              ) : current.ballot && !dirty ? (
                <span className="text-emerald-300">Your picks are in. Change anything until lock.</span>
              ) : (
                <span className="text-slate-400">
                  {picked} of {ep.fights.length} winners picked{draft.lock ? ' · Lock set' : ' · Set a Lock for double points'}
                </span>
              )}
            </div>
            <button
              id="save-picks"
              onClick={save}
              disabled={saving || (!!current.ballot && !dirty)}
              className="inline-flex flex-none items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-black uppercase tracking-wide text-slate-900 shadow-lg transition enabled:hover:bg-slate-200 disabled:opacity-40"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {current.ballot ? 'Update picks' : 'Lock in picks'}
            </button>
          </div>
        </div>
      )}

      {signIn && <SignInSheet config={config} onClose={() => setSignIn(false)} onSignedIn={signedIn} />}
    </div>
  );
}

function Notice({ children, tone }: { children: React.ReactNode; tone?: 'gold' }) {
  return (
    <p className={`rounded-xl px-4 py-3 text-sm ring-1 ${tone === 'gold' ? 'bg-amber-400/10 text-amber-100 ring-amber-400/30' : 'bg-white/5 text-slate-300 ring-white/10'}`}>{children}</p>
  );
}

function FightCard({
  index,
  fight: f,
  ep,
  pick,
  isLock,
  isUpset,
  editable,
  split,
  onWinner,
  onMethod,
  onLock,
  onUpset,
}: {
  index: number;
  fight: Fight;
  ep: Episode;
  pick?: { winner?: Corner; method?: Method };
  isLock: boolean;
  isUpset: boolean;
  editable: boolean;
  split?: { red: number; blue: number; total: number };
  onWinner: (c: Corner) => void;
  onMethod: (m: Method) => void;
  onLock: () => void;
  onUpset: () => void;
}) {
  const result = ep.status === 'final' ? ep.results?.fights[f.id] : undefined;
  const voided = ep.status === 'final' && ep.results?.voided.includes(f.id);
  const corner = (c: Corner) => {
    const bot = f[c];
    const on = pick?.winner === c;
    const won = result?.winner === c;
    const colors = c === 'red' ? (on ? 'bg-red-600 ring-red-400 text-white' : 'bg-red-950/40 ring-red-500/25 enabled:hover:bg-red-900/50') : on ? 'bg-blue-600 ring-blue-400 text-white' : 'bg-blue-950/40 ring-blue-500/25 enabled:hover:bg-blue-900/50';
    return (
      <button
        disabled={!editable}
        onClick={() => onWinner(c)}
        aria-pressed={on}
        className={`relative flex min-h-[88px] flex-col justify-between rounded-xl p-3 text-left ring-1 transition ${colors} ${won ? 'outline outline-2 outline-offset-2 outline-emerald-400' : ''}`}
      >
        <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">
          {c === 'red' ? 'Red corner' : 'Blue corner'}
          {f.underdog === c && ' · Underdog'}
        </span>
        <span className="mt-1 text-base font-black leading-tight">{bot.name}</span>
        <span className="mt-0.5 flex items-center justify-between text-xs opacity-80">
          <span>{bot.record}</span>
          {split && <span className="font-semibold">{pct(split[c], split.total)}%</span>}
        </span>
        {result && on && (
          <span className={`absolute right-2 top-2 rounded-full p-0.5 ${won ? 'bg-emerald-400 text-slate-900' : 'bg-white/20 text-white'}`}>{won ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}</span>
        )}
      </button>
    );
  };
  return (
    <section className={`rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/10 ${voided ? 'opacity-50' : ''}`}>
      <div className="flex items-baseline justify-between gap-2 px-1 pb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Fight {index + 1}
          {voided && ' · Voided'}
        </span>
        {result?.method && <span className="text-xs font-semibold text-emerald-300">{METHOD_LABEL[result.method]}</span>}
      </div>
      {f.stat && <p className="px-1 pb-2 text-sm text-slate-300">{f.stat}</p>}
      <div className="grid grid-cols-2 gap-2">
        {corner('red')}
        {corner('blue')}
      </div>
      {ep.features.method && pick?.winner && (
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="How does it end? (+5)">
          {(Object.keys(METHOD_LABEL) as Method[]).map((m) => (
            <button
              key={m}
              disabled={!editable}
              onClick={() => onMethod(m)}
              aria-pressed={pick.method === m}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${pick.method === m ? 'bg-white text-slate-900 ring-white' : 'bg-white/5 text-slate-300 ring-white/10 enabled:hover:bg-white/10'}`}
            >
              {METHOD_LABEL[m]}
            </button>
          ))}
          <span className="self-center pl-1 text-[11px] text-slate-500">+5 if right</span>
        </div>
      )}
      {(editable || isLock || isUpset) && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            disabled={!editable || !pick?.winner}
            onClick={onLock}
            aria-pressed={isLock}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition disabled:opacity-40 ${isLock ? 'bg-amber-400 text-slate-900 ring-amber-300' : 'bg-white/5 text-amber-200 ring-amber-400/30 enabled:hover:bg-amber-400/10'}`}
          >
            <Star className="h-3.5 w-3.5" /> {isLock ? 'Lock of the Week' : 'Make it my Lock (x2)'}
          </button>
          {ep.features.upset && f.underdog && (
            <button
              disabled={!editable}
              onClick={onUpset}
              aria-pressed={isUpset}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition disabled:opacity-40 ${isUpset ? 'bg-orange-500 text-white ring-orange-400' : 'bg-white/5 text-orange-200 ring-orange-500/30 enabled:hover:bg-orange-500/10'}`}
            >
              <Flame className="h-3.5 w-3.5" /> {isUpset ? `Upset call: ${f[f.underdog].name}` : `Call the upset (+${10 * (ep.upsetMultiplier ?? 1)})`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function ScoreCard({ row }: { row: BoardRow }) {
  const b = row.breakdown;
  const parts = b
    ? ([
        ['Winners', b.winners],
        ['Lock', b.lock],
        ['Methods', b.methods],
        ['Upset', b.upset],
        ['Prop', b.prop],
        ['Perfect card', b.perfect],
        ['Streak', b.streak],
      ] as const).filter(([, v]) => v > 0)
    : [];
  return (
    <section className="rounded-2xl bg-gradient-to-br from-red-600/20 via-white/5 to-blue-600/20 p-4 ring-1 ring-white/15">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Your week</div>
          <div className="text-4xl font-black">{row.score}</div>
        </div>
        <div className="text-right text-sm text-slate-300">
          <div className="text-2xl font-black text-white">#{row.rank}</div>
          {row.correct !== undefined && (
            <div>
              {row.correct} of {row.scored} winners
            </div>
          )}
        </div>
      </div>
      {parts.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {parts.map(([k, v]) => (
            <span key={k} className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">
              {k} +{v}
            </span>
          ))}
        </div>
      )}
      {row.above && (
        <p className="mt-3 text-sm text-slate-300">
          Next target: <span className="font-semibold text-white">{row.above.name}</span> (#{row.above.rank}), {row.above.score - row.score} points ahead.
        </p>
      )}
    </section>
  );
}

// ---------------- Sign-in ----------------

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
        };
      };
    };
  }
}

let gisPromise: Promise<void> | null = null;
const loadGis = () =>
  (gisPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load Google sign-in.'));
    document.head.appendChild(s);
  }));

function SignInSheet({ config, onClose, onSignedIn }: { config: Config; onClose: () => void; onSignedIn: (u: User) => void }) {
  const googleEl = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [testName, setTestName] = useState('');
  const [named, setNamed] = useState<User | null>(null);
  const [name, setName] = useState('');

  const finish = useCallback((token: string, user: User & { isNew?: boolean }) => {
    setToken(token);
    if (user.isNew) {
      setNamed(user);
      setName(user.name);
    } else onSignedIn(user);
  }, [onSignedIn]);

  useEffect(() => {
    if (!config.googleClientId || named) return;
    let live = true;
    loadGis()
      .then(() => {
        if (!live || !googleEl.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: config.googleClientId!,
          callback: async ({ credential }) => {
            setBusy(true);
            try {
              const r = await api<{ token: string; user: User & { isNew: boolean } }>('auth/google', { method: 'POST', body: { credential } });
              finish(r.token, r.user);
            } catch (e) {
              setErr((e as Error).message);
            } finally {
              setBusy(false);
            }
          },
        });
        window.google.accounts.id.renderButton(googleEl.current, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: 280 });
      })
      .catch((e) => setErr(e.message));
    return () => {
      live = false;
    };
  }, [config.googleClientId, named, finish]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center" onMouseDown={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-[#14171f] p-6 ring-1 ring-white/10 sm:rounded-3xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Sign in to save your picks">
        {named ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                onSignedIn((await api<{ user: User }>('me', { method: 'PUT', body: { name } })).user);
              } catch (x) {
                setErr((x as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <h2 className="text-xl font-black">Pick your leaderboard name</h2>
            <p className="mt-1 text-sm text-slate-400">This is what everyone sees on the boards. You can change it any time.</p>
            <input autoFocus maxLength={24} value={name} onChange={(e) => setName(e.target.value)} className="mt-4 w-full rounded-xl bg-white/10 px-4 py-3 text-white ring-1 ring-white/20 focus:outline-none focus:ring-white/50" />
            {err && <p className="mt-2 text-sm text-red-300">{err}</p>}
            <button disabled={busy} className="mt-4 w-full rounded-xl bg-white py-3 font-black uppercase tracking-wide text-slate-900 disabled:opacity-50">
              Save and lock in picks
            </button>
          </form>
        ) : (
          <>
            <h2 className="text-xl font-black">Sign in to lock in your picks</h2>
            <p className="mt-1 text-sm text-slate-400">One tap with your Google or YouTube account. Free to play, no app, no new password.</p>
            {config.googleClientId && <div ref={googleEl} className="mt-5 flex min-h-[44px] justify-center" />}
            {config.testSignIn && (
              <form
                className="mt-5 border-t border-white/10 pt-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    const r = await api<{ token: string; user: User }>('auth/test', { method: 'POST', body: { name: testName } });
                    finish(r.token, { ...r.user, isNew: false });
                  } catch (x) {
                    setErr((x as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Test sign-in (pilot only)</label>
                <div className="mt-2 flex gap-2">
                  <input value={testName} onChange={(e) => setTestName(e.target.value)} placeholder="Your name" maxLength={24} className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-2.5 text-white ring-1 ring-white/20 focus:outline-none focus:ring-white/50" />
                  <button disabled={busy} className="rounded-xl bg-white px-4 font-bold text-slate-900 disabled:opacity-50">
                    Go
                  </button>
                </div>
              </form>
            )}
            {!config.googleClientId && !config.testSignIn && <p className="mt-4 text-sm text-amber-200">Sign-in isn't switched on yet. Check back soon.</p>}
            {busy && <Loader2 className="mx-auto mt-3 h-5 w-5 animate-spin text-slate-400" />}
            {err && <p className="mt-3 text-sm text-red-300">{err}</p>}
            <button onClick={onClose} className="mt-5 w-full py-2 text-sm text-slate-400 hover:text-white">
              Not now (your picks stay on this device)
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------- Leaderboard ----------------

function BoardTab({ boards, signedIn }: { boards: Boards | null; signedIn: boolean }) {
  const b = boards?.boards;
  const options = useMemo(
    () =>
      b
        ? ([
            b.weekly && (['weekly', `Week ${b.weekly.number}`] as const),
            ['season', 'Season'] as const,
            b.secondHalf && (['secondHalf', 'Second half'] as const),
            ['streaks', 'Streaks'] as const,
          ].filter(Boolean) as (readonly ['weekly' | 'season' | 'secondHalf' | 'streaks', string])[])
        : [],
    [b],
  );
  const [which, setWhich] = useState<'weekly' | 'season' | 'secondHalf' | 'streaks'>('weekly');
  if (!b) {
    return (
      <div className="mt-10 rounded-2xl bg-white/5 p-6 text-center ring-1 ring-white/10">
        <h2 className="text-lg font-bold">Boards go up with the first results</h2>
        <p className="mt-1 text-sm text-slate-400">Lock in your picks and your name lands here on results night.</p>
      </div>
    );
  }
  const active = options.some(([id]) => id === which) ? which : options[0][0];
  const view = b[active] as BoardView;
  const streaks = active === 'streaks';
  const unit = streaks ? 'in a row' : 'pts';
  return (
    <div className="mt-5">
      <div className="flex gap-1 rounded-xl bg-white/5 p-1 ring-1 ring-white/10">
        {options.map(([id, label]) => (
          <button key={id} onClick={() => setWhich(id)} className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${active === id ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-400">
        {active === 'weekly' && 'Resets every episode. Anyone can win any week.'}
        {active === 'season' && 'Every point this season. The prestige board.'}
        {active === 'secondHalf' && 'A fresh race from the midpoint of the season.'}
        {streaks && `Longest run of correct picks. ${boards?.ironFans ?? 0} Iron Fans have entered every week.`}
      </p>

      {view.mine ? (
        <div className="mt-3 rounded-2xl bg-gradient-to-r from-red-600/25 to-blue-600/25 p-4 ring-1 ring-white/15">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">You're #{view.mine.rank.toLocaleString()} of {view.total.toLocaleString()}</span>
            <span className="text-lg font-black">
              {view.mine.score} <span className="text-xs font-semibold text-slate-300">{unit}</span>
            </span>
          </div>
          {view.mine.above ? (
            <p className="mt-1 text-sm text-slate-300">
              Chase <span className="font-semibold text-white">{view.mine.above.name}</span> (#{view.mine.above.rank}): {view.mine.above.score - view.mine.score} {streaks ? 'more' : 'points'} ahead.
            </p>
          ) : (
            <p className="mt-1 text-sm text-amber-200">You're on top. Defend it.</p>
          )}
        </div>
      ) : (
        !signedIn && <p className="mt-3 text-sm text-slate-400">Sign in with your picks to see your own rank and who's one spot above you.</p>
      )}

      <ol className="mt-4 divide-y divide-white/5 overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/10">
        {view.rows.map((r) => (
          <li key={r.rank} className={`flex items-center gap-3 px-4 py-2.5 ${view.mine?.rank === r.rank ? 'bg-white/10' : ''}`}>
            <span className={`w-8 text-right text-sm font-black ${r.rank <= 3 ? 'text-amber-300' : 'text-slate-500'}`}>{r.rank}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{r.name}</span>
            <span className="flex gap-1">
              {r.foundingFan && <Badge title="Founding Fan: entered Episode 1">FF</Badge>}
              {!!r.perfect && <Badge title="Perfect card">PC{typeof r.perfect === 'number' && r.perfect > 1 ? `×${r.perfect}` : ''}</Badge>}
              {streaks && !!r.ironFan && <Badge title="Iron Fan: weeks in a row entered">IF {r.ironFan}</Badge>}
            </span>
            <span className="w-14 text-right font-black">{r.score}</span>
          </li>
        ))}
      </ol>
      {view.total > view.rows.length && <p className="mt-2 text-center text-xs text-slate-500">Top {view.rows.length} of {view.total.toLocaleString()} players shown.</p>}
    </div>
  );
}

const Badge = ({ children, title }: { children: React.ReactNode; title: string }) => (
  <span title={title} className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
    {children}
  </span>
);

// ---------------- Rules ----------------

function RulesTab() {
  const rows: [string, string][] = [
    ['Correct winner', '10 per fight'],
    ['Correct method (with the right winner)', '+5'],
    ['Lock of the Week', 'Doubles that winner'],
    ['Upset call lands', '+10'],
    ['Prop of the Week', '+5'],
    ['Perfect card (every winner)', '+15'],
    ['Streak: 3+ right in a row in an episode', '+2 each'],
  ];
  return (
    <div className="mt-5 space-y-5 text-sm text-slate-300">
      <section>
        <h2 className="text-lg font-black text-white">Every episode is a game</h2>
        <p className="mt-1">
          The fight card drops Monday. Pick a winner in every fight, then add a method, your Lock of the Week, an upset call and the Prop when they're live. Picks lock 1 hour
          before the episode. Late picks don't count. Results and leaderboards post within 3 hours of the episode.
        </p>
      </section>
      <section className="overflow-hidden rounded-2xl ring-1 ring-white/10">
        <table className="w-full">
          <tbody className="divide-y divide-white/5">
            {rows.map(([k, v]) => (
              <tr key={k} className="bg-white/[0.03]">
                <td className="px-4 py-2.5">{k}</td>
                <td className="px-4 py-2.5 text-right font-bold text-white">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h3 className="font-bold text-white">Three boards</h3>
        <p className="mt-1">Weekly resets every episode. Season adds up every point. Streaks tracks your longest run of right picks, plus Iron Fans who enter every week. A Second Half board opens mid-season.</p>
      </section>
      <section>
        <h3 className="font-bold text-white">Ties and fairness</h3>
        <p className="mt-1">
          On the weekly board, a tie goes to whoever locked in their final picks earliest. On the season board, to whoever joined earliest. If a fight result leaks widely before lock, that
          fight is voided for everyone and we say so the same night.
        </p>
      </section>
      <section>
        <h3 className="font-bold text-white">Free to play</h3>
        <p className="mt-1">No entry fee, no cash, no odds. Bragging rights, badges and prizes listed in the official rules.</p>
      </section>
    </div>
  );
}
