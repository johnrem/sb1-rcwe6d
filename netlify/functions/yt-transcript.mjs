// Fetches a YouTube video's captions (uploaded or auto-generated) as a timestamped transcript.
// Runs server-side on Netlify because browsers can't call YouTube's caption endpoints directly (CORS).
// GET /api/yt-transcript?v=<video ID>&lang=<optional language code, default en>
// Uses the same player API as YouTube's Android app; the web client's caption URLs need a token we can't mint.

const CLIENT = { clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 34, hl: 'en' };
const HEADERS = {
  'content-type': 'application/json',
  'user-agent': `com.google.android.youtube/${CLIENT.clientVersion} (Linux; U; Android 14) gzip`,
  'accept-language': 'en-US,en;q=0.9',
};
/** Merge caption cues into lines of about this many seconds, so long videos stay compact. */
const LINE_SECONDS = 10;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': status === 200 ? 'public, max-age=86400' : 'no-store' },
  });

const decode = (s = '') =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&');

const stamp = (sec) => {
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};

/** Manual captions beat auto-generated ones; the requested language beats others. */
function pickTrack(tracks, lang) {
  const base = (t) => t.languageCode.split('-')[0].toLowerCase();
  const manual = tracks.filter((t) => t.kind !== 'asr');
  const auto = tracks.filter((t) => t.kind === 'asr');
  return (
    manual.find((t) => base(t) === lang) ||
    auto.find((t) => base(t) === lang) ||
    manual[0] ||
    auto[0]
  );
}

/** Parses YouTube's srv3 caption XML (<p t="ms" d="ms">…</p>) into cues. */
function parseCues(xml) {
  const cues = [];
  for (const m of xml.matchAll(/<p\b[^>]*\bt="(\d+)"[^>]*>([\s\S]*?)<\/p>/g)) {
    const text = decode(m[2]).replace(/\s+/g, ' ').trim();
    if (text) cues.push({ start: Number(m[1]) / 1000, text });
  }
  return cues;
}

function toTranscript(cues) {
  const lines = [];
  let cur = null;
  for (const c of cues) {
    if (!cur || c.start - cur.start >= LINE_SECONDS) {
      cur = { start: c.start, parts: [] };
      lines.push(cur);
    }
    cur.parts.push(c.text);
  }
  return lines.map((l) => `[${stamp(l.start)}] ${l.parts.join(' ')}`).join('\n');
}

export default async (req) => {
  const params = new URL(req.url).searchParams;
  const videoId = params.get('v') ?? '';
  const lang = (params.get('lang') || 'en').toLowerCase().slice(0, 10);
  if (!/^[\w-]{11}$/.test(videoId)) return json({ error: 'Pass ?v= with an 11-character YouTube video ID.' }, 400);
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({ context: { client: CLIENT }, videoId }),
    });
    if (!res.ok) return json({ error: `YouTube returned ${res.status}.` }, 502);
    const player = await res.json();
    const status = player.playabilityStatus?.status;
    if (status && status !== 'OK') return json({ error: player.playabilityStatus.reason || `This video isn't available (${status}).` }, 404);
    const tracks = player.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    if (!tracks.length) return json({ error: 'This video has no captions, not even auto-generated ones.' }, 404);

    const track = pickTrack(tracks, lang);
    const url = new URL(track.baseUrl);
    url.searchParams.set('fmt', 'srv3');
    const capRes = await fetch(url, { headers: { 'user-agent': HEADERS['user-agent'] } });
    const xml = capRes.ok ? await capRes.text() : '';
    if (!xml.includes('<timedtext')) return json({ error: 'YouTube refused the caption download. Try again in a minute.' }, 502);
    const cues = parseCues(xml);
    if (!cues.length) return json({ error: 'The captions for this video are empty.' }, 404);

    return json({
      videoId,
      language: track.languageCode,
      languageName: track.name?.runs?.[0]?.text ?? track.name?.simpleText ?? track.languageCode,
      auto: track.kind === 'asr',
      text: toTranscript(cues),
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 502);
  }
};

export const config = { path: '/api/yt-transcript' };
