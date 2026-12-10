# Swipe Predictor: Scoring Logic and Rubrics v2 (teen high school drama)

Built from 10 English scripted school dramas whose real YouTube "Most Replayed" curves were read on 10 Dec 2026 and lined up with the dialogue at each peak. All counts below were computed by code from `library.json`. Where the library is too small to support a claim, the file says so.

Show on every report: **"Attention scores are AI estimates, not real audience data for this script."**

---

## 1. Reference library (10 videos with real curves)

| ID | Channel | Title | Video ID | Views | Length | Highest peak |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | MSA | No one has seen my real face | zyNUr4LWfoc | 75.7M | 19:21 | 82%, kiss tension |
| L2 | Dhar Mann | Girl WON'T SHOW FACE In SCHOOL | jcjmuNQ02vE | 45.7M | 15:17 | 95%, bully exposed |
| L3 | Dhar Mann | Mean Girl Humiliates BALD GIRL | bk3L1zk14c4 | 39.5M | 8:50 | 77%, reason revealed |
| L4 | MSA | My Brothers won't let me date until 18! | JNb_qfFYPk4 | 38.2M | 10:56 | 75%, she faints |
| L5 | Dhar Mann | 15-Year-Old BILLIONAIRE Gets BULLIED In School | GHqwK-_osLs | 36.2M | 15:14 | 28% and 54%, wealth shown / parents confronted |
| L6 | MSA | My Best Friend Found Out I'm A Girl | 1sPxtNejKLE | 21.2M | 14:13 | 63%, twin revealed |
| L7 | Paradigm Showdown | Bully Doesn't Know Nerd Is A Karate Kid | vdj710baYDM | 13.7M | 17:22 | 86%, final showdown |
| L8 | Dhar Mann | Cheerleader WEARS MASK To Hide Identity | omRUZSAf3Z4 | 11.4M | 17:39 | 96%, family payoff |
| L9 | Dhar Mann | Girl SHAMED For Being POOR In School | MbqJ_VM0c8Q | 5.8M | 18:39 | 96%, mother's help revealed |
| L10 | MSA | I made the 3 school billionaire heartthrobs fight over me | V_VUDJ3DW74 | 58.7M | 15:52 | 70%, bare face praised |

Watch URL: `https://www.youtube.com/watch?v=<video id>`. Per-video heat curves (100 buckets) and tagged peaks are in `library.json`.

Excluded on purpose:
- Bookside High E02 (JVIHYXApLiM): its storyline centres on bullying that points a teen toward suicide. Not used as evidence.
- Three older Dhar Mann videos (ULHcoVg_FEc, kpZ4kUV0284, M3fEMJN462M): YouTube shows no Most Replayed graph on them. Older Dhar Mann videos in general lack it.
- Kristino Olsen videos: non-English, one with unsuitable content.

How to read a curve: 100 = the most replayed moment of that video. Values at about 10 are the floor ("no replay above baseline"), not zero attention. Ignore the first three buckets (opening spike).

---

## 2. What the library shows (computed)

### Where attention sits across an episode
Average replay by decile of runtime (each video normalised to its own peak, opening spike removed):

| 0-10% | 10-20 | 20-30 | 30-40 | 40-50 | 50-60 | 60-70 | 70-80 | 80-90 | 90-100 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 30 | 25 | 22 | 22 | 26 | 26 | 27 | 29 | 34 | 37 |

- The curve dips in the 20-40% range and rises toward the end. **Expected attention is lowest in the middle-early stretch and highest in the last 20%.**
- 43 peaks were tagged. By 20% band of runtime: 4, 5, 8, 12 and 14. So **26 of 43 peaks (60%) fall in the last 40%**.
- The highest peak is in the last 20% of runtime in **5 of 10** videos (L1, L2, L7, L8, L9).
- 9 of 10 videos open with a spike (L7 is the exception: it has none and builds to a showdown).
- In **9 of 10** videos, at least half of the 3-30% stretch sits at the floor. In **6 of 10** there is a run of 15+ buckets at the floor (L2, L3, L4, L5, L6, L7).
- L10 is the exception on early flatness: it keeps replay at 30-50 through the first 20%. Its early beats mix a humiliating insult with romance banter and a second suitor.

