# sb1-rcwe6d

[Edit in StackBlitz next generation editor ⚡️](https://stackblitz.com/~/github.com/johnrem/sb1-rcwe6d)
## Content Studio

Open the app and choose **Content Studio** in the sidebar (or go to `/#studio`). It's a workspace for making ads, scripts and other content from many sources, with full version history.

- **Sources** (left): connect a folder (Chrome/Edge auto-sync new and changed files; other browsers do a one-time import), drop or upload files (text, Markdown, CSV, images, PDFs, `.srt`/`.vtt` captions), add YouTube videos (paste the transcript from YouTube's *Show transcript*), or paste notes. Tick a source to use it in the current piece, and add a per-source note about how to use it.
- **Editor** (centre): each project has several pieces. Each piece has a format preset, brief, audience, tone, length and a variation count. **Generate** streams a draft from Claude. The **Refine** bar and quick chips revise the draft in place.
- **Version history** (right): every generation, refinement, restore and manual save (Ctrl/Cmd+S) is kept as a snapshot. You can star, rename, compare (word diff) and restore any of them. Duplicating a piece branches it.
- **Auto** (toolbar switch): enter your YouTube channel (`@handle` or URL) and say what's going on (for example, "halfway through the season, 20 episodes out, make it FOMO"). Claude recommends promos, explainers, recaps, compilations, cutdowns and more from your videos. **Make it** creates the piece with the right videos attached and drafts it. Without a key it reads your latest 15 uploads through `netlify/functions/yt-channel.mjs`; an optional YouTube Data API key in Settings reads your full history.
- **Video formats**: promo reel / trailer (timecoded shot list, voiceover, music cues, cliffhanger end card), explainer, recap, compilation plan, and social cutdown pack. Transcripts keep `[m:ss]` timestamps so shots point at exact moments. Each piece also has a **Key facts & parameters** field.
- **Pro League Pick'em** (toolbar *Pick'em* button): builds a week of pick'em content as pieces, following the Season 2 format playbook. Choose a kit:
  - *Weekly episode kit*: Monday card drop, Tuesday 22-minute picks show rundown, Wednesday argument clips (one Short per fight), episode graphics sheet, Thursday lock reminder, Thursday results post (plus a 3-minute catch-up video in Episode 6).
  - *Pilot on a Season 1 card*: an internal shoot plan, picks show, clips and results, for rehearsing the desk before anything is public.
  - *Pre-season launch kit*: 60-second explainer and the rules page & FAQ.

  Enter the card (one fight per line), desk, lock time, ballot link and last week's receipts; each piece gets them as key facts, plus that episode's layer from the 17-episode season arc and the ballot items live that week. *This episode's results* goes only into the results piece, never into anything posted before air. The kit can add the pick'em rules to the project guidelines: scoring, free-to-play language, and the integrity rules (no spoilers, desk picks left as `[PICK: name]`, Driver's Seat makes no pick). Desk names, lock time and ballot link carry over, and the episode number advances after each weekly kit.
- **Guidelines**: per-project rules sent with every generation (brand voice, facts, banned words).
- **No API key needed**: without a key, *Generate* and *Refine* build the full prompt (brief, guidelines and all text sources), copy it to your clipboard and open Claude.ai. You paste Claude's reply back and it's saved to version history. Images and PDFs are listed so you can attach them in the chat.
- **Settings**: an optional Anthropic API key (stored only in this browser) streams drafts straight into the editor. Also model, effort, and sync interval.

All data lives in the browser's IndexedDB. Use *Export project backup* in the project menu to save a JSON copy.

## Pick'em ballot

The fan ballot lives at `/ballot` (mobile-first) and the producer page at `/ballot#admin`. It runs on Netlify Functions (`netlify/functions/pickem.mjs`) with data in Netlify Blobs, so there is no database to set up.

- **Fans** sign in with one tap (Google/YouTube), pick a winner in every fight, then the method, Lock of the Week, upset call and Prop as the season arc opens them. Picks can change until lock; the server refuses anything after it. After scoring they see their score breakdown, pick splits, and the Weekly, Season, Second Half and Streaks boards, with their own rank and the person one spot above them.
- **Producers** build the card (or paste it in the Content Studio card format), set the lock time, open it and make it live, count ballots for the pick-split graphics, enter results (void a leaked fight), and score. Scoring publishes results and rebuilds every board. CSV exports cover ballots and scores (scores include emails for prize contact); “Copy for Content Studio” gives the results text for the kit's results piece.
- **Scoring** follows the playbook and is unit-tested (`npm test`): winner 10, method +5 (with the right winner), Lock doubles that winner, upset +10, prop +5, perfect card +15, +2 for each pick in a run of 3+ correct. Finale and rivalry-week multipliers are per-episode switches. Weekly ties go to the earliest final lock.
- **Privacy**: public boards show leaderboard names only (fans choose their own), never emails or account ids. Results are hidden from fans until the episode is scored; pick splits appear only after lock.

**Netlify setup**: add one environment variable (Project configuration → Environment variables → Add a variable), then redeploy:

| Variable | What it's for |
| --- | --- |
| `PICKEM_ADMIN_KEY` | Required. The producer page password. Share only with the producer. |
| `GOOGLE_CLIENT_ID` | Add before launch for one-tap sign-in. Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application), with your site's address under *Authorized JavaScript origins*. Until it's set, name-only test sign-in is on for pilots; setting it turns test sign-in off. |
| `PICKEM_TEST_SIGNIN` | Optional override: `1` keeps test sign-in on, `0` forces it off. |
| `PICKEM_SESSION_SECRET` | Optional. Signs fan sessions; if unset, one is generated on first use and kept in Netlify Blobs. |

**Local development**: run `npm run dev:api` (serves the functions on port 8788 with data in `.pickem-data/` and producer key `dev`; test sign-in is on because no Google client ID is set) and `npm run dev` in another terminal.

**Scale note**: counting and scoring read every ballot in one function call, which is comfortable into the low thousands of ballots per episode. Before opening it to the full audience, move ballots to a database or batch the scoring.
