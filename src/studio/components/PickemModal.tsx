import { useMemo, useState } from 'react';
import { Lock, Trophy } from 'lucide-react';
import type { Studio } from '../useStudio';
import { buildPickemPieces, PICKEM_GUIDELINES, PICKEM_GUIDELINES_HEADING, SEASON_ARC, type PickemInput, type PickemKit } from '../pickem';
import { Btn, Modal, inputCls, labelCls } from './ui';

const STORE_KEY = (projectId: string) => `content-studio:pickem:${projectId}`;

// Desk, link and lock details carry over week to week; the card and results never do.
type Saved = Pick<PickemInput, 'season' | 'episode' | 'lockTime' | 'ballotUrl' | 'host' | 'dataPanelist' | 'driverPanelist' | 'partner' | 'prizes'>;

function load(projectId: string): Saved {
  const fallback: Saved = { season: 'Season 2', episode: 1, lockTime: 'Thursday, 1 hour before the episode', ballotUrl: '', host: '', dataPanelist: '', driverPanelist: '', partner: '', prizes: '' };
  try {
    const raw = localStorage.getItem(STORE_KEY(projectId));
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function save(projectId: string, value: Saved) {
  try {
    localStorage.setItem(STORE_KEY(projectId), JSON.stringify(value));
  } catch {
    // Storage unavailable; the form just won't remember.
  }
}

const KITS: { id: PickemKit; label: string; makes: string }[] = [
  { id: 'week', label: 'Weekly episode kit', makes: 'Card drop, picks show, argument clips, episode graphics, lock reminder, results (plus the catch-up video in Ep 6)' },
  { id: 'pilot', label: 'Pilot on a Season 1 card', makes: 'Internal shoot plan, picks show, argument clips, results' },
  { id: 'launch', label: 'Pre-season launch kit', makes: '60-second explainer, rules page & FAQ' },
];

export function PickemModal({ studio, onClose }: { studio: Studio; onClose: () => void }) {
  const project = studio.project!;
  const saved = useMemo(() => load(project.id), [project.id]);
  const [kit, setKit] = useState<PickemKit>('week');
  const [f, setF] = useState<PickemInput>({ ...saved, kit: 'week', fights: '', driverSeat: '', prop: '', receipts: '', results: '', sources: [] });
  const [filter, setFilter] = useState('');
  const hasRules = project.guidelines.includes(PICKEM_GUIDELINES_HEADING);
  const [addRules, setAddRules] = useState(!hasRules);
  const [busy, setBusy] = useState(false);

  const set = (patch: Partial<PickemInput>) => setF((x) => ({ ...x, ...patch }));
  const input: PickemInput = { ...f, kit, season: kit === 'pilot' ? 'Season 1' : f.season, ballotUrl: f.ballotUrl.trim() || `${window.location.origin}/ballot` };
  const preview = buildPickemPieces(input);
  const arc = SEASON_ARC[f.episode];

  const sources = studio.sources
    .filter((s) => !s.missing && s.kind !== 'unsupported' && s.title.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => Number(!!b.youtube) - Number(!!a.youtube) || b.updatedAt - a.updatedAt)
    .slice(0, 60);
  const picked = new Set(f.sources.map((r) => r.sourceId));
  const toggleSource = (id: string) => set({ sources: picked.has(id) ? f.sources.filter((r) => r.sourceId !== id) : [...f.sources, { sourceId: id }] });

  const create = async () => {
    setBusy(true);
    if (addRules && !hasRules) {
      await studio.updateProject({ guidelines: [project.guidelines.trim(), PICKEM_GUIDELINES].filter(Boolean).join('\n\n') });
    }
    await studio.addPieces(preview);
    const { season, episode, lockTime, ballotUrl, host, dataPanelist, driverPanelist, partner, prizes } = f;
    save(project.id, { season, episode: kit === 'week' ? Math.min(17, episode + 1) : episode, lockTime, ballotUrl, host, dataPanelist, driverPanelist, partner, prizes });
    onClose();
  };

  const field = (label: string, key: keyof PickemInput, placeholder = '') => (
    <div>
      <label className={labelCls}>{label}</label>
      <input className={inputCls} value={String(f[key] ?? '')} placeholder={placeholder} onChange={(e) => set({ [key]: e.target.value } as Partial<PickemInput>)} />
    </div>
  );

  return (
    <Modal title="Pro League Pick'em kit" onClose={onClose} wide>
      <div className="space-y-5">
        <div className="grid gap-2 sm:grid-cols-3">
          {KITS.map((k) => (
            <button
              key={k.id}
              onClick={() => setKit(k.id)}
              className={`rounded-xl p-3 text-left ring-1 transition ${kit === k.id ? 'bg-indigo-50 ring-indigo-400' : 'bg-white ring-slate-200 hover:bg-slate-50'}`}
            >
              <div className="text-sm font-semibold text-slate-900">{k.label}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-slate-500">{k.makes}</div>
            </button>
          ))}
        </div>

        {kit !== 'launch' && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {kit === 'week' ? field('Season', 'season') : <div className="hidden sm:block" />}
              <div>
                <label className={labelCls}>{kit === 'pilot' ? 'Season 1 episode the card is from' : 'Episode (1–17)'}</label>
                <input type="number" min={1} max={17} className={inputCls} value={f.episode} onChange={(e) => set({ episode: Math.max(1, Math.min(17, Number(e.target.value) || 1)) })} />
              </div>
              {field('Picks lock', 'lockTime')}
            </div>
            {kit === 'week' && arc && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                <span className="font-semibold">Ep {f.episode} layer: {arc.layer}.</span> {arc.detail}
              </p>
            )}
            <div>
              <label className={labelCls}>Fight card, one fight per line</label>
              <textarea
                className={`${inputCls} h-28 font-mono text-xs`}
                value={f.fights}
                onChange={(e) => set({ fights: e.target.value })}
                placeholder={'Bot A (3-1, won 2 straight) vs Bot B (2-2) | stat: Bot B has never been knocked out\nBot C (4-0) vs Bot D (1-3) | stat: …'}
              />
              <p className="mt-1 text-[11px] text-slate-500">Records, streaks and the one stat per fight. Anything you leave out comes back as [PLACEHOLDER]; nothing is invented.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {field('Host', 'host')}
              {field('Data panelist', 'dataPanelist')}
              {field('Driver-led panelist', 'driverPanelist')}
              {field("Driver's Seat guest", 'driverSeat', 'Analysis only, no pick')}
              {field('Prop of the Week', 'prop', 'e.g. A fight ends in under 60 seconds')}
              {field('Presenting partner', 'partner')}
            </div>
            <div>
              <label className={labelCls}>Ballot link</label>
              <div className="flex gap-2">
                <input className={inputCls} value={f.ballotUrl} placeholder={`${window.location.origin}/ballot`} onChange={(e) => set({ ballotUrl: e.target.value })} />
                <a href="/ballot#admin" target="_blank" rel="noreferrer" className="flex-none self-center whitespace-nowrap text-xs font-medium text-indigo-600 hover:underline">
                  Ballot producer ↗
                </a>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Last week's receipts</label>
                <textarea className={`${inputCls} h-24 text-xs`} value={f.receipts} onChange={(e) => set({ receipts: e.target.value })} placeholder="Desk records, leaderboard movers, worst beat, perfect cards" />
              </div>
              <div>
                <label className={`${labelCls} flex items-center gap-1`}>
                  <Lock className="h-3 w-3" /> This episode's results
                </label>
                <textarea className={`${inputCls} h-24 text-xs`} value={f.results} onChange={(e) => set({ results: e.target.value })} placeholder="Winners, methods, pick splits, scores, boards. Fill in after lock." />
                <p className="mt-1 text-[11px] text-slate-500">Goes only into the results piece. Paste it from “Copy for Content Studio” on the ballot producer page.</p>
              </div>
            </div>
          </>
        )}

        {kit === 'launch' && (
          <div className="grid gap-3 sm:grid-cols-2">
            {field('Season', 'season')}
            {field('Ballot link', 'ballotUrl', 'https://…')}
            {field('Episode 1 lock', 'lockTime')}
            {field('Presenting partner', 'partner')}
            <div className="sm:col-span-2">
              <label className={labelCls}>Prizes and tie-break</label>
              <textarea className={`${inputCls} h-20 text-xs`} value={f.prizes} onChange={(e) => set({ prizes: e.target.value })} placeholder="Season champion: … Weekly winner: … Camp champions: … Tie-break: earliest lock wins." />
            </div>
          </div>
        )}

        <div>
          <label className={labelCls}>Attach sources to every piece</label>
          <input className={`${inputCls} mb-2`} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter: episode videos, last week's picks show transcript, the playbook…" />
          <div className="max-h-40 overflow-y-auto rounded-lg ring-1 ring-slate-200">
            {sources.length === 0 && <p className="px-3 py-2 text-xs text-slate-400">No sources yet. Add episode videos or transcripts in the Sources panel.</p>}
            {sources.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-2 border-b border-slate-100 px-3 py-1.5 text-xs last:border-0 hover:bg-slate-50">
                <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggleSource(s.id)} />
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-500">{s.kind}</span>
                <span className="truncate text-slate-700">{s.title}</span>
              </label>
            ))}
          </div>
        </div>

        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-1" checked={hasRules || addRules} disabled={hasRules} onChange={(e) => setAddRules(e.target.checked)} />
          <span>
            {hasRules ? "This project's guidelines already have the Pick'em rules." : "Add the Pick'em rules to this project's guidelines"}
            <span className="block text-[11px] text-slate-500">The loop, ballot, scoring, free-to-play language and the results-integrity rules (no spoilers, desk picks left as [PICK: name]).</span>
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="text-xs text-slate-500">
            Creates {preview.length} pieces in “{project.name}”: {preview.map((p) => p.title).join(', ')}
          </div>
          <div className="flex gap-2">
            <Btn onClick={onClose}>Cancel</Btn>
            <Btn variant="primary" disabled={busy} onClick={create}>
              <Trophy className="h-4 w-4" /> Create kit
            </Btn>
          </div>
        </div>
      </div>
    </Modal>
  );
}