### Peak types, ranked by average replay height
| Tag | Peaks | Videos | Average height | Meaning |
| --- | --- | --- | --- | --- |
| physical_confrontation | 3 | 2 | 72 | A fight or showdown |
| payoff_comeuppance | 2 | 2 | 72 | Antagonist faces consequences |
| low_point | 1 | 1 | 69 | Protagonist at the bottom, wants to quit |
| health_crisis | 1 | 1 | 58 | Illness event |
| scheme_plan | 2 | 1 | 56 | Protagonist sets a trick |
| reveal | 7 | 6 | 53 | A hidden fact comes out |
| payoff_win | 2 | 2 | 49 | Protagonist wins |
| moral_resolution | 6 | 5 | 45 | Apology, reconciliation, lesson stated aloud |
| emotional_confrontation | 3 | 1 | 44 | Direct statement of hurt or want |
| humiliation | 5 | 4 | 40 | Public embarrassment |
| relationship_beat | 8 | 4 | 39 | Crush, closeness, tension, kiss, return |
| inciting_stakes | 1 | 1 | 36 | Event that creates the stakes |
| emotional_moment | 1 | 1 | 32 | Emotional scene with no confrontation |

Reveals and moral resolutions are by far the most common late peaks: all 7 payoff or comeuppance peaks and 5 of 6 moral resolutions are in the last 20-40% of runtime. Humiliation is the one conflict type that appears early (2 of 5 humiliation peaks are in the first 20%) and loses its pull when repeated.

**Sample-size warning:** 10 videos, 43 peaks, mostly Dhar Mann and MSA. Heights of single-peak tags (low_point, health_crisis, scheme_plan, inciting_stakes) are one data point and must not be treated as rules.

---

## 3. Patterns (counts computed by code from `library.json`)

| ID | Pattern | Rule | Videos |
| --- | --- | --- | --- |
| PAT-01 | Late payoff | A payoff, reveal or moral resolution peak at 80% or later | 8 of 10 (L1, L2, L3, L4, L6, L7, L8, L9) |
| PAT-02 | Mid-story reveal | A reveal peak between 20% and 80% | 5 of 10 (L3, L5, L6, L9, L10) |
| PAT-03 | Relationship beat | At least one crush, closeness, tension or return beat | 4 of 10 (L1, L4, L9, L10) |
| PAT-04 | Emotional statement | A direct emotional confrontation or a held emotional moment | 2 of 10 (L5, L8) |
| PAT-05 | Conflict peak | A humiliation or physical confrontation peak | 5 of 10 (L2, L6, L7, L8, L10) |
| PAT-06 | Early stakes | A peak between 5% and 20% | 2 of 10 (L6, L10) |
| PAT-07 | Mid crisis | A health crisis or low point at 60-80% | 2 of 10 (L4, L7) |
| DZ-A | Early sag | Half or more of the 3-30% stretch at the floor | 9 of 10 |
| DZ-B | Long flat run | 15+ buckets in a row at the floor | 6 of 10 |

Pattern confidence labels for the UI:
- PAT-01 (8 of 10): "strong early evidence"
- PAT-02, PAT-03, PAT-05 (4-5 of 10): "moderate evidence"
- PAT-04, PAT-06, PAT-07 (2 of 10): "weak evidence, use as a suggestion only"
- DZ-A and DZ-B are descriptive. They describe where replay is low, not proof that viewers left.

Show counts as "n of 10 library videos". Never let the model write the number.

---

## 4. Position-aware expectations

Score beats against where they sit in the episode, not against a flat bar. Use the library baseline (average replay by decile) to set the expected level:

| Position | Expected | Scorer rule |
| --- | --- | --- |
| 0-10% | High (opening spike, then fast decay) | The first 3 seconds need a hook. A weak opener is the biggest early risk. |
| 10-40% | Lowest | A sag here is normal. Flag it only if there is also no conflict, no question and no stakes. Do not flag every low beat. |
| 40-80% | Rising | Needs at least one reveal, confrontation or relationship beat. |
| 80-100% | Highest | Needs a payoff, reveal or moral resolution. A missing late payoff is the most serious structural gap in the library data (8 of 10 have one). |

Position multiplier on a beat's expected score: 0-10% x1.10, 10-40% x0.95, 40-80% x1.00, 80-100% x1.10. Apply it when deciding whether a beat is a drop-off (section 7), not to the 0-100 dimension scores themselves.

