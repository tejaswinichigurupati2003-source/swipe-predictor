# Swipe Predictor: Telugu Addendum (v1)

Attention scores are AI estimates, not real audience data for this script.

This addendum sits on top of `scoring-rubric.md` (English). Same six dimensions, same Retention / Hook / Cliffhanger formulas. Only the items below change when the script language is Telugu. Data: `library-telugu.json`.

## 1. Telugu library (6 videos with real Most Replayed curves)

| ID | Title | Genre | Length | Views | Strongest peak |
|---|---|---|---|---|---|
| TL1 | 15 Days of Love (BbZvN1P_vf8) | romance | 34:54 | 24.1M | 68%, confession/argument |
| TL2 | Student Web Series Ep1 (Qw1c6hM2mz0) | campus comedy-musical | 34:00 | 14.8M | 79%, song set piece |
| TL3 | Naa Chitti Thalli (9lPmHPTEQ0Q) | family/sibling | 26:27 | 17.7M | 64%, sibling scene |
| TL4 | Narmada (bonbCaa_czU) | social-message drama | 11:51 | 17.9M | 81%, music + resolution |
| TL5 | Pisinari Mogudu (JVEIkOTTgLE) | marital comedy | 14:27 | 17.6M | opening, then 11% scolding |
| TL6 | Pakkinti Kurradu (HvXrSZ90ZFc) | romance | 17:32 | 22.5M | 64%, romance beat |

Excluded: Aa Gang Repu (sexual-violence plot), Lust vs Love (no replay graph), The Emotion short (not read: long unskippable ads), Blue Film, Touch Me Not (content), Hindi/Bengali/Tamil results (wrong language). Narmada is kept for curve shape only; child-marriage theme, do not use its plot as a rewrite template.

## 2. Computed stats (code, from library-telugu.json; n=6, 25 tagged peaks)

- Peaks by 20% band: 3 / 1 / 5 / 11 / 5. **Peaks cluster in 60-80%, not in the last 20%** (English: last 40%, strongest at the very end).
- Highest peak lands at 60-80% in 4 of 6 videos (TL1, TL3, TL4, TL6) and 78% in TL2. Only TL5 peaks at the opening.
- Opening spike (first bucket well above floor): TL4 93, TL5 100; TL3 44; TL1 21, TL2 32 weak; TL6 12 none. So **2 of 6** have a real opening spike vs 9 of 10 English.
- Flat share (buckets at the floor): TL6 77%, TL1 29%, TL3 28%, TL5 18%, TL2 12%, TL4 5%.
- Decile means show a long sag then a mid-late rise for TL1 and TL3 (deciles 7-9 are 2-4x the earlier ones). The final 10% is low in 5 of 6: viewers do not rewatch the ending.

## 3. Telugu peak types (what earns replay)

| Pattern | What it is | Seen in |
|---|---|---|
| TP-01 Family/sibling bond scene | affectionate, domestic, repeated address terms | TL3 (4 of 4 peaks) |
| TP-02 Confession / jealousy confrontation | romantic argument, "why didn't you tell me" | TL1, TL6 |
| TP-03 Musical or dance set piece | song carries the peak | TL2, TL4 |
| TP-04 Relatable-humour / domestic scolding | school or marriage comedy beat | TL2, TL5 |
| TP-05 Social-message resolution | letter, blessing, public challenge | TL4 |

Differences from English: replay follows **emotional warmth and shared-experience** more than humiliation payoffs; music is a first-class peak driver; the rewrite recipe "add a comeuppance" should NOT be the default for Telugu.

## 4. Scorer adjustments for Telugu

