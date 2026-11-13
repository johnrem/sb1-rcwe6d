export interface FormatPreset {
  id: string;
  label: string;
  guidance: string;
  /** Heading the preset is listed under in the Format picker. */
  group: string;
  /** Story templates: AI-generated multi-scene videos (image + video prompts per scene). */
  story?: boolean;
}

/** Scene-by-scene layout shared by every story template. */
const SCENE_SPEC =
  'Output: a title, a one-line logline, the target runtime and aspect ratio (default 9:16). Then a CHARACTERS block: for each character a fixed visual description (age, face, hair, build, wardrobe) and voice. Then numbered scenes. For each scene give: duration in seconds; IMAGE PROMPT (one detailed paragraph in English for a text-to-image model: subject, setting, lighting, camera angle and lens, style; paste each character\'s fixed description word for word so they look the same in every scene); VIDEO PROMPT (camera move and the action within the shot, for an image-to-video model, in English); DIALOGUE / NARRATION (the spoken lines with the speaker); SOUND (music and SFX). Write the dialogue, narration and on-screen text in the language named in the brief or key facts (English if none is named), and keep the image and video prompts in English. End with a post caption and 5 hashtags.';

export const FORMATS: FormatPreset[] = [
  {
    id: 'promo-reel', group: 'Video from your footage',
    label: 'Promo reel / trailer (video)',
    guidance:
      'A 30–90 second promo edit plan. Start with a one-line concept and target runtime. Then a numbered shot list as a table: time in the reel, SOURCE (video title + [mm:ss] timestamp from its transcript, or "b-roll needed"), what we see, on-screen text, and audio (VO line / music / SFX). Cold open on the most intense moment, escalate pace, and use hard cuts on impacts. End on the strongest unresolved moment, then an end card with CTA. After the table: full VO script, music direction, and 3 caption/title options. Only cite timestamps that appear in the sources.',
  },
  {
    id: 'explainer', group: 'Video from your footage',
    label: 'Explainer video script',
    guidance:
      'A 60–180 second explainer. Hook question, then 3–5 beats that each explain one idea, with a visual for each beat (cite source video + [mm:ss] where footage exists), on-screen text, and a clear takeaway and CTA at the end.',
  },
  {
    id: 'recap', group: 'Video from your footage',
    label: 'Recap / "previously on"',
    guidance:
      'A 45–120 second recap of the story so far: the key rivalries, upsets and standings in chronological beats, each tied to a source clip + [mm:ss] timestamp, with VO and an ending that sets up what comes next.',
  },
  {
    id: 'compilation', group: 'Video from your footage',
    label: 'Compilation / best-of plan',
    guidance:
      'A best-of compilation plan: title and thumbnail concept, running order of segments (source video + [mm:ss] in/out points), a short intro and transitions between segments, and chapters for the description.',
  },
  {
    id: 'cutdowns', group: 'Video from your footage',
    label: 'Social cutdown pack (Shorts / Reels)',
    guidance:
      '5 vertical 15–30 second cutdowns. For each: source video + [mm:ss] in/out, the hook in the first 2 seconds, on-screen caption text, and a post caption with hashtags. Each must stand alone.',
  },
  {
    id: 'social-ad', group: 'Ads',
    label: 'Social ad (Meta / Instagram)',
    guidance: 'Primary text (hook in the first line, under 125 characters before the fold), headline (max 40 characters), description (max 30 characters), and a call-to-action button label.',
  },
  {
    id: 'google-ads', group: 'Ads',
    label: 'Google search ad',
    guidance: 'Up to 15 headlines (max 30 characters each) and 4 descriptions (max 90 characters each). Show the character count after each line.',
  },
  {
    id: 'youtube-preroll', group: 'Ads',
    label: 'YouTube pre-roll script',
    guidance: 'A 15–30 second spoken script. Hook in the first 5 seconds before the skip button. Include [VISUAL] cues and on-screen text, and end with a clear CTA.',
  },
  {
    id: 'short-video', group: 'Video from your footage',
    label: 'Short-form video (Shorts / Reels / TikTok)',
    guidance: 'Script under 60 seconds with a pattern-interrupt hook, beat-by-beat shots, on-screen captions and a caption/description with hashtags.',
  },
  {
    id: 'youtube-meta', group: 'Written',
    label: 'YouTube title, description & tags',
    guidance: '5 title options (under 70 characters), a description with the key hook in the first 2 lines, chapters if the source has timestamps, and 15 tags.',
  },
  {
    id: 'email', group: 'Written',
    label: 'Email',
    guidance: '3 subject line options, a preview text, and the email body with a single clear CTA.',
  },
  {
    id: 'landing', group: 'Written',
    label: 'Landing page copy',
    guidance: 'Hero headline and subhead, 3 benefit blocks, social proof section, FAQ (4 questions), and final CTA.',
  },
  {
    id: 'blog', group: 'Written',
    label: 'Blog post / article',
    guidance: 'Headline, intro, H2 sections, and conclusion. Use facts from the sources and do not invent statistics.',
  },
  {
    id: 'press', group: 'Written',
    label: 'Press release',
    guidance: 'Standard press release structure: headline, dateline, lead paragraph, quotes, boilerplate, media contact placeholder.',
  },
  // Story templates: multi-scene AI videos generated scene by scene.
  {
    id: 'story-drama',
    group: 'Story templates: Stories',
    story: true,
    label: 'Short drama (8 scenes, any language)',
    guidance: `8 scenes, 60–90 seconds. A relatable everyday conflict (family, love, money, betrayal, kindness repaid) with a hook in scene 1, rising tension, an emotional turn in scene 6 or 7 and a satisfying or twist ending. ${SCENE_SPEC}`,
  },
  {
    id: 'story-series',
    group: 'Story templates: Stories',
    story: true,
    label: 'Mini-series episode (cliffhanger)',
    guidance: `One 6–8 scene episode of an ongoing series, 60–90 seconds. Open with a 1-scene "previously" recap if the brief names earlier events, end on an unresolved cliffhanger, and finish with a one-paragraph outline of the next episode. ${SCENE_SPEC}`,
  },
  {
    id: 'story-fable',
    group: 'Story templates: Stories',
    story: true,
    label: 'Fable / moral story',
    guidance: `6–8 scenes, 60–90 seconds, family-friendly. A simple story with animal or everyday characters that teaches one clear lesson, stated by the narrator in the last scene. Warm storybook visual style. ${SCENE_SPEC}`,
  },
  {
    id: 'story-mystery',
    group: 'Story templates: Stories',
    story: true,
    label: 'Mystery / suspense story',
    guidance: `6–8 scenes, 60–90 seconds. Plant a clue early, build dread with sound and slow reveals, and end on a twist that recontextualises the clue. Keep it suspenseful, not gory. ${SCENE_SPEC}`,
  },
  {
    id: 'story-pov',
    group: 'Story templates: Stories',
    story: true,
    label: 'POV story (first person)',
    guidance: `5–7 scenes, 30–60 seconds, shot from the viewer's point of view ("POV: you…" on-screen text in scene 1). Image prompts use first-person framing; other characters speak to camera. ${SCENE_SPEC}`,
  },
  {
    id: 'story-history',
    group: 'Story templates: Stories',
    story: true,
    label: 'History / true story retelling',
    guidance: `6–8 scenes, 60–120 seconds. Retell a real event or person's story with period-accurate settings and wardrobe. Narration carries the facts; only use facts from the sources or key facts, and flag anything uncertain. ${SCENE_SPEC}`,
  },
  {
    id: 'ugc-testimonial',
    group: 'Story templates: UGC & products',
    story: true,
    label: 'UGC testimonial ad',
    guidance: `4–6 scenes, 20–40 seconds. A believable creator talking to a phone camera in a real home setting: hook with the problem, how they found the product, the moment it worked, and a CTA. Product shown clearly in at least 2 scenes; keep claims to what the sources or key facts support. ${SCENE_SPEC}`,
  },
  {
    id: 'ugc-unboxing',
    group: 'Story templates: UGC & products',
    story: true,
    label: 'Unboxing & first impressions',
    guidance: `5–7 scenes, 20–45 seconds. Hands-and-product close-ups: the package arriving, opening, first look at details, first use and an honest verdict with CTA. ${SCENE_SPEC}`,
  },
  {
    id: 'ugc-problem-solution',
    group: 'Story templates: UGC & products',
    story: true,
    label: 'Problem → solution product story',
    guidance: `5–7 scenes, 30–45 seconds. A character struggles with a specific everyday problem, discovers the product, uses it, and the situation visibly improves. Before and after must be easy to see. End with product name, offer and CTA. ${SCENE_SPEC}`,
  },
  {
    id: 'tips-list',
    group: 'Story templates: Tips & explainers',
    story: true,
    label: 'Tips list ("5 things…")',
    guidance: `1 hook scene, one scene per tip (3–7 tips) and a closing scene, 30–60 seconds. Each tip scene shows the tip being done, with a short on-screen headline. Save the most surprising tip for last. ${SCENE_SPEC}`,
  },
  {
    id: 'myth-fact',
    group: 'Story templates: Tips & explainers',
    story: true,
    label: 'Myth vs fact',
    guidance: `1 hook scene, then 3–5 myth/fact pairs (a scene for the myth, a scene for the fact), and a closing scene, 30–60 seconds. Facts must come from the sources or key facts. ${SCENE_SPEC}`,
  },
  {
    id: 'asmr',
    group: 'Story templates: Creative & ASMR',
    story: true,
    label: 'ASMR / satisfying visuals',
    guidance: `6–10 scenes, 20–45 seconds, no dialogue. Extreme close-ups of textures, cutting, pouring, crushing or slicing with slow, smooth camera moves. The SOUND field is the main event: describe each sound precisely. ${SCENE_SPEC}`,
  },
  {
    id: 'cinematic-montage',
    group: 'Story templates: Creative & ASMR',
    story: true,
    label: 'Cinematic mood montage',
    guidance: `6–10 scenes, 20–45 seconds. A consistent colour grade and style across every scene, sparse poetic narration or on-screen text, and a music track that builds to a final hero shot. ${SCENE_SPEC}`,
  },
  {
    id: 'ai-host',
    group: 'Story templates: Vlogs & hosts',
    story: true,
    label: 'AI host / presenter segment',
    guidance: `4–8 scenes, 30–90 seconds. One consistent presenter speaking to camera, with cutaway scenes illustrating each point. Conversational script, one idea per scene, and a CTA to follow. ${SCENE_SPEC}`,
  },
  {
    id: 'day-in-life',
    group: 'Story templates: Vlogs & hosts',
    story: true,
    label: 'Day-in-the-life vlog',
    guidance: `8–10 scenes, 45–90 seconds, morning to night. Handheld vlog-style shots of one character with timestamps on screen and casual voiceover, ending on a reflective line. ${SCENE_SPEC}`,
  },
  { id: 'custom', group: 'Other', label: 'Custom (describe in the brief)', guidance: '' },
];

/** Presets grouped by heading, in list order, for the Format picker. */
export const FORMAT_GROUPS: { group: string; formats: FormatPreset[] }[] = FORMATS.reduce<{ group: string; formats: FormatPreset[] }[]>((acc, f) => {
  const g = acc.find((x) => x.group === f.group);
  if (g) g.formats.push(f);
  else acc.push({ group: f.group, formats: [f] });
  return acc;
}, []);

export const formatById = (id: string) => FORMATS.find((f) => f.id === id) ?? FORMATS[FORMATS.length - 1];
