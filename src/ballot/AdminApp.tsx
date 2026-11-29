import { useCallback, useEffect, useState } from 'react';
import { ClipboardCopy, Download, Loader2, Plus, Radio, Trash2, Trophy } from 'lucide-react';
import { api } from './api';
import { METHOD_LABEL, type Corner, type Episode, type Fight, type Method, type Splits } from './types';
import { SEASON_ARC } from '../studio/pickem';

const KEY = 'pickem:admin-key';
const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100';
const label = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';
const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition disabled:opacity-50';

interface State {
  config: { currentEpisodeId?: string | null; secondHalfFrom?: number };
  episodes: Episode[];
}

type Draft = Omit<Episode, 'id' | 'results' | 'lockAt'> & { lockLocal: string };

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const blankFight = (i: number): Fight => ({ id: `f${i + 1}`, red: { name: '', record: '' }, blue: { name: '', record: '' }, stat: '', underdog: null });

/** Ballot features follow the playbook: methods from Ep 2, upset call from Ep 4, prop from Ep 5. */
function arcDefaults(number: number) {
  return {
    features: { lock: true, method: number >= 2, upset: number >= 4, prop: number >= 5 },
    winnerMultiplier: number === 17 ? 2 : 1,
    upsetMultiplier: number === 10 || number === 11 ? 2 : 1,
  };
}

function newDraft(season: number, number: number): Draft {
  return { season, number, title: '', status: 'draft', fights: Array.from({ length: 5 }, (_, i) => blankFight(i)), prop: '', lockLocal: '', ...arcDefaults(number) };
}

/** Accepts the Content Studio card format: "Bot A (3-1) vs Bot B (2-2) | stat: …". */
function parseCard(text: string): Fight[] {
  const bot = (s: string) => {
    const m = s.trim().match(/^(.*?)\s*(?:\(([^)]*)\))?$/);
    return { name: (m?.[1] ?? s).trim(), record: (m?.[2] ?? '').trim() };
  };
  return text
    .split('\n')
    .map((l) => l.trim().replace(/^\d+[.)]\s*/, ''))
    .filter((l) => /\svs\.?\s/i.test(l))
    .map((l, i) => {
      const [match, ...rest] = l.split('|');
      const [a, b] = match.split(/\s+vs\.?\s+/i);
      return { id: `f${i + 1}`, red: bot(a), blue: bot(b ?? ''), stat: rest.join('|').replace(/^\s*stat:\s*/i, '').trim(), underdog: null };
    });
}

export function AdminApp() {
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY) ?? '');
  const [state, setState] = useState<State | null>(null);
  const [err, setErr] = useState('');
  const [selected, setSelected] = useState<string | 'new' | null>(null);

  const load = useCallback(async (k = key) => {
    try {
      const s = await api<State>('admin/state', { adminKey: k });
      setState(s);
      setErr('');
      sessionStorage.setItem(KEY, k);
      return s;
    } catch (e) {
      setErr((e as Error).message);
      setState(null);
    }
  }, [key]);

  useEffect(() => {
    if (key) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <form
          className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
          onSubmit={(e) => {
            e.preventDefault();
            load(key);
          }}
        >
          <h1 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Trophy className="h-5 w-5 text-amber-500" /> Pick'em producer
          </h1>
          <p className="mt-1 text-sm text-slate-500">Enter the producer key (PICKEM_ADMIN_KEY in Netlify).</p>
          <input type="password" autoFocus className={`${input} mt-4`} value={key} onChange={(e) => setKey(e.target.value)} />
          {err && <p className="mt-2 text-sm text-rose-600">{err}</p>}
          <button className={`${btn} mt-4 w-full bg-slate-900 text-white hover:bg-slate-800`}>Open</button>
        </form>
      </div>
    );
  }

  const current = state.config.currentEpisodeId;
  const ep = state.episodes.find((e) => e.id === selected);
  const nextNumber = (state.episodes[0]?.number ?? 0) + 1;
  const nextSeason = state.episodes[0]?.season ?? 2;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-5 py-3">
        <Trophy className="h-5 w-5 text-amber-500" />
        <h1 className="font-bold">Pick'em producer</h1>
        <a href="/ballot" target="_blank" rel="noreferrer" className="ml-auto text-sm font-medium text-indigo-600 hover:underline">
          Open fan ballot ↗
        </a>
      </header>
      <div className="mx-auto grid max-w-6xl gap-5 p-5 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-1">
          <button onClick={() => setSelected('new')} className={`${btn} w-full justify-start bg-white ring-1 ring-slate-200 hover:bg-slate-50`}>
            <Plus className="h-4 w-4 text-indigo-600" /> New episode card
          </button>
          {state.episodes.map((e) => (
            <button key={e.id} onClick={() => setSelected(e.id)} className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${selected === e.id ? 'bg-white font-semibold shadow-sm ring-1 ring-slate-200' : 'hover:bg-white/60'}`}>
              <span className="flex-1">
                S{e.season} · Ep {e.number}
                <span className="block text-xs font-normal text-slate-500">{e.title || `${e.fights.length} fights`}</span>
              </span>
              {current === e.id && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">LIVE</span>}
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${e.status === 'final' ? 'bg-slate-200 text-slate-600' : e.status === 'open' ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'}`}>{e.status}</span>
            </button>
          ))}
        </aside>
        <main className="min-w-0 space-y-5">
          {selected === 'new' && (
            <EpisodeEditor
              key="new"
              initial={newDraft(nextSeason, nextNumber)}
              adminKey={key}
              onSaved={async (saved) => {
                await load();
                setSelected(saved.id);
              }}
            />
          )}
          {ep && (
            <>
              <LivePanel key={ep.id} ep={ep} live={current === ep.id} adminKey={key} onChange={load} />
              {ep.status !== 'final' && <EpisodeEditor key={`${ep.id}-${ep.updatedAt}`} initial={{ ...ep, lockLocal: toLocalInput(ep.lockAt) }} adminKey={key} onSaved={() => load()} />}
              <SplitsPanel key={ep.id} ep={ep} adminKey={key} />
              <ResultsPanel key={ep.id} ep={ep} adminKey={key} onScored={load} />
            </>
          )}
          {!selected && <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 ring-1 ring-slate-200">Pick an episode on the left, or start a new card.</p>}
        </main>
      </div>
    </div>
  );
}

