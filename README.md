# Swipe Predictor (Magicroll AI, Quest 02)

Paste a 1-2 minute script. Get a **predicted** attention heatmap, modeled survival and swipe risk, drop-offs with reasons and recorded evidence (real Most Replayed peaks, linked to the moment), per-beat rewrites you accept or reject, what-if scenarios, series comparison, and a validation workflow against real retention CSVs.

```
npm install
cp .env.example .env.local   # all keys optional
npm run dev                  # http://localhost:3000
npm test                     # 44 tests, external APIs mocked
npm run build
```
Keys stay server-side. Scripts are processed in memory and never stored. The AI semantic pass and rewrites send the script to Gemini/OpenRouter/Anthropic only when the consent box is ticked.

## Scoring follows scoring-rubric.md v2.1 plus the Telugu addendum (code constant `RUBRIC_VERSION = "3.1"`)
- **Library:** `lib/library.json` is the supplied file unchanged: 10 English scripted school dramas, 43 hand-tagged peaks, real Most Replayed curves read on 10 Dec 2026. Every count (PAT-01..07, DZ-A, DZ-B, decile baseline, peak-type heights) is **computed by code** in `lib/library.ts`; the model never writes a number. Computed values match the rubric: PAT-01 8/10, PAT-02 5, PAT-03 4, PAT-04 2, PAT-05 5, PAT-06 2, PAT-07 2, DZ-A 9, DZ-B 6, decile baseline 30 25 22 22 26 26 27 29 34 37. "At the floor" is read as replay <= 12 (the file says "about 10"); that tolerance is what reproduces the rubric's DZ counts.
- **Beat features and fallback scores (rubric 10):** conflict 85/60/35 (-30 on repeat), curiosity 85/45, emotion 85/75/65/45, pace 85 minus 3 per word over 45 and minus 25 for exposition, clarity 80 minus 10 per extra named character, hook 85 or 50, +10 late payoff.
- **Weights (rubric 6):** three columns (beats starting before 3 s, 3 s to 80%, last 20%), peak-type bonus capped at +10.
- **Drop-offs (rubric 7):** score x position multiplier < 50; 15+ points below the previous two beats; DZ-A and DZ-B dead zones; rule 4 (no payoff in the last 20%). Per the test-scripts decision, an unanswered question or cut-off line in the final beat satisfies rule 4. Retention = time-weighted mean minus 4 per drop-off. Hook = beat covering 0-3 s. Cliffhanger = (Curiosity + Conflict)/2, minus 15 if the final beat resolves with no new question, plus 5 for separation.
- **Our additions (not in the rubric):** exposition in the first two beats scores Hook 30 (rubric anchor 0-39); a plain reveal scores Curiosity 60; a reveal with no earlier question or conflict loses 15 Clarity; near-repeat lines get -30 Pace; a line cut off with a dash or ellipsis counts as an open question; the semantic AI pass blends 50/50 into the same formulas; 2.5 words/s dialogue is the rubric's, action 1.5 s + words/4 and pauses are ours.
- **Survival (uncalibrated):** hazard per second = 0.002 + 0.038 x (1 - attention/100)^1.5, x(1 + (1 - Hook/100)) in the first 3 s. "Retention Score" is mean attention, not audience retention.
- **Evidence:** drop-offs cite the closest recorded peaks by BM25, with a link that opens at that moment. Pattern labels come from video counts (8 of 10 "strong early evidence", 4-5 "moderate", 2 "weak, suggestion only"). Replay is not exit.
- **Safety:** scripts with a self-harm theme are scored but flagged, and rewrites are refused; a rewrite that introduces one is discarded.

## Test results for test-scripts.md (measured, not asserted for absolute ranges)
Rules mode (no API), after v2.1: S1 R52 H85 C25 D3 | S2 R29 H30 C40 D7 | S3 R45 H85 C25 D5 | S4 R42 H85 C25 D4 | S5 R60 H85 C73 D1 | S6 R43 H50 C40 D3. (Before v2.1: S1 60, S2 37, S3 53, S4 50, S5 64, S6 43. The new rules add flags, so every script scores lower; the ordering between scripts is unchanged. The hybrid numbers below were measured before v2.1 and have not been re-run.)
Hybrid (Gemini, three fresh runs): S1 R59-67 | S2 R21-22 | S3 R58-60 | S4 R53-56 (C14-33) | S5 R67-68 (C83-87) | S6 R45-47.

| Check | Rules | Hybrid |
| --- | --- | --- |
| 1 S1 at least 25 above S2 | fail (23) | pass (37+) |
| 2 S1 above S3, S4, S6 | pass | pass (thin margin vs S3 in one run: 59 vs 58) |
| 3 S2 lowest Hook, opening flagged exposition | pass | pass |
| 4 S3 repeats flagged, still above S2 | pass | pass |
| 5 S4 rule 4 on last beat | pass | pass |
| 6 S5 highest Cliffhanger | pass | pass |
| 7 S6 reveal flagged no setup, Clarity below S1 | pass | pass |
| 8 Fix loop: S2 +15, S3 and S4 improve | rule edits (v2.1): S2 +9, S3 +10, S4 +8 (S2 still short of +15) | live AI: S2 +13 (fail), S3 +9, S4 +10 |
| 9 Scores 0-100, reasons under 25 words | pass | pass |
| 10 Disclaimer shown | pass | pass |
Edge cases E1-E7: no crashes; short script and 400-word monologue are flagged; Hinglish is detected with the English-library note; the self-harm script is flagged and rewrites refused; identical input gives identical rule scores; no keys falls back to rules.

