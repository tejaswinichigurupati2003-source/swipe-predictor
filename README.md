# Swipe Predictor v2 (Magicroll AI, Quest 02)

Paste a 1-2 minute micro-drama script. Get a **predicted** attention heatmap, modeled survival and swipe risk, drop-off moments with reasons and recorded evidence, per-beat rewrites you accept or reject, what-if scenarios, series comparison, and a validation workflow against real retention CSVs.

```
npm install
cp .env.example .env.local   # all keys optional
npm run dev                  # http://localhost:3000
npm test                     # 28 tests, all external APIs mocked
npm run build
```
Keys stay server-side. Scripts are processed in memory and never stored. The AI semantic pass and rewrites send the script to Gemini/OpenRouter/Anthropic only when the consent box is ticked.

## Status
**Implemented and tested (automated, mocked APIs):** rule scorer; keyword-stuffing guard; hybrid semantic+rules scoring with schema validation, clamping, hash cache and rule fallback; survival/hazard model; BM25 retrieval over the verified library; per-beat rewrite edits with deterministic continuity checks; what-if (4 deterministic scenarios); series report; language detection and parsing for English, Hindi, Hinglish, Telugu, Tamil; retention CSV import and validation metrics (MAE, Spearman, precision/recall/F1, timestamp error); in-memory rate limiting; prompt-injection fencing.
**Live smoke-tested once (real Gemini via your key):** semantic pass (English, Hindi), cache hit, AI rewrite with independent check, series, what-if.
**Partially implemented:** multilingual (parsing, detection and semantic pass work; offline scorer is English-only; no native-speaker review; labelled experimental). Pattern Explorer counts (computed, but from 5 hand-read graphs).
**Not implemented:** library growth to 15-20 references (no verified data was available; nothing was invented), Indian-language references, automated YouTube ingestion/comments, YouTube Analytics OAuth, Neon persistence and project history, CSV/report export, Script Doctor chat, Video Intelligence, Market Intelligence, deployment.
**Awaiting real data:** any accuracy claim. Validation needs real retention CSVs for scripts we predicted; the bundled fixture is synthetic.

## Method
- Rule scorer (lib/score.ts): see v1 notes. Weights (0.28 Conflict, 0.24 Curiosity, 0.20 Emotion, 0.16 Pace, 0.12 Clarity), lexicons and non-dialogue timings are our assumptions; patterns A-D and drop-off rules come from the supplied file. Lexicon hits are distinct-only, capped at 3, and stuffed lines count once.
- Hybrid: one structured LLM call returns per-beat features (conflict, curiosity, emotion, clarity, progression, repetitiveness, escalation, motivation) plus hook, cliffhanger, next-episode and predictability. Beats blend 50/50 with rule features; pattern adjustments and all final math stay deterministic. Cache key = sha256(rubric version, model, script). If the pass fails, everything falls back to rules; comparisons always use one method for both versions.
- Survival (uncalibrated): hazard per second = (0.002 + 0.038 x (1 - attention/100)^1.5), x(1 + (1 - Hook/100)) in the first 3 s; survival = product of (1 - hazard). Constants are guesses in `HAZARD`, versioned with `RUBRIC_VERSION` (2.0). "Retention Score" remains mean attention, not audience retention.
- Rewrites edit beat text only (speakers fixed). Checks: names, language, length, new-content share, plus an independent model review; failing or unverified rewrites are flagged "do not trust the score change". In a live test the first prompt let the model invent a new plot (retention 33 to 60, independent check caught it); the prompt was tightened and re-tested.
- Retrieval: BM25 over the 10 recorded observations in lib/library.ts. The library holds notes, not scene text, so results are the closest recorded observations, not comparable scenes. No term overlap returns nothing.
- Competitive audit (source-level): none of the three repos has a licence, so only ideas were used (hazard model, BM25 retrieval, series ranking, backtesting). No code or data copied. Notably their libraries are partly sample/demo data; ours contains only what the supplied file recorded.

## Validation loop
Predict (save snapshot in browser: scores, survival, drop-off times, no script text) → Explain → Improve → Publish → Measure (paste authorized retention CSV) → Calibrate (manual: review errors, edit versioned parameters). There is no automatic learning. Replay (Most Replayed) data is not retention and is not accepted here.

## Env vars
GEMINI_API_KEY/GEMINI_MODEL, OPENROUTER_API_KEY/OPENROUTER_MODEL, ANTHROPIC_API_KEY/ANTHROPIC_MODEL (all optional; Gemini then OpenRouter then Anthropic). Others in `.env.example` are reserved and unused. Not run: lint (none configured).