function Card({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="font-bold">{title}</h2>
        <div className="ml-auto flex gap-2">{right}</div>
      </div>
      {children}
    </section>
  );
}

function LivePanel({ ep, live, adminKey, onChange }: { ep: Episode; live: boolean; adminKey: string; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const set = async (currentEpisodeId: string | null) => {
    setBusy(true);
    try {
      await api('admin/config', { method: 'PUT', adminKey, body: { currentEpisodeId } });
      onChange();
    } finally {
      setBusy(false);
    }
  };
  const lockPassed = Date.now() >= Date.parse(ep.lockAt);
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-2xl p-4 ring-1 ${live ? 'bg-emerald-50 ring-emerald-200' : 'bg-white ring-slate-200'}`}>
      <Radio className={`h-5 w-5 ${live ? 'text-emerald-600' : 'text-slate-400'}`} />
      <div className="flex-1 text-sm">
        <div className="font-semibold">
          {live ? 'This is the card fans see at /ballot.' : 'Not live.'} Status: {ep.status}.
        </div>
        <div className="text-slate-500">
          Picks lock {new Date(ep.lockAt).toLocaleString()} {lockPassed ? '(locked)' : ''}. {ep.status === 'draft' && 'Set status to Open and make it live to take picks.'}
        </div>
      </div>
      {live ? (
        <button disabled={busy} onClick={() => set(null)} className={`${btn} bg-white ring-1 ring-slate-300 hover:bg-slate-50`}>
          Take down
        </button>
      ) : (
        <button disabled={busy || ep.status === 'draft'} onClick={() => set(ep.id)} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-500`} title={ep.status === 'draft' ? 'Set status to Open first' : ''}>
          Make this the live ballot
        </button>
      )}
    </div>
  );
}

