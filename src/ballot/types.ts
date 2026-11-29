export type Corner = 'red' | 'blue';
export type Method = 'ko' | 'decision' | 'damage';

export const METHOD_LABEL: Record<Method, string> = { ko: 'Knockout', decision: "Judges' decision", damage: 'Ends early by damage' };

export interface Fight {
  id: string;
  red: { name: string; record?: string };
  blue: { name: string; record?: string };
  stat?: string;
  underdog?: Corner | null;
}

export interface Splits {
  total: number;
  fights: Record<string, { red: number; blue: number; methods: Record<Method, number>; locks: number; upsets: number }>;
  prop: { yes: number; no: number };
  computedAt: string;
}

export interface Episode {
  id: string;
  season: number;
  number: number;
  title?: string;
  lockAt: string;
  status: 'draft' | 'open' | 'final';
  fights: Fight[];
  prop: string | null;
  features: { lock: boolean; method: boolean; upset: boolean; prop: boolean };
  winnerMultiplier?: number;
  upsetMultiplier?: number;
  results?: { fights: Record<string, { winner: Corner; method: Method | null }>; voided: string[]; prop: boolean | null };
  updatedAt?: string;
  /** Public view only. */
  locked?: boolean;
  splits?: Splits;
}

export interface BallotPicks {
  picks: Record<string, { winner?: Corner; method?: Method }>;
  lock: string | null;
  upset: string | null;
  prop: boolean | null;
}

export interface Ballot extends BallotPicks {
  episodeId: string;
  name: string;
  submittedAt: string;
}

export interface Breakdown {
  winners: number;
  lock: number;
  methods: number;
  upset: number;
  prop: number;
  perfect: number;
  streak: number;
}

export interface BoardRow {
  rank: number;
  name: string;
  score: number;
  perfect?: boolean | number;
  foundingFan?: boolean;
  ironFan?: number;
  current?: number;
  correct?: number;
  scored?: number;
  breakdown?: Breakdown;
  above?: { name: string; score: number; rank: number } | null;
}

export interface BoardView {
  rows: BoardRow[];
  total: number;
  mine: BoardRow | null;
}

export interface Boards {
  season: number | null;
  updatedAt?: string;
  ironFans?: number;
  boards: { weekly: (BoardView & { episodeId: string; number: number }) | null; season: BoardView; secondHalf: BoardView | null; streaks: BoardView } | null;
}