---

## 5. Six dimensions: rubric with library evidence

Score each beat 0-100 on every dimension. Use the anchors. Round to the nearest 5. Each score needs a one-line reason.

### 5.1 Hook (first 3 seconds, and each beat's opening line)
- **90-100:** A concrete problem, shock or unanswered question inside the first 3 seconds. Library evidence: L10 opens on a public insult with romance banter and sustains replay of 30-50 through the first 20%; L5's first peak is a humiliation at about 0:15.
- **70-89:** A clear character and want, but no immediate problem.
- **40-69:** Setup or greeting.
- **0-39:** Scene-setting, weather, walking, exposition.
- Rule: if the first beat is exposition, cap Hook at 55. 9 of 10 library videos have an opening spike followed by a trough, so a flat opener has nothing to catch the drop.
- Hook is scored fully only for beats starting before 3 seconds. Later beats use the Hook score of their opening line at a reduced weight.

### 5.2 Conflict
- **90-100:** Direct opposition with stakes in the same beat: a physical or verbal showdown, a bully exposed, a public humiliation with something to lose. Library evidence: physical confrontation (average height 72) and comeuppance (72) are the tallest peaks.
- **70-89:** Clear tension, stakes implied.
- **40-69:** Friction without stakes.
- **0-39:** Agreement, small talk.
- Repeat rule: if the previous beat had the same conflict type and adds no new fact, cap Conflict at 55. Library evidence: L5 and L3 show the longest low stretches after the first humiliation; humiliation averages only 40 per peak.

