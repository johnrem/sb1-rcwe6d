import type { FormatPreset } from './formats';
import type { Piece, SourceRef } from './types';

/**
 * Pro League Pick'em: the formats, standing rules and weekly kits from the
 * Season 2 format playbook. Every week runs the same loop:
 * Mon card · Tue picks show · Wed argument clips · Thu lock + episode · Thu night results.
 */

export const PICKEM_GROUP = "Pro League Pick'em";

export const PICKEM_FORMATS: FormatPreset[] = [
  {
    id: 'pickem-card',
    group: PICKEM_GROUP,
    label: "Pick'em: Monday card drop",
    guidance:
      'The Monday card drop, in four parts. (1) Card graphic copy: one block per fight with both bots, records and streaks, and the ONE stat that frames the argument. (2) A Community post that publishes the card, names the lock time and links the ballot. (3) One Community poll per fight: the question and the two options (bot names only), closing at the same lock time as the ballot. (4) A 20–40 second vertical card-reveal Short script with a hook in the first 2 seconds and an end card with lock time and ballot. Records, streaks and stats only from the facts; [PLACEHOLDER] where missing.',
  },
  {
    id: 'pickem-picks-show',
    group: PICKEM_GROUP,
    label: "Pick'em: picks show rundown (22 min)",
    guidance:
      'A producer-ready rundown for the 22-minute Tuesday picks show, as a table per segment with time code, who speaks, what is said (host lines written out), and graphics/lower thirds. Segments and times: Last Week\'s Receipts 0:00–3:00 (leaderboard movers, the desk\'s own records, worst beat, perfect-card fan; the desk shows its losses first); The Board 3:00–6:00 (card, records, streaks, early Community poll split, one stat per fight); Fight by Fight Picks 6:00–16:00 (about 2 minutes per fight: the data panelist\'s case, the driver-led panelist\'s case, a devil\'s-advocate prompt for the host if the desk agrees, then each panelist locks winner and method on camera, written as [PICK: name]); Driver\'s Seat 16:00–19:00 (5–6 interview questions for the guest on one matchup: geometry, weapon matchup, driving style; analysis only, no pick); Locks and Upsets 19:00–21:00 (each panelist names a Lock and an upset call, written as [LOCK: name] and [UPSET: name]); Prop and Close 21:00–22:00 (the Prop of the Week, the lock time said plainly, the ballot link; end on the argument, not a recap). After the rundown: the graphics list, YouTube title options (under 70 characters), a description with the ballot link in the first line, and a pinned comment.',
  },
  {
    id: 'pickem-clips',
    group: PICKEM_GROUP,
    label: "Pick'em: Wednesday argument clips (one per fight)",
    guidance:
      'One vertical Short per fight, cut from the picks show. For each: the fight, in/out timestamps from the attached picks show transcript ([mm:ss] only where it appears in the sources; otherwise describe the moment), the hook in the first 2 seconds (the sharpest line of the disagreement), on-screen caption text, and an end card that states the lock time and the ballot. Then a post caption for YouTube Shorts and one for Instagram/TikTok. Each clip must stand alone, sell the argument and never imply who wins.',
  },
  {
    id: 'pickem-episode-graphics',
    group: PICKEM_GROUP,
    label: "Pick'em: episode graphics sheet",
    guidance:
      'The graphics sheet the editor drops into the episode, one block per fight in running order: the intro lower third (bots, records), the desk picks bar (each panelist\'s pick as [PICK: name] unless the facts give it), each panelist\'s season record, the fan pick split ([PLACEHOLDER: from ballot at lock] unless the facts give it), and whether the fight is anyone\'s Lock of the Week or upset call. Then the Prop of the Week graphic and the end-of-episode ballot/results card. Keep every line short enough for a lower third.',
  },
  {
    id: 'pickem-lock-reminder',
    group: PICKEM_GROUP,
    label: "Pick'em: Thursday lock reminder",
    guidance:
      'Thursday-morning lock reminders: a Community post, a 10–15 second vertical Short or Story script, and posts for X, Instagram and Facebook. Each states the exact lock time, recaps the desk\'s Locks of the Week (as [LOCK: name] unless given) and the Prop, and has the ballot link. Urgent and simple; late picks do not count. After lock, nothing else is posted except the episode.',
  },
  {
    id: 'pickem-results',
    group: PICKEM_GROUP,
    label: "Pick'em: results post & graphics",
    guidance:
      'Everything that posts within 3 hours of the episode ending. (1) Results graphic copy per fight: winner, method, fan pick split, which desk members got it. (2) Weekly board (top 10 named), season board movers, streaks board and Iron Fan count. (3) Perfect-card shout-outs by name, the worst beat of the week and the desk\'s records for the week. (4) A Community post and social posts with the results and the next card tease. (5) A 60–90 second script for next Tuesday\'s "Last Week\'s Receipts" segment. Use only the results and scores in the facts; write [PLACEHOLDER] for any number not given.',
  },
  {
    id: 'pickem-catch-up',
    group: PICKEM_GROUP,
    label: "Pick'em: 3-minute catch-up video",
    guidance:
      'A 3-minute catch-up video for fans joining mid-season: the game in 60 seconds (ballot, scoring, Lock, upset call, prop), the three boards and why a newcomer can still win the weekly board, the season\'s storylines so far and the desk\'s records, how driver camps work, and a closing call to join this week\'s ballot before lock. Script with visuals per beat and on-screen text.',
  },
  {
    id: 'pickem-explainer',
    group: PICKEM_GROUP,
    label: "Pick'em: 60-second format explainer",
    guidance:
      'A 60-second announcement video for the pre-season: hook, the game in three beats (pick before the episode, watch with a ballot, come back for the leaderboard), the weekly schedule, what fans win (from the facts; [PLACEHOLDER] for prizes not given), the Founding Fan badge for Episode 1 entrants, and the ballot CTA. Script with visuals and on-screen text, plus a version cut to 30 seconds.',
  },
  {
    id: 'pickem-rules',
    group: PICKEM_GROUP,
    label: "Pick'em: rules page & FAQ",
    guidance:
      'The public rules page: how to play, the weekly schedule and lock rule, the ballot items, the full scoring table, the three leaderboards, prizes and the tie-break rule (earliest lock wins a tie), the spoiler/void rule (a widely leaked fight is voided for all players and announced the same night), eligibility and the free-to-play statement. Then an FAQ of 8–10 questions. Prizes and legal eligibility lines are [PLACEHOLDER] unless given; mark the page for legal review.',
  },
  {
    id: 'pickem-pilot',
    group: PICKEM_GROUP,
    label: "Pick'em: internal pilot shoot plan",
    guidance:
      'An internal plan for filming a pilot picks show on a past card. (1) What the pilot tests: desk chemistry and disagreement, the 22-minute rundown timing, Wednesday clip turnaround, and the results template inside 3 hours. (2) Call sheet: roles, set, cameras and props ([PLACEHOLDER] where unknown). (3) Recording run of show for the six segments with target times. (4) Question bank: three argument prompts per fight, split between the data panelist and the driver-led panelist, plus Driver\'s Seat questions. (5) Graphics needed. (6) A pilot scorecard to fill in afterwards: time per segment, where disagreement was real or forced, clips cut and how long it took, results template time, what to change. Mark it INTERNAL, NOT FOR PUBLICATION.',
  },
];