1. **Position expectations:** move the "highest attention" band from the last 20% to 55-85%. Use multipliers: 0-10% x1.05, 10-40% x0.95, 40-55% x1.00, 55-85% x1.10, 85-100% x0.95 (a quiet ending is normal here, not a drop-off).
2. **Opening:** an opening spike is optional. Do not penalise Hook below 40 solely for a soft open if the first 30 seconds establish a relationship or setting clearly (TL1, TL3 open soft and still reach 18M+ views). Still keep the English Hook anchors for the first-beat score.
3. **Cliffhanger:** weight (Curiosity + Conflict)/2 as in English, but do not apply the -15 for "resolves the question" when the final beat is an emotional resolution (blessing, reunion); instead apply 0. Library evidence: final decile is flat everywhere.
4. **Add a Warmth sub-signal** inside Emotion: +5 per beat that shows a family or romantic bond with direct address (capped +10), since TP-01 / TP-02 are the strongest Telugu peaks.
5. **Pace:** Telugu is more syllable-heavy. Use ~2.0 words/sec (Telugu script) or ~2.3 for Telugu written in English letters, instead of 2.5, when splitting into timed beats. Treat a song or dance direction as a 20-40 second beat with Emotion = 70 default.
6. **Dead zones:** DZ-C "long flat stretch" (15+ consecutive floor buckets) appears in 5 of 6; flag a 20%+ run of beats with no new information, no conflict and no bond scene.
7. **Rewrite recipes:** (a) add a bonding or emotional-statement line before a flat stretch; (b) turn an expository scene into a jealousy / confession confrontation; (c) set a musical beat at 55-80%. Never add violence or humiliation to fix a drop-off.

## 5. Limits (include in submission note)

- n=6, mixed genres (2 comedies, 2 romance, 1 family, 1 social). Percentages are indicative, not statistically strong.
- Peak tagging was done by hand from English subtitles or noisy Telugu auto-captions.
- Replay is not exit; Most Replayed measures rewatching, not drop-off.
- Long-form 12-35 minute episodes, not 1-3 minute micro-drama; position bands may differ at short length.
- Telugu captions may be mistranscribed; pace constants are estimates and should be tuned on a few real Telugu scripts.
- Public data only; no commenter data stored; all rewrites original.

---

## 6. Drop-off analysis (added: where viewers stop rewatching, and why)

Method: a drop-off zone is a run of 5+ buckets (5%+ of runtime) at the replay floor, or a cliff where the curve falls 40+ points within 3 buckets of a peak. Dialogue read at each zone from transcripts. Note: Most Replayed shows rewatching, not leaving; a floor zone means "nobody went back to this", the closest public proxy for low attention.

| Video | Floor zones (% of runtime) | What is on screen there |
|---|---|---|
| TL1 15 Days of Love | 10-16, 31-37, **48-57** | Small talk about gardening and nature; negotiating terms of the relationship ("let's be frank... I'll leave for Vizag"); a long stretch of mutual doubt talk ("you don't love me enough") that repeats the same question |
| TL3 Naa Chitti Thalli | 10-15, 21-25, 87-91, 95-99 | Village-function logistics (who brings the cooking, ear-piercing ceremony arrangements); a side conversation about local politics; the closing minutes after the sibling payoff |
| TL6 Pakkinti Kurradu | **3-35**, 40-49, 68-90, 92-99 | Music-only or music-tagged shots and phone logistics ("be ready, I'm home in an hour"); 22% of runtime of wandering around a house ("not here, must be in the kitchen... when did you come?") with no new information |
| TL5 Pisinari Mogudu | 86-96 | Visiting relatives and food chat after the comedic climax |
| TL4 Narmada | 94-99 | Credits/music after the blessing |
| TL2, TL7 | none | Constant comedy and music beats keep the curve above the floor |

Cliffs after peaks (a payoff then an immediate fall): TL1 at 67 (100 to 45) and 81 (99 to 24); TL3 at 43 (90 to 46) and 63 (100 to 22); TL4 at 87 (99 to 39); TL6 at 63-64 (100 to 27). After a peak the audience does not stay; the next beat must open a new question within about 5% of runtime.

### Telugu drop-off patterns