### 5.3 Curiosity
- **90-100:** A specific open question is planted and the viewer wants it answered ("why does she hide her face?", "who is she really?"). A reveal that also opens a new question scores here.
- **70-89:** A question exists but is vague.
- **40-69:** Nothing hidden.
- **0-39:** Everything is explained.
- Library evidence: reveals are the most common peak (7 peaks, 6 of 10 videos, average height 53). Two shapes work: a mid-story reveal (PAT-02, 5 of 10) and a final reveal (L9's highest peak at 96%).

### 5.4 Emotion
- **90-100:** A character states a want or a hurt directly to the person responsible, and the beat gives it room (a reaction, silence, music). Library evidence: L5's confrontation with parents is its joint-highest peak (68).
- **70-89:** Strong emotion shown but not addressed to anyone.
- **40-69:** Emotion described, not felt.
- **0-39:** Neutral.
- Moral or apology beats (average height 45) score 70-85 only when they follow a real conflict. A stated moral with no conflict before it scores 40-55.
- Relationship beats (crush, closeness, tension, return) average 39 per peak. They sustain interest but rarely carry the biggest peaks, except the kiss-tension beat in L1.
- Evidence is thin for emotional_confrontation (one video), so treat 90+ as a ceiling, not a rule.

### 5.5 Pace
- **90-100:** Every line changes the situation; beat length fits its content.
- **70-89:** Mostly tight, one filler line.
- **40-69:** Padding or repeated lines.
- **0-39:** A long stretch where nothing changes.
- Library evidence: 6 of 10 videos have a run of 15%+ of runtime at the floor (L3's run is 61%). In a 90-second script, 15% is about 13 seconds. Penalise 13+ seconds with no new fact, reaction or question.

### 5.6 Clarity
- **90-100:** Who, what they want and what blocks them are obvious without prior knowledge.
- **70-89:** One of the three is vague.
- **40-69:** Two are vague, or more than three named characters in one beat.
- **0-39:** Confusing.
- Library evidence is indirect: the reveal and moral-resolution peaks work because the viewer already knows who is who. A reveal in a script with an unclear cast scores low on Clarity even if it scores high on Curiosity.

---

## 6. Weights and beat score

Beat score = weighted mean of the six dimensions. Weights are a design choice informed by where the library's peaks sit. They are not a fitted model. Say so in the submission note.

| Dimension | Weight (beat starting before 3 s) | Weight (beat at 3 s to 80% of runtime) | Weight (beat in last 20%) |
| --- | --- | --- | --- |
| Hook | 0.30 | 0.05 | 0.00 |
| Conflict | 0.20 | 0.25 | 0.20 |
| Curiosity | 0.20 | 0.25 | 0.30 |
| Emotion | 0.15 | 0.20 | 0.25 |
| Pace | 0.10 | 0.15 | 0.10 |
| Clarity | 0.05 | 0.10 | 0.15 |

All columns sum to 1.0. Last-20% weights shift toward Curiosity, Emotion and Clarity because 60% of tagged peaks sit in the last 40% and 8 of 10 videos end on a reveal, payoff or moral resolution.

Peak-type bonus (optional, applied after weighting, capped at +10): add points when a beat matches a high-replay tag in the library:
- physical_confrontation, payoff_comeuppance: up to +10
- reveal tied to conflict: up to +8
- payoff_win, moral_resolution after real conflict: up to +6
- humiliation, relationship_beat: up to +4

---

## 7. Drop-offs, Retention, Hook, Cliffhanger

### Drop-off
A beat is a drop-off if any of these holds:
1. Beat score x position multiplier is below 50.
2. Beat score is at least 15 points below the mean of the previous two beats.
3. It matches a dead zone: no new fact, no reveal, no conflict, no question and no reaction for 15% of runtime or more (DZ-B), or an exposition-only opening past the first 10% of runtime (DZ-A).
4. The beat is in the last 20% and there is no payoff, reveal or moral resolution anywhere in the last 20%.

Each drop-off shows the time range, beat number, the dead-zone or pattern that matched, and one concrete fix.

### Retention Score (0-100)
Time-weighted mean of beat scores, minus 4 for each drop-off, floored at 0.

### Hook Score
Hook dimension of the beat covering 0-3 seconds, using the first-beat weights.

### Cliffhanger Score
Final beat: (Curiosity + Conflict) / 2, minus 15 if it resolves the main open question with no new question, plus 5 if it ends on a separation or an unanswered return. Note: the library shows a late payoff, not a cliffhanger (8 of 10 videos end with a payoff or resolution). So for long-form-style resolution, do not penalise a satisfying payoff. For series use, the cliffhanger rule applies to the episode's final beat.

### Thresholds
80 and above is strong, 60-79 workable, below 60 at risk. Always labelled as estimates.

---

## 8. Reasons (every score needs one)

Templates, filled by the model with beat-specific detail, under 25 words, naming one concrete change:
- Weak opener: "The first 3 seconds are setup. In L5 and L10 the first beat is a conflict. Open on the moment."
- Early sag: "Beats 2-4 explain her background with no one pushing back. 9 of 10 library videos sag early, so add a question or a stake here."
- Repeated conflict: "Beat 3 repeats the insult from beat 2. Replace it with a reaction or a hint."
- Missing late payoff: "Nothing pays off in the final 20%. 8 of 10 library videos end on a reveal, payoff or moral beat."
- Reveal with no setup: "The reveal in beat 6 has no earlier hint. Plant the question around 40% so the reveal has something to answer."
- Flat run: "About 15 seconds pass with no new fact or reaction. Cut a line or add a beat."
- Strong beat: "Public confrontation with something to lose. Matches the highest-replay peak types."

---

## 9. Fix loop (Level 3)

1. Select drop-off beats, at most 3 per run.
2. Rewrite each with these rules: original dialogue and scenes (no copying from library videos), same characters, language and register, add exactly one of: a new fact, a reaction beat, a direct confrontation line, an open question, or a payoff.
3. Re-score the full script with the same scorer.
4. Show before and after: both curves, Retention change, and per-beat change.
5. If Retention does not rise, show that and say so.
6. Safety pass on every rewrite: no harmful stereotypes, no explicit content, no glorified violence, and no self-harm storylines. Keep any bullying plot non-graphic and age-appropriate.

Fix recipes:
- DZ-A or exposition opener: start on the conflict and fold the background into dialogue.
- Repeated conflict: replace the repeat with a reaction or a hint.
- DZ-B flat run: cut 20-30% of the beat or add a question.
- Missing late payoff: add a payoff, reveal or moral beat in the last 20% that answers an earlier question.
- Reveal with no setup: add an earlier hint at about 40%.

---

## 10. Beat features (for the scorer and the rule-based fallback)

| Feature | Detect when |
| --- | --- |
| conflict_marker | Accusation, insult, threat, refusal, public embarrassment, physical block |
| question_open | A question is raised and unanswered, or a secret is hinted |
| reveal | A hidden fact about identity, wealth, relationship or reason comes out |
| exposition | Background explained with no opposing character |
| confrontation | A character states a want or hurt to the person responsible |
| relationship_event | Crush, closeness, tension, separation or return |
| payoff | Antagonist faces consequences or the protagonist wins |
| moral_resolution | Apology, reconciliation or a stated lesson after conflict |
| repeat | Same conflict type as the previous beat, nothing new |
| reaction | A look, silence or response that gives an emotion room |

Fallback scoring (no API):
- Conflict: 85 if conflict_marker, 60 if friction, 35 otherwise; minus 30 if repeat.
- Curiosity: 85 if question_open, 80 if reveal that opens a new question, 45 otherwise.
- Emotion: 85 if confrontation, 75 if moral_resolution after conflict, 65 if reaction, 45 otherwise.
- Pace: 85 minus 3 per word above 45 in the beat's dialogue; minus 25 if exposition.
- Clarity: 80 minus 10 per named character beyond three in a beat.
- Hook (first beat): 85 if conflict in the first sentence, else 50.
- In the last 20%: add 10 to Curiosity or Emotion if payoff, reveal or moral_resolution.

---

## 11. LLM output schema (strict JSON)

```json
{
  "beats": [{
    "id": 1, "start_sec": 0, "end_sec": 6, "pos_pct": 0,
    "text": "...",
    "features": ["conflict_marker", "question_open"],
    "scores": {"hook": 85, "conflict": 90, "curiosity": 80, "emotion": 60, "pace": 80, "clarity": 85},
    "beat_score": 81,
    "patterns": ["PAT-05"],
    "dead_zone": null,
    "reason": "Opens on a public insult with an open question."
  }],
  "drop_offs": [{"beat_id": 3, "reason": "...", "dead_zone": "DZ-B", "fix": "..."}],
  "scores": {"retention": 0, "hook": 0, "cliffhanger": 0},
  "disclaimer": "Attention scores are AI estimates, not real audience data for this script."
}
```

Rules for the model:
- Cite only pattern IDs listed in section 3.
- Never state a count. Code adds counts from `library.json`.
- Library links and timestamps come from code, not the model. Timestamp = video length x peak position.
- If a dimension cannot be judged, score 50 and say so.

---

## 12. Limits to state in the submission note

- **Proxy gap:** the library is long-form (9 to 19 minutes) while target scripts are 1 to 2 minutes. Patterns are applied by relative position, not seconds.
- **Small sample:** 10 videos and 43 peaks, mostly from three channels. Patterns with 4 or fewer videos are suggestions.
- **Replay is not exit:** Most Replayed shows what viewers rewatch, not where they leave. Drop-offs are inferred from low-replay stretches and labelled as predictions.
- **Floor effect:** values near 10 mean "no replay above baseline", not zero attention.
- **Format difference:** Dhar Mann and MSA episodes are built around a moral payoff. Short micro-dramas often end on a cliffhanger instead. The late-payoff rule may not carry over to cliffhanger-ending formats.
- **Privacy:** no commenter names or personal data are stored. The library holds video-level stats and peak positions only.

---

## 13. Drop-off analysis (English library, added v2.1)

Method (same as the Telugu addendum): a floor zone is a run of 5+ buckets (5%+ of runtime) at the replay floor (heat 12 or below), ignoring the first 3 buckets. A cliff is a peak that falls 40+ points within 3 buckets. Dialogue read at each zone from the transcripts. Most Replayed shows rewatching, not leaving; a floor zone means nobody went back to that stretch, our public proxy for low attention.

### Computed (from library.json)
- Mean share of runtime at the floor: 57%. Range 35% (L7) to 80% (L3).
- 9 of 10 videos spend 40%+ of the 30-70% stretch at the floor. Only L7 does not (22%).
- Last-decile mean replay: 13-48; 8 of 10 are 21 or below. Endings are rewatched only when the last beat is a strong reveal (L2 48, L9 41, L7 34).
- Cliffs after a peak: L5 (two, at 28% and 54%), L7 (five), L10 (three), L1, L2, L4, L8, L9 (one each); L3 and L6 have none (no sharp peak to fall from).

### Floor zones and what is on screen

| Video | Floor zones (% of runtime) | What is happening there |
|---|---|---|
| L1 No one has seen my real face | 18-24, 36-41, 61-67 | New-school arrival scenes, a side character's prank backstory, a quiet date/stroll with no new fact |
| L2 Girl WON'T SHOW FACE | 20-35, 64-69 | Voiceover diary entries and background explanation of why she hides her face |
| L3 Bald Girl | **13-73** | A 60% run of repeated humiliation (taunts, "show your friends") with no change in the situation |
| L4 Brothers won't let me date | 14-22, 26-32, 38-44, 48-52, 55-73 | Backstory of the narrator's past and the beauty-pageant pressure; a repeated locker/necklace accusation scene |
| L5 15-Year-Old Billionaire | 11-27, 42-52, 81-85 | Fake-poor home routine (asking for a school lunch, chauffeur), fitting scenes and party planning |
| L6 Best Friend Found Out I'm A Girl | 11-22, 25-30, 32-41, 44-55, 72-78, 80-95 | Setup of dad's job loss, sneaking into the office, a long closing apology/confession tail (15% of runtime) |
| L7 Karate Kid | 3-17, 28-33 | Training-class instruction ("get up... learn hand to hand combat") with no conflict turn |
| L8 Cheerleader Mask | 9-21, 24-33, 36-46, 65-77, 89-93 | Asking parents for a skirt, shop encounter, creative-writing assignment, repeated "work hard" pep talks |
| L9 Shamed For Being Poor | 9-22, 26-37, 44-52, 58-66 | Parents' money-worry dinner talk, settlement-money phone calls, "show and tell" about a parent |
| L10 Three billionaire heartthrobs | 21-31, 34-41, 54-66 | Gossip and bet setup, dinner-table comedy, relationship small talk |

### Drop-off patterns (confirm and extend DZ-A / DZ-B)
- **DD-01 Backstory/voiceover explanation** (L1, L2, L4, L6): the narrator explains the past instead of showing a new event. Strongest in the first 35%. (Extends DZ-A.)
- **DD-02 Repeated humiliation or accusation** (L3, L4, L8): same conflict restated with nothing changing. L3 sits at the floor for 60% of runtime. (Extends DZ-B.)
- **DD-03 Domestic / money-worry talk** (L5, L9, L6): parents discussing finances or logistics with no conflict for the main character. New.
- **DD-04 Training / instruction scenes** (L7, L8): a coach or teacher explains while no one is challenged. New.
- **DD-05 Long closing tail** (L6 80-95%): a confession or apology that runs 10-15% of runtime after the real payoff. L2/L9/L7, whose last decile is still watched, instead end on a fresh reveal. New.
- **DD-06 Post-peak cliff** (L5, L7, L10): a peak followed by a flat low-stakes beat. The next beat after a peak must open a new question.

### Rubric updates (English)

1. **Drop-off rule 5 (new):** flag a beat that matches DD-01 to DD-05 when its score is 10+ below the running mean, even if the absolute score is above 50. This catches mid-score filler, which the 9-of-10 mid-sag finding says is normal and therefore the main place to improve.
2. **Rule 3 refinement:** threshold for DZ-B is now "no new fact, reveal, conflict turn or reaction for 10% of runtime", not 15%, since floor runs of 5-10% already show loss of attention in 8 of 10 videos.
3. **Rule 4 refinement:** a long closing tail (DD-05) after the payoff counts as a drop-off even if a payoff exists in the last 20%.
4. **Cliff rule (new):** after the highest-scoring beat, the next beat must raise Curiosity or Conflict above 40; otherwise flag it (DD-06).
5. **Retention penalty:** keep -4 per drop-off, but cap total penalty at 20 so a long flat script isn't zeroed.
6. **Reason templates:** name the pattern ("DD-02 repeated humiliation: same taunt for 40% of runtime"), cite the library video and its floor range, and give the fix.
7. **Fix recipes (add):** DD-01 turn the explanation into a scene or a message the character receives; DD-02 change the stakes with a new witness, object or consequence; DD-03 cut it, or let the child overhear it and react; DD-04 add an interruption or a challenge mid-lesson; DD-05 end on the payoff line or a last-line reveal; DD-06 end the peak on an unanswered question.

### Limits
- Counts are from 10 videos; patterns DD-03 and DD-04 appear in 2-3 each (moderate/weak evidence).
- Floor = no rewatch, not exit. A viewer can watch a floor stretch once and be fine.
- Dialogue read from auto-captions, sampled across each zone, not frame-by-frame.