export const PICKEM_GUIDELINES_HEADING = "## Pro League Pick'em rules";

export const PICKEM_GUIDELINES = `${PICKEM_GUIDELINES_HEADING}
Source: Season 2 format playbook. Talk to fans as players, not viewers. Confident, competitive, fan-first.

The weekly loop, same days and times all season: Monday the card drops. Tuesday the 22-minute picks show; the ballot opens at the end of it. Thursday picks lock 1 hour before the episode, then the episode. Thursday night results and leaderboards within 3 hours.

Ballot: one winner pick per fight (typically 5 fights); an optional method pick per fight (knockout, judges' decision, or the fight ends early by damage); one Lock of the Week; one upset call; one yes/no Prop of the Week.
Scoring: correct winner 10. Correct method +5. Lock of the Week doubles that fight's winner points. Upset call lands +10. Prop correct +5. Perfect card (all winners) +15. +2 for each correct pick in a run of 3 or more in a row within an episode. Iron Fan (entered every week) is status only.
Leaderboards: Weekly (resets every episode), Season (cumulative), Streaks. The top 100 are named; everyone else sees their own rank and the score directly above them. Tie-break: earliest lock wins.
Free to play: no entry fee, no cash, no odds. Never use betting language (bet, odds, wager, parlay, spread, payout). Say picks, ballot, pick split.
One official ballot link everywhere. YouTube Community polls are the lighter, unscored version.

Results integrity (never break these):
- Never state, hint at or imply the outcome of a fight that has not aired: not in copy, titles, thumbnails, graphics notes or captions.
- The desk picks blind, on camera. In scripts, write each desk pick as [PICK: name], each lock as [LOCK: name] and each upset call as [UPSET: name]. Never decide a desk member's pick for them.
- Driver's Seat is matchup analysis only. The driver makes no pick.
- Records, streaks, standings, pick splits, scores and prizes come only from the facts given. Anything missing is [PLACEHOLDER].

The desk: the host is referee and scorekeeper. A data-led panelist and a driver-led panelist with opposing instincts. One rotating Driver's Seat guest. If the desk agrees on a fight, the host argues the data case for the other side. No hedging after lock. Panelist season records are shown every week.`;

