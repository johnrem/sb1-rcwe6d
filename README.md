# sb1-rcwe6d

[Edit in StackBlitz next generation editor ⚡️](https://stackblitz.com/~/github.com/johnrem/sb1-rcwe6d)
## Content Studio

Open the app and choose **Content Studio** in the sidebar (or go to `/#studio`). It's a workspace for making ads, scripts and other content from many sources, with full version history.

- **Sources** (left): connect a folder (Chrome/Edge auto-sync new and changed files; other browsers do a one-time import), drop or upload files (text, Markdown, CSV, images, PDFs, `.srt`/`.vtt` captions), add YouTube videos (paste the transcript from YouTube's *Show transcript*), or paste notes. Tick a source to use it in the current piece, and add a per-source note about how to use it.
- **Editor** (centre): each project has several pieces. Each piece has a format preset, brief, audience, tone, length and a variation count. **Generate** streams a draft from Claude. The **Refine** bar and quick chips revise the draft in place.
- **Version history** (right): every generation, refinement, restore and manual save (Ctrl/Cmd+S) is kept as a snapshot. You can star, rename, compare (word diff) and restore any of them. Duplicating a piece branches it.
- **Auto** (toolbar switch): enter your YouTube channel (`@handle` or URL) and say what's going on (for example, "halfway through the season, 20 episodes out, make it FOMO"). Claude recommends promos, explainers, recaps, compilations, cutdowns and more from your videos. **Make it** creates the piece with the right videos attached and drafts it. Without a key it reads your latest 15 uploads through `netlify/functions/yt-channel.mjs`; an optional YouTube Data API key in Settings reads your full history.
- **Video formats**: promo reel / trailer (timecoded shot list, voiceover, music cues, cliffhanger end card), explainer, recap, compilation plan, and social cutdown pack. Transcripts keep `[m:ss]` timestamps so shots point at exact moments. Each piece also has a **Key facts & parameters** field.
- **Story templates**: 15 presets for AI-generated multi-scene videos, grouped in the Format picker as Stories (short drama, mini-series, fable, mystery, POV, history), UGC & products (testimonial, unboxing, problem → solution), Tips & explainers (tips list, myth vs fact), Creative & ASMR (ASMR, cinematic montage) and Vlogs & hosts (AI host, day-in-the-life). Each writes a character sheet, then for every scene an image prompt, a video prompt, dialogue and sound. Character descriptions are repeated in every image prompt so faces stay consistent. Dialogue is written in the language named in the brief or key facts, and the prompts stay in English. Auto doesn't recommend these, because it works from your channel's footage.
- **Guidelines**: per-project rules sent with every generation (brand voice, facts, banned words).
- **No API key needed**: without a key, *Generate* and *Refine* build the full prompt (brief, guidelines and all text sources), copy it to your clipboard and open Claude.ai. You paste Claude's reply back and it's saved to version history. Images and PDFs are listed so you can attach them in the chat.
- **Settings**: an optional Anthropic API key (stored only in this browser) streams drafts straight into the editor. Also model, effort, and sync interval.

All data lives in the browser's IndexedDB. Use *Export project backup* in the project menu to save a JSON copy.