**Known gaps (open):**
- The rubric's own fallback arithmetic cannot reach every expected range. Most beats are 45 on Curiosity and Emotion unless a keyword fires, so a strong script lands near 60 in rules mode (S1 needs 75-90). The AI pass lifts S1 to about 60-70. Hook has only two rule values (85 or 50), so the 60-80 band is unreachable offline.
- S1 Cliffhanger is 17-25 versus an expected 55-75: the formula subtracts 15 for an ending that resolves ("I'm sorry"), and the rubric also says not to penalise a satisfying payoff. These two lines conflict; needs a decision.
- AI scores are not fully repeatable even at temperature 0: across fresh runs S1 Retention moved 59-67 and S4 Cliffhanger 14-33. The rule score is exactly repeatable. Averaging 2-3 samples would cut this at extra cost.
- Live AI fix loop: all three rewrites were flagged "review" by the independent check (gaming high or medium, continuity 50-80), because adding a payoff to a mundane script invents drama. The tool says so rather than hiding it.
- Keyword detection misses accusations or demands with no listed word (S1 "Funny. You got the one spot I needed."). Sample is 10 videos, mostly three channels; the library is long-form while scripts are 1-2 minutes.

## v2.1 English drop-off rules (rubric section 13)
- **Rule 5:** a beat that matches DD-01 backstory, DD-03 money or household talk, or DD-04 instruction, and sits 10+ points below the running mean, is a drop-off even if its score is above 50. The matchers are small keyword lists, so they will miss some cases.
- **DZ-B** now triggers at 10% of runtime (was 15%). **DD-05:** a confession or apology tail of 10%+ after the real payoff is flagged. **DD-06 cliff rule:** the beat after the highest-scoring beat must raise Curiosity or Conflict. We read "above 40" as "above the baseline (45)", because the baseline Curiosity score is already 45, so a literal 40 would never fire. **Penalty cap:** minus 4 per drop-off, at most 20 in total.
- **Side effect to know about:** on 1-2 minute scripts 10% of runtime is one line, so the 10% rule and the cliff rule fire often. The strong control S5 now gets one flag (60, was 64). Decide whether the threshold should scale with script length.
- Floor zones for every library video are computed by code (5+ buckets at or below 12, first 3 buckets ignored). The DD pattern assignments are hand-read by the rubric author and are labelled that way in the app. Our computed zones include a few short ones the rubric's table leaves out (for example L1 27-34%, L3 84-89%), so some floor-share figures differ by a few points from the rubric's.

## Telugu mode (scoring-rubric-telugu.md, library-telugu.json)
- Used when the script is detected as Telugu (Telugu script, or Roman-script Telugu with 3+ common Telugu words). It has its own 10-video library (`lib/library-telugu.json`, 36 tagged peaks plus 3 untagged), kept apart from the English one, with its own retrieval index and Pattern Explorer view. The curves reproduce the rubric's floor zones exactly for the six videos it lists (tested).
- **Scorer changes:** pace 2.0 words/s (Telugu script) or 2.3 (Roman script); a song or dance direction is a 30 s beat at Emotion 70; warmth bonus (+5, capped +10) for family or romantic address; no -15 cliffhanger penalty for an emotional resolution; no late-payoff rule; DZ-C at 20%; TD-01 logistics, TD-02 repeated doubt, TD-03 song with no story change, TD-05 post-payoff cliff; drop-offs in the last 10% do not reduce Retention.
- **Profiles:** A (short comedy, raised Hook weight) or B (long-form, position bands at 55-85%) are chosen from estimated runtime. Every 1-2 minute script gets A, so profile B is implemented and tested only through an option and cannot be reached from the app.
- **Not implemented:** the profile-A "second chance comic payoff at 36-56%" check, and the TD-04 aftermath detector (the library pattern is shown, but the scorer only avoids penalising the last 10%).
- **Limits:** the offline keyword scorer has a small starter Telugu lexicon (script and Roman forms), so the AI pass matters much more for Telugu. One live Gemini run on the sample Telugu script worked (hybrid mode, Retention 63). The library is long-form (12-35 min), tagged by hand from subtitles, and n=10. Telugu support is experimental.

## Other features
Reference Library (10 videos, link to each highest peak), add-by-URL and metadata refresh via the YouTube Data API (metadata only, never cited as evidence), Pattern Explorer (computed), Rewrite Studio (per-beat accept/reject), Opening A/B, Series, What-if, Validate (retention CSV, synthetic fixture only), Market Intelligence (ICP segments, research leads, LangSearch discovery, on-demand Hunter contacts; nothing stored or sent), Integrations health.

**Not implemented:** library growth beyond 10, Indian-language references, comment ingestion, YouTube Analytics OAuth, Neon persistence, exports, Video Intelligence, deployment. **Awaiting real data:** any accuracy claim; the bundled validation fixture is synthetic.

## Env vars
GEMINI_API_KEY/GEMINI_MODEL, OPENROUTER_API_KEY/OPENROUTER_MODEL, ANTHROPIC_API_KEY/ANTHROPIC_MODEL (optional; Gemini, then OpenRouter, then Anthropic), YOUTUBE_API_KEY, LANGSEARCH_API_KEY, HUNTER_API_KEY. Flash-class Gemini calls run with a zero thinking budget to stay inside the serverless limit (a rewrite call took over 25 s without it, 14-17 s with it). Lint is not configured.

## Pages and fonts
`/` is the landing page (ASCII hero, how it works, evidence summary); `/dashboard` is the app with a text-only left sidebar. Headings use the stack `"Queens", "Playfair Display", Georgia` (see `--serif` in `app/globals.css`). Queens (Kilotype), A2 Aveny-T, Calibre and Sueca are the commercial faces used by Les Echos Week-End and are not bundled; Playfair Display is the free stand-in. If you license Queens, add an `@font-face` named "Queens" and it takes over without other changes.