/** What each episode adds on top of the loop (playbook season arc, 17 episodes). */
export const SEASON_ARC: Record<number, { layer: string; detail: string }> = {
  1: { layer: 'Launch: winners only', detail: 'Ballot is winner picks plus the Lock only. The picks show spends its first segment teaching the game in 90 seconds. Founding Fan badge for Episode 1 entrants, never offered again.' },
  2: { layer: 'Method picks open', detail: 'Add method bonuses. The desk shows how to pick a method from weapon type and driving style.' },
  3: { layer: 'First receipts show', detail: 'The leaderboard is named on air. The first perfect-card fan is featured. The game becomes real because people are visible in it.' },
  4: { layer: 'Upset call opens', detail: 'Bonus hunting starts. The picks show adds a weekly underdog case, argued by the data panelist.' },
  5: { layer: 'Prop of the Week opens', detail: 'The full ballot is now live and does not change again until the playoffs. Stability is the product.' },
  6: { layer: 'Rivalry Week 1', detail: "Head-to-head fan leagues open: fans join a driver's camp and camp scores aggregate. Late joiners get the 3-minute catch-up video." },
  7: { layer: 'Camp standings run', detail: 'Driver camps publish standings in the picks show. Camp captains (the drivers) record 30-second callouts.' },
  8: { layer: 'Camp standings run', detail: 'Driver camps publish standings in the picks show. Camp captains (the drivers) record 30-second callouts.' },
  9: { layer: 'Mid-season reset moment', detail: 'The halfway board is published in full. A separate Second Half board opens, so a fan buried on the season board gets a fresh race.' },
  10: { layer: 'Rivalry Week 2', detail: 'Grudge-match episode: upset bonuses are doubled. The picks show leans into driver history and prior meetings.' },
  11: { layer: 'Rivalry Week 3', detail: 'Grudge-match episode: upset bonuses are doubled. The picks show leans into driver history and prior meetings.' },
  12: { layer: 'Desk vs Fans', detail: "The desk's combined record is published against the fan median. Beating the desk is a named weekly badge." },
  13: { layer: 'Desk vs Fans', detail: "The desk's combined record is published against the fan median. Beating the desk is a named weekly badge." },
  14: { layer: 'Playoff picture', detail: 'The ballot adds one playoff scenario question (who takes the last playoff spot).' },
  15: { layer: 'Playoff picture', detail: 'The ballot adds one playoff scenario question (who takes the last playoff spot).' },
  16: { layer: 'Playoff bracket lock', detail: 'A separate bracket ballot opens: pick the full playoff run before it starts. Scored apart from the weekly game.' },
  17: { layer: 'Finale: Championship board', detail: 'Finale picks carry double winner points. Season champion, weekly champion, best camp and Iron Fan streaks are crowned in the results show and in the finale episode.' },
};

