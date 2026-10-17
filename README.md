# sb1-rcwe6d

[Edit in StackBlitz next generation editor ⚡️](https://stackblitz.com/~/github.com/johnrem/sb1-rcwe6d)
## Content Studio

Open the app and choose **Content Studio** in the sidebar (or go to `/#studio`). It's a workspace for making ads, scripts and other content from many sources, with full version history.

- **Sources** (left): connect a folder (Chrome/Edge auto-sync new and changed files; other browsers do a one-time import), drop or upload files (text, Markdown, CSV, images, PDFs, `.srt`/`.vtt` captions), add YouTube videos (transcripts are fetched from the video's captions automatically; you can also paste one from YouTube's *Show transcript*), or paste notes. Tick a source to use it in the current piece, and add a per-source note about how to use it.
- **Editor** (centre): each project has several pieces. Each piece has a format preset, brief, audience, tone, length and a variation count. **Generate** streams a draft from Claude. The **Refine** bar and quick chips revise the draft in place.
- **Version history** (right): every generation, refinement, restore and manual save (Ctrl/Cmd+S) is kept as a snapshot. You can star, rename, compare (word diff) and restore any of them. Duplicating a piece branches it.
- **Auto** (toolbar switch): enter your YouTube channel (`@handle` or URL) and say what's going on (for example, "halfway through the season, 20 episodes out, make it FOMO"). Claude recommends promos, explainers, recaps, compilations, cutdowns and more from your videos. **Make it** creates the piece with the right videos attached and drafts it. Without a key it reads your latest 15 uploads through `netlify/functions/yt-channel.mjs`; an optional YouTube Data API key in Settings reads your full history. **Fetch missing transcripts** fills in transcripts for the whole channel through `netlify/functions/yt-transcript.mjs`. YouTube sometimes blocks server requests with a bot check; paste those transcripts by hand.
- **Video formats**: promo reel / trailer (timecoded shot list, voiceover, music cues, cliffhanger end card), explainer, recap, compilation plan, and social cutdown pack. Transcripts keep `[m:ss]` timestamps so shots point at exact moments. Each piece also has a **Key facts & parameters** field.
- **Guidelines**: per-project rules sent with every generation (brand voice, facts, banned words).
- **No API key needed**: without a key, *Generate* and *Refine* build the full prompt (brief, guidelines and all text sources), copy it to your clipboard and open Claude.ai. You paste Claude's reply back and it's saved to version history. Images and PDFs are listed so you can attach them in the chat.
- **Settings**: an optional Anthropic API key (stored only in this browser) streams drafts straight into the editor. Also model, effort, and sync interval.

All data lives in the browser's IndexedDB. Use *Export project backup* in the project menu to save a JSON copy.