function EpisodeEditor({ initial, adminKey, onSaved }: { initial: Draft; adminKey: string; onSaved: (e: Episode) => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [paste, setPaste] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const setFight = (i: number, patch: (f: Fight) => Fight) => set({ fights: d.fights.map((f, j) => (j === i ? patch(f) : f)) });
  const arc = SEASON_ARC[d.number];

  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      const { lockLocal, ...rest } = d;
      const { episode } = await api<{ episode: Episode }>('admin/episode', { method: 'PUT', adminKey, body: { ...rest, lockAt: lockLocal ? new Date(lockLocal).toISOString() : '' } });
      setMsg('Saved.');
      onSaved(episode);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title={`Card · Season ${d.season} Episode ${d.number}`}
      right={
        <button disabled={busy} onClick={save} className={`${btn} bg-indigo-600 text-white hover:bg-indigo-500`}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save card
        </button>
      }
    >
      {msg && <p className={`mb-3 text-sm ${msg === 'Saved.' ? 'text-emerald-600' : 'text-rose-600'}`}>{msg}</p>}
      <div className="grid gap-3 sm:grid-cols-4">
        <div>
          <label className={label}>Season</label>
          <input type="number" min={1} className={input} value={d.season} onChange={(e) => set({ season: Number(e.target.value) || 1 })} />
        </div>
        <div>
          <label className={label}>Episode</label>
          <input
            type="number"
            min={1}
            max={17}
            className={input}
            value={d.number}
            onChange={(e) => {
              const number = Math.max(1, Number(e.target.value) || 1);
              set({ number, ...arcDefaults(number) });
            }}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Picks lock (your local time)</label>
          <input type="datetime-local" className={input} value={d.lockLocal} onChange={(e) => set({ lockLocal: e.target.value })} />
        </div>
        <div className="sm:col-span-3">
          <label className={label}>Title (optional)</label>
          <input className={input} value={d.title ?? ''} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Rivalry Week" />
        </div>
        <div>
          <label className={label}>Status</label>
          <select className={input} value={d.status} onChange={(e) => set({ status: e.target.value as Draft['status'] })}>
            <option value="draft">Draft (hidden)</option>
            <option value="open">Open for picks</option>
          </select>
        </div>
      </div>
      {arc && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <b>Ep {d.number}: {arc.layer}.</b> {arc.detail}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        {(['method', 'upset', 'prop'] as const).map((k) => (
          <label key={k} className="flex items-center gap-1.5">
            <input type="checkbox" checked={d.features[k]} onChange={(e) => set({ features: { ...d.features, [k]: e.target.checked } })} />
            {k === 'method' ? 'Method picks' : k === 'upset' ? 'Upset call' : 'Prop of the Week'}
          </label>
        ))}
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={d.winnerMultiplier === 2} onChange={(e) => set({ winnerMultiplier: e.target.checked ? 2 : 1 })} />
          Double winner points (finale)
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={d.upsetMultiplier === 2} onChange={(e) => set({ upsetMultiplier: e.target.checked ? 2 : 1 })} />
          Double upset bonus (rivalry week)
        </label>
      </div>

      <details className="mt-4 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
        <summary className="cursor-pointer text-sm font-semibold text-slate-700">Paste the card from Content Studio</summary>
        <textarea className={`${input} mt-2 h-24 font-mono text-xs`} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Bot A (3-1) vs Bot B (2-2) | stat: Bot B has never been knocked out'} />
        <button
          onClick={() => {
            const fights = parseCard(paste);
            if (fights.length) set({ fights });
          }}
          className={`${btn} mt-2 bg-white ring-1 ring-slate-300 hover:bg-slate-100`}
        >
          Fill fights from text
        </button>
      </details>

      <div className="mt-4 space-y-3">
        {d.fights.map((f, i) => (
          <div key={i} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="mb-2 flex items-center text-xs font-bold uppercase tracking-wide text-slate-500">
              Fight {i + 1}
              <button onClick={() => set({ fights: d.fights.filter((_, j) => j !== i) })} className="ml-auto rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Remove fight ${i + 1}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-[1fr_90px_1fr_90px]">
              <input className={`${input} border-red-300`} placeholder="Red corner bot" value={f.red.name} onChange={(e) => setFight(i, (x) => ({ ...x, red: { ...x.red, name: e.target.value } }))} />
              <input className={input} placeholder="Record" value={f.red.record ?? ''} onChange={(e) => setFight(i, (x) => ({ ...x, red: { ...x.red, record: e.target.value } }))} />
              <input className={`${input} border-blue-300`} placeholder="Blue corner bot" value={f.blue.name} onChange={(e) => setFight(i, (x) => ({ ...x, blue: { ...x.blue, name: e.target.value } }))} />
              <input className={input} placeholder="Record" value={f.blue.record ?? ''} onChange={(e) => setFight(i, (x) => ({ ...x, blue: { ...x.blue, record: e.target.value } }))} />
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_180px]">
              <input className={input} placeholder="The one stat that frames the argument" value={f.stat ?? ''} onChange={(e) => setFight(i, (x) => ({ ...x, stat: e.target.value }))} />
              <select className={input} value={f.underdog ?? ''} onChange={(e) => setFight(i, (x) => ({ ...x, underdog: (e.target.value || null) as Corner | null }))}>
                <option value="">No underdog</option>
                <option value="red">Underdog: red corner</option>
                <option value="blue">Underdog: blue corner</option>
              </select>
            </div>
          </div>
        ))}
        <button onClick={() => set({ fights: [...d.fights, blankFight(d.fights.length)] })} className={`${btn} bg-white ring-1 ring-slate-300 hover:bg-slate-50`}>
          <Plus className="h-4 w-4" /> Add fight
        </button>
      </div>
      {d.features.prop && (
        <div className="mt-4">
          <label className={label}>Prop of the Week (yes/no question)</label>
          <input className={input} value={d.prop ?? ''} onChange={(e) => set({ prop: e.target.value })} placeholder="A fight ends in under 60 seconds" />
        </div>
      )}
      {d.features.upset && !d.fights.some((f) => f.underdog) && <p className="mt-3 text-xs text-amber-700">The upset call is on, but no fight has an underdog set, so fans can't make one.</p>}
    </Card>
  );
}

async function download(path: string, adminKey: string, filename: string) {
  const res = await fetch(`/api/pickem/${path}`, { headers: { 'x-admin-key': adminKey } });
  if (!res.ok) return alert((await res.json().catch(() => ({}))).error ?? 'Download failed');
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

function SplitsPanel({ ep, adminKey }: { ep: Episode; adminKey: string }) {
  const [data, setData] = useState<{ splits: Splits; published: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const pct = (n: number) => (data?.splits.total ? `${Math.round((n / data.splits.total) * 100)}%` : '–');
  return (
    <Card
      title="Pick splits"
      right={
        <>
          <button onClick={() => download(`admin/export?episode=${ep.id}&kind=ballots`, adminKey, `${ep.id}-ballots.csv`)} className={`${btn} bg-white ring-1 ring-slate-300 hover:bg-slate-50`}>
            <Download className="h-4 w-4" /> Ballots CSV
          </button>
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                setData(await api(`admin/splits?episode=${ep.id}`, { adminKey }));
              } finally {
                setBusy(false);
              }
            }}
            className={`${btn} bg-slate-900 text-white hover:bg-slate-800`}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Count ballots
          </button>
        </>
      }
    >
      {!data ? (
        <p className="text-sm text-slate-500">Counts every ballot for the episode graphics. Fans only see splits after lock; counting after lock publishes them.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-600">
            <b>{data.splits.total.toLocaleString()}</b> ballots. {data.published ? 'Published to fans.' : 'Not shown to fans until lock.'}
          </p>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="py-1">Fight</th>
                <th>Red</th>
                <th>Blue</th>
                <th>Locks</th>
                <th>Upset calls</th>
              </tr>
            </thead>
            <tbody>
              {ep.fights.map((f) => {
                const s = data.splits.fights[f.id];
                return (
                  <tr key={f.id} className="border-t border-slate-100">
                    <td className="py-1.5">
                      {f.red.name} vs {f.blue.name}
                    </td>
                    <td>{pct(s.red)}</td>
                    <td>{pct(s.blue)}</td>
                    <td>{s.locks}</td>
                    <td>{s.upsets}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {ep.prop && (
            <p className="mt-2 text-sm text-slate-600">
              Prop: yes {pct(data.splits.prop.yes)}, no {pct(data.splits.prop.no)}
            </p>
          )}
        </>
      )}
    </Card>
  );
}

function ResultsPanel({ ep, adminKey, onScored }: { ep: Episode; adminKey: string; onScored: () => void }) {
  const [fights, setFights] = useState<Record<string, { winner?: Corner; method?: Method | null }>>(() => ep.results?.fights ?? {});
  const [voided, setVoided] = useState<string[]>(ep.results?.voided ?? []);
  const [prop, setProp] = useState<boolean | null>(ep.results?.prop ?? null);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ players: number; top: { rank: number; name: string; score: number }[] } | null>(null);
  const [msg, setMsg] = useState('');
  const locked = Date.now() >= Date.parse(ep.lockAt);

  const summary = () => {
    const lines = ep.fights.map((f, i) => {
      if (voided.includes(f.id)) return `${i + 1}. ${f.red.name} vs ${f.blue.name}: VOIDED`;
      const r = fights[f.id];
      const winner = r?.winner ? f[r.winner].name : '?';
      return `${i + 1}. ${f.red.name} vs ${f.blue.name}: ${winner} wins${r?.method ? ` by ${METHOD_LABEL[r.method].toLowerCase()}` : ''}`;
    });
    if (ep.prop) lines.push(`Prop (${ep.prop}): ${prop === null ? 'void' : prop ? 'yes' : 'no'}`);
    if (out) lines.push(`Players: ${out.players}`, 'Weekly top 10:', ...out.top.map((r) => `#${r.rank} ${r.name} ${r.score}`));
    return lines.join('\n');
  };

  return (
    <Card
      title={ep.status === 'final' ? 'Results (scored)' : 'Results'}
      right={
        ep.status === 'final' && (
          <>
            <button onClick={() => navigator.clipboard.writeText(summary())} className={`${btn} bg-white ring-1 ring-slate-300 hover:bg-slate-50`} title="Paste into the Pick'em kit's results field in Content Studio">
              <ClipboardCopy className="h-4 w-4" /> Copy for Content Studio
            </button>
            <button onClick={() => download(`admin/export?episode=${ep.id}&kind=scores`, adminKey, `${ep.id}-scores.csv`)} className={`${btn} bg-white ring-1 ring-slate-300 hover:bg-slate-50`}>
              <Download className="h-4 w-4" /> Scores CSV
            </button>
          </>
        )
      }
    >
      {!locked ? (
        <p className="text-sm text-slate-500">Results open once picks lock at {new Date(ep.lockAt).toLocaleString()}.</p>
      ) : (
        <div className="space-y-2">
          {ep.fights.map((f) => {
            const r = fights[f.id] ?? {};
            const isVoid = voided.includes(f.id);
            return (
              <div key={f.id} className={`flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2 text-sm ring-1 ring-slate-200 ${isVoid ? 'opacity-60' : ''}`}>
                <span className="w-full font-medium sm:w-56">
                  {f.red.name} vs {f.blue.name}
                </span>
                {(['red', 'blue'] as const).map((c) => (
                  <button key={c} disabled={isVoid} onClick={() => setFights((x) => ({ ...x, [f.id]: { ...x[f.id], winner: c } }))} className={`${btn} py-1 ${r.winner === c ? (c === 'red' ? 'bg-red-600 text-white' : 'bg-blue-600 text-white') : 'bg-white ring-1 ring-slate-300'}`}>
                    {f[c].name}
                  </button>
                ))}
                <select disabled={isVoid} className="rounded-lg border border-slate-300 px-2 py-1 text-sm" value={r.method ?? ''} onChange={(e) => setFights((x) => ({ ...x, [f.id]: { ...x[f.id], method: (e.target.value || null) as Method | null } }))}>
                  <option value="">Method…</option>
                  {(Object.keys(METHOD_LABEL) as Method[]).map((m) => (
                    <option key={m} value={m}>
                      {METHOD_LABEL[m]}
                    </option>
                  ))}
                </select>
                <label className="ml-auto flex items-center gap-1 text-xs text-slate-600" title="Void a fight whose result leaked before lock: it counts for nobody">
                  <input type="checkbox" checked={isVoid} onChange={(e) => setVoided((v) => (e.target.checked ? [...v, f.id] : v.filter((x) => x !== f.id)))} /> Void
                </label>
              </div>
            );
          })}
          {ep.features.prop && ep.prop && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">Prop: {ep.prop}</span>
              {([true, false, null] as const).map((v) => (
                <button key={String(v)} onClick={() => setProp(v)} className={`${btn} py-1 ${prop === v ? 'bg-slate-900 text-white' : 'bg-white ring-1 ring-slate-300'}`}>
                  {v === null ? 'Void' : v ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
          )}
          {msg && <p className="text-sm text-rose-600">{msg}</p>}
          <div className="flex items-center gap-3 pt-2">
            <button
              disabled={busy}
              onClick={async () => {
                if (!confirm(ep.status === 'final' ? 'Re-score this episode and rebuild every leaderboard?' : 'Score this episode and publish results and leaderboards to fans?')) return;
                setBusy(true);
                setMsg('');
                try {
                  const r = await api<{ players: number; top: { rank: number; name: string; score: number }[] }>('admin/score', { method: 'POST', adminKey, body: { episodeId: ep.id, results: { fights, voided, prop } } });
                  setOut(r);
                  onScored();
                } catch (e) {
                  setMsg((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
              className={`${btn} bg-emerald-600 text-white hover:bg-emerald-500`}
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} {ep.status === 'final' ? 'Re-score' : 'Score & publish results'}
            </button>
            {out && (
              <span className="text-sm text-slate-600">
                Scored {out.players} ballots. Top: {out.top.slice(0, 3).map((r) => `${r.name} (${r.score})`).join(', ') || 'none'}
              </span>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