export type PickemKit = 'week' | 'pilot' | 'launch';

export interface PickemInput {
  kit: PickemKit;
  season: string;
  episode: number;
  fights: string;
  lockTime: string;
  ballotUrl: string;
  host: string;
  dataPanelist: string;
  driverPanelist: string;
  driverSeat: string;
  prop: string;
  partner: string;
  prizes: string;
  /** Last week's results, records and leaderboard movers: for the picks show's Receipts segment. */
  receipts: string;
  /** This episode's results and scores. Only ever added to the results post. */
  results: string;
  sources: SourceRef[];
}

const fightLines = (raw: string) =>
  raw
    .split('\n')
    .map((l) => l.trim().replace(/^\d+[.)]\s*/, ''))
    .filter(Boolean)
    .map((l, i) => `${i + 1}. ${l}`)
    .join('\n');

/** The ballot opens one layer at a time: Ep 1 winners + Lock, Ep 2 methods, Ep 4 upset call, Ep 5 prop. */
export function liveBallot(episode: number) {
  return [
    'winner picks',
    'Lock of the Week',
    episode >= 2 && 'method picks',
    episode >= 4 && 'upset call',
    episode >= 5 && 'Prop of the Week',
    episode >= 14 && episode <= 15 && 'one playoff scenario question',
  ]
    .filter(Boolean)
    .join(', ');
}

const line = (label: string, value: string) => (value.trim() ? `${label}: ${value.trim()}` : '');

function sharedFacts(input: PickemInput) {
  const arc = SEASON_ARC[input.episode];
  const fights = fightLines(input.fights);
  return [
    input.kit === 'pilot'
      ? `INTERNAL PILOT, NOT FOR PUBLICATION. Card taken from ${input.season} Episode ${input.episode}. Script it exactly as if the results were unknown.`
      : `${input.season}, Episode ${input.episode} of 17.`,
    input.kit === 'week' && arc && `This week's pick'em layer: ${arc.layer}. ${arc.detail}`,
    input.kit === 'week' && `Ballot items live this week: ${liveBallot(input.episode)}. Do not mention ballot items that are not live yet.`,
    fights ? `Fight card (running order):\n${fights}` : 'Fight card: [PLACEHOLDER: card not entered yet]',
    line('Picks lock', input.lockTime),
    line('Ballot link', input.ballotUrl),
    line('Host', input.host),
    line('Data panelist', input.dataPanelist),
    line('Driver-led panelist', input.driverPanelist),
    line("Driver's Seat guest", input.driverSeat),
    line('Prop of the Week', input.prop),
    line('Presenting partner', input.partner),
  ]
    .filter(Boolean)
    .join('\n');
}

const tag = (input: PickemInput) => (input.kit === 'pilot' ? `Pilot (S1 Ep ${input.episode})` : `Ep ${input.episode}`);