- **TD-01 Logistics / small-talk stretch** (setup chatter, arrangements, "where is X" scenes): in TL1, TL3, TL6. Rule: 3+ consecutive beats with no conflict, no bond moment and no new information = drop-off.
- **TD-02 Repeated doubt dialogue:** the same relationship question restated (TL1 48-57%). Rule: same Conflict question in 3+ beats and Curiosity unchanged = drop-off (same as English DZ-B).
- **TD-03 Music/montage without story change** at the start (TL6 3-35%): rule: a song or montage beat over 40 seconds that adds no plot is capped at Emotion 50 and Curiosity 20.
- **TD-04 Post-payoff aftermath:** relatives, food, credits after the climax (TL5, TL3, TL4). Telugu endings are quiet, so score these low but do NOT subtract the drop-off penalty if they are in the last 10%.

### Drop-off rules for Telugu (replace English rule 4 for Telugu scripts)

1. Flag a beat when its Attention score is 15+ points below the running mean AND it sits in TD-01, TD-02 or TD-03.
2. Drop-offs in the last 10% do not count toward the Retention penalty.
3. Cliff rule: after the highest-scoring beat, the next beat must raise Curiosity or Conflict; otherwise flag it ("post-payoff cliff").
4. Reason text must name the pattern ("logistics stretch with no new question") and cite the library video and timestamp from code.

### Fix recipes tied to these drop-offs

- TD-01: cut the logistics, or merge it into a scene that carries a bond line or a hint of conflict.
- TD-02: replace the repeated question with a new fact (a photo, a message, a witness).
- TD-03: let the music underscore a scene where something changes (a decision, a look, a reveal).
- Cliff: end the peak beat on an unanswered line ("why were you here?") instead of resolving it.

---

## 7. Update: 10-video Telugu library (added The Emotion short, Ee Janmaku, The Viva, The Exams)

New entries in `library-telugu.json`: TL7 Emotion (sNHgoGlO_FI, comedy-musical), TL8 Ee Janmaku Ila Sagipoduma (1MZfmPTPs8A; captions unusable, so peaks are curve-only), TL9 The Viva (Ojy_UgBZbxo), TL10 The Exams (eLZH1GEeBU4). Total 10 videos, ~39 tagged peaks (3 of them untagged).

**Finding: the curve depends on length and genre, so Telugu needs two profiles.**

| Profile | Videos | Opening | Highest peak | Decay |
|---|---|---|---|---|
| **A. Short comedy** (under ~15 min) | TL5, TL9, TL10 (and TL4 Narmada, which peaks at 80%) | spike of 70-100 in the first 5% | at the opening (0-6%) | long decay to a flat last 10-15% (last-decile mean 11-12) |
| **B. Long-form drama or romance** (20+ min) | TL1, TL2, TL3, TL6, TL7 | soft (12-44), except TL8 at 60 | 60-80% (TL7 is 16%, a song) | sag in 10-60%, then rise; floor-heavy in TL6 (77%) |

Rules:
1. Choose the profile from the script's estimated runtime. Profile A: raise the Hook weight (first beat .35) and expect a strong opening; a weak opening is a real drop-off risk. Profile B: use the section 4 position bands.
2. Short comedy decays naturally after the first minute; do not flag a sag at 20-50% unless Pace or Clarity is also low. Flag the late-mid comic payoff (TL9 at 56%, TL10 at 36%) as the second chance: scripts should have one.
3. Floor in the last 10-15% is normal in both profiles (7 of 10 videos): no Retention penalty there (section 6, rule 2).
4. Drop-off zones in profile A start after about 78% (TL9 78-92%, TL10 80-99%, TL5 86-96%): the post-punchline tail. Flag only if the script itself has 15%+ of runtime after its last laugh.
5. Honest limits: Ee Janmaku peaks could not be tagged (captions are "foreign"), so it supports curve statistics only. Comedy shorts are 3 of 10, so profile A rests on 3-4 videos.
