# Swipe Predictor (Magicroll AI, Quest 02)

Paste a 1-2 minute micro-drama script. Get a **predicted** second-by-second attention heatmap, Hook / Retention / Cliffhanger scores, an unlock index, drop-off moments with reasons and library evidence, and a rewrite that is re-scored by the same scorer.

```
npm install
npm run dev        # http://localhost:3000
npm test           # scorer tests (node --test, no network)
npm run build
```
No key is required. Copy `.env.example` to `.env.local` to enable AI rewrites (Gemini, Anthropic or OpenRouter, tried in that order). `.env.local` is gitignored. Keys stay server-side.

## Scoring (lib/score.ts)
- Script is split into beats. Dialogue = words / 2.5 s (supplied). Action = 1.5 s + words / 4, scene headings +1 s, `(beat)` +1 s, `[pause 2s]` as written. **These last three are our assumptions.** All timing is estimated.
- Each beat scores 0-100 on Conflict, Curiosity, Emotion, Pace, Clarity from keyword/structure features. Attention = 0.28 Conflict + 0.24 Curiosity + 0.20 Emotion + 0.16 Pace + 0.12 Clarity (**our weights**; the "main scoring design" file was not supplied).
- Patterns A-D from `swipe-pattern-logic.md` add or subtract points on beats and produce script-level findings.
- Heatmap = beat score per second, 3-point smoothed. Retention = its mean. Hook = 50% mean of first 3 s + 50% opening-feature score. Cliffhanger = same for the last 5 s with unresolved-question features. Unlock index = 0.5 Cliffhanger + 0.3 Retention + 0.2 Hook (uncalibrated, not a probability).
- Drop-offs use the file's three rules. Deviation: "peak-type beat" also counts any beat scoring 60+ on Conflict, Curiosity or Emotion, because the keyword tagger is thin.
- Same script in, same numbers out (tested). The model never produces a score.

## Evidence (lib/library.ts)
Transcribed from the supplied file: 9 references, only L1-L5 graph-checked, L4-L5 fully tagged. Peak/sag notes are hand-read Most Replayed observations; some are marked hypothesis. Replays are not drop-off. Peak positions were not recorded, so no timestamps are shown. No "X of N" counts are shown (the file forbids it until code recomputes them). Confidence is "low" unless 2+ videos have an observed reading. I assigned `slow_buildup` to Pattern B.

## Level reached
- **Lv1 Read: partial.** Library has 9 of 10+ videos, 5 graph-checked, patterns from hand reads. Heatmap works.
- **Lv2 Predict: yes** (drop-offs with timestamps, reasons, real example links; Retention/Hook/Cliffhanger; unlock index).
- **Lv3 Fix: yes** (AI rewrite needs a key; rule-based edit works without; re-score and before/after).
- Stretch: opening A/B done. Regional languages and batch scan not done.

## Not built (and why)
Video Intelligence (FFmpeg, PySceneDetect, OpenCV, MediaPipe), YouTube Analytics OAuth/CSV import, automated YouTube/comment ingestion, Neon database, Market Intelligence/GTM (Apollo, Hunter, etc.), in-app library editor. Prioritised P0 per the brief.

## Verified vs not
Verified: unit tests, production build, all API routes over HTTP, UI renders and analyzes. **Not verified:** AI rewrite (no key available), live Gemini/YouTube health checks, model IDs, deployment (no Vercel access here). Scorer accuracy against real audiences is unknown.
