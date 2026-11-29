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