/** The pieces for one kit, in the order they're made. */
export function buildPickemPieces(input: PickemInput): Partial<Piece>[] {
  const facts = sharedFacts(input);
  const withReceipts = [facts, line("Last week's receipts (results, desk records, leaderboard movers)", input.receipts)].filter(Boolean).join('\n');
  const withResults = [facts, line("This episode's results and scoring data", input.results)].filter(Boolean).join('\n');
  const audience = 'BattleBots fans playing Pro League Pick\'em, from first-timers to season-long players';
  const t = tag(input);
  const piece = (p: Partial<Piece>): Partial<Piece> => ({ audience, sources: input.sources, ...p });

  if (input.kit === 'launch') {
    const launchFacts = [line('Season', input.season), line('Ballot link', input.ballotUrl), line('Prizes', input.prizes), line('Presenting partner', input.partner), line('Episode 1 lock', input.lockTime)]
      .filter(Boolean)
      .join('\n');
    return [
      piece({ title: 'Launch · 60s explainer', format: 'pickem-explainer', brief: "Announce Pro League Pick'em two weeks before Episode 1 and get fans to sign up for the ballot.", facts: launchFacts, tone: 'Hype, clear, inviting', length: '60 seconds, plus a 30-second cut' }),
      piece({ title: 'Launch · Rules page & FAQ', format: 'pickem-rules', brief: 'The public rules page, published with the prize list before Episode 1. Nothing about prizes or scoring changes mid-season.', facts: launchFacts, tone: 'Plain and exact', length: 'One page plus FAQ' }),
    ];
  }

  const pieces: Partial<Piece>[] = [];
  if (input.kit === 'pilot') {
    pieces.push(
      piece({
        title: `${t} · Shoot plan`,
        format: 'pickem-pilot',
        brief: 'Plan the internal pilot: prove desk chemistry, the 22-minute rundown and the weekly turnaround before anything is public.',
        facts,
        tone: 'Practical production document',
        length: 'As long as needed',
      }),
    );
  } else {
    pieces.push(
      piece({ title: `${t} · Mon card drop`, format: 'pickem-card', brief: 'Publish the card and open the Community polls. Give fans one stat per fight to start arguing.', facts: withReceipts, tone: 'Big-fight energy', length: 'Card copy, one post, one poll per fight, 20–40s Short' }),
    );
  }
  pieces.push(
    piece({
      title: `${t} · Tue picks show`,
      format: 'pickem-picks-show',
      brief: "Give every fan a take worth stealing or a take worth fighting, then open the ballot. Sell the argument, not the episode.",
      facts: withReceipts,
      tone: 'Sports-desk argument: sharp, funny, accountable',
      length: '22 minutes',
    }),
    piece({
      title: `${t} · Wed argument clips`,
      format: 'pickem-clips',
      brief: 'Cut one argument per fight into a Short that ends on the lock time and the ballot. Attach the picks show transcript as a source before generating.',
      facts,
      tone: 'Punchy, argumentative',
      length: '20–45 seconds each',
    }),
  );
  if (input.kit === 'week') {
    pieces.push(
      piece({ title: `${t} · Episode graphics`, format: 'pickem-episode-graphics', brief: 'The pick-split and desk-record graphics that ride along with every fight in the episode.', facts, tone: 'Lower-third short', length: 'One block per fight' }),
      piece({ title: `${t} · Thu lock reminder`, format: 'pickem-lock-reminder', brief: 'Last call before lock. Get every fan who has not picked yet onto the ballot.', facts, tone: 'Urgent, simple', length: 'Short posts and a 10–15s vertical' }),
    );
  }
  pieces.push(
    piece({
      title: `${t} · Thu results`,
      format: 'pickem-results',
      brief: 'Results, three leaderboards and the next card tease, posted within 3 hours of the episode ending. Losing fans get a reason to re-enter; winners get status to defend.',
      facts: withResults,
      tone: 'Scoreboard energy: celebrate winners, roast the worst beat (kindly)',
      length: 'Graphics copy, posts, and a 60–90s Receipts script',
    }),
  );
  if (input.kit === 'week' && input.episode === 6) {
    pieces.push(
      piece({ title: `${t} · Catch-up video`, format: 'pickem-catch-up', brief: 'Bring in fans joining mid-season: they get the same ballot as everyone and a winnable weekly board.', facts: withReceipts, tone: 'Welcoming, fast', length: '3 minutes' }),
    );
  }
  return pieces;
}
