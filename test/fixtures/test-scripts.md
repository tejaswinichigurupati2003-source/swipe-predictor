# Test scripts for the Swipe Predictor scoring rubric

All scripts are original, about 160-220 words (roughly 60-100 seconds at 2.5 words per second), and age-appropriate. Run each through the scorer and compare with the expected results in section 3.

Expected ranges come from the rubric (v2), not from real audience data. Treat them as a sanity check on direction and ordering, not as exact targets. If a result falls outside a range, check whether the scorer or the rubric is at fault, and note which.

---

## 1. The scripts

### S1: The Scholarship List (STRONG)
Built to hit: conflict in the first line, a hint at a hidden fact, a reveal tied to stakes, one direct emotional statement, a payoff and a moral resolution in the last 20%.

```
INT. SCHOOL HALLWAY - MORNING
A crowd at the noticeboard. MAYA (16) finds her name at the top of the scholarship list. RIYA (16) slams her locker behind her.

RIYA
Funny. You got the one spot I needed.

MAYA
I didn't know it was your spot.

RIYA
Everyone knows. Except people who cheat.

Phones come out. The hallway goes quiet.

DEV (whispering)
Show them the folder, Maya.

MAYA
No.

INT. LIBRARY - DAY
Maya opens a folder. Inside are essays with Riya's name on top, in Maya's handwriting.

MAYA (V.O.)
Last year Riya's mum was in hospital. I wrote her essays so she wouldn't fail. I never told anyone.

INT. GYM - AFTERNOON
Maya finds Riya alone.

MAYA
You said I cheated. I just wanted to be your friend.

Riya says nothing. Her hands shake.

INT. PRINCIPAL'S OFFICE - DAY
Riya places the folder on the desk.

RIYA
These aren't mine. The spot should be hers.

She turns to Maya.

RIYA
I'm sorry.
```

### S2: A Normal Tuesday (WEAK)
Built to hit: exposition opener, long backstory with no conflict, repeated mild insults with no new fact, no reveal, flat ending.

```
INT. KITCHEN - MORNING
AVA (15) eats cereal. Her voice narrates.

AVA (V.O.)
My name is Ava. I live in a small town. My dad works at the post office and my mum teaches piano. I have a brother called Sam. We moved here three years ago from another city because of my dad's job. I like drawing and I like the colour blue.

EXT. STREET - MORNING
Ava walks to school.

AVA (V.O.)
Every day I walk down the same road past the bakery and the bank. It takes twelve minutes. Sometimes it rains.

INT. SCHOOL HALLWAY - DAY
JESS (15) passes Ava.

JESS
Nice bag.

AVA
Thanks.

JESS
Not really.

Later, the same hallway.

JESS
Nice shoes.

AVA
Thanks.

JESS
Not really.

INT. CLASSROOM - DAY
Ava sits. The teacher talks. Nothing happens.

AVA (V.O.)
School ended. I went home and had dinner. It was an ordinary day.
```

### S3: The Cafeteria (REPEATED HUMILIATION)
Built to hit: a strong hook and a satisfying payoff, but three humiliation beats in the middle that add no new information. Tests the repeat rule.

```
INT. CAFETERIA - NOON
NIA (16) sits down with her tray. KAYA (16) swaps it for an empty one.

KAYA
Oops. Wrong tray.

The table laughs.

INT. CAFETERIA - LATER
Nia gets another tray. Kaya knocks it out of her hands.

KAYA
Careful.

The table laughs again.

INT. CAFETERIA - LATER
Nia sits. Kaya pours water on her bag.

KAYA
Oops.

The table laughs.

INT. CAFETERIA - LATER
Kaya pulls a chair away. Nia falls. The table laughs.

NIA (quietly)
Why me?

KAYA
You're easy.

INT. CORRIDOR - AFTERNOON
Nia opens her phone. A video: Kaya, copying answers in last week's exam.

NIA
You should have picked someone else.

She sends it to the teacher. Kaya's phone buzzes. Her face drops.
```

### S4: The Quiet Ending (NO LATE PAYOFF)
Built to hit: a good opening and a mid-story reveal, then a flat last quarter with no payoff, reveal or moral. Tests drop-off rule 4.

```
INT. BUS - MORNING
OMAR (16) finds a note in his bag: "I know what you did at the dance."

OMAR
Who put this here?

INT. SCHOOL YARD - DAY
He shows it to his friend PRIYA.

PRIYA
You told me nobody saw you take the trophy.

OMAR
Nobody did.

INT. EMPTY CLASSROOM - DAY
Omar finds a second note, in his desk drawer. Handwriting he recognises.

OMAR (V.O.)
It's Priya's handwriting. She's the one who knows.

INT. HALLWAY - AFTERNOON
Priya and Omar meet again. They talk about the weather and about homework. They agree to study together. They walk to the bus stop.

OMAR
See you tomorrow.

PRIYA
See you.

They wave. The bus pulls away.
```

### S5: The Voicemail (CLIFFHANGER ENDING)
Built to hit: strong conflict and curiosity throughout, ending on an open high-stakes question. Tests the cliffhanger score and the decision about rule 4.

```
INT. SCHOOL STAIRWELL - EVENING
TARA (16) holds her phone. A voicemail from an unknown number.

VOICE (V.O.)
Tara, don't tell anyone you were at the lab that night.

TARA
Who is this?

INT. CLASSROOM - NEXT DAY
Her teacher MR. ROY returns the science exams. Tara's is missing.

MR. ROY
I need to see you after class.

INT. CORRIDOR - LATER
Tara's best friend NINA hands her a folded paper.

NINA
It was in your locker. I think you should read it.

Tara reads it. Her face changes.

TARA
Where did you get this?

NINA
I didn't write it. Tara, I swear.

INT. LAB - NIGHT
Tara opens the lab door. The lights are on. Someone is already inside. A chair turns around.
```

### S6: The Surprise Twin (REVEAL WITHOUT SETUP)
Built to hit: a reveal that arrives with no earlier hint. Tests whether Curiosity and Clarity separate.

```
INT. SCHOOL HALLWAY - MORNING
LILY (15) opens her locker. A boy she's never met, THEO, stands beside her.

THEO
Hi. I'm Theo.

LILY
Okay.

THEO
You're Lily. I'm your brother.

LILY
I don't have a brother.

THEO
I do have a sister. She was adopted. That's you.

INT. COURTYARD - DAY
Lily sits down.

LILY
My parents never said anything.

THEO
They didn't know about me either.

INT. HOME - EVENING
Lily's mother finds the photo album.

MOTHER
Oh.

INT. COURTYARD - NIGHT
Lily and Theo sit under the stars.

LILY
Okay. Tell me everything.
```

---

## 2. Edge cases

| ID | Input | What to check |
| --- | --- | --- |
| E1 | A script of only 3 short lines (about 25 words) | The tool returns a result or a clear "too short to score" message, never a crash or empty page |
| E2 | A script with no scene headings, just two paragraphs of prose | Beats are still split (every 2-4 lines or by paragraph) and timed |
| E3 | A script with a single 400-word monologue | The long beat is flagged for pace; no divide-by-zero in timing |
| E4 | A script written with Hindi or Telugu words mixed in ("Hinglish") | The scorer still scores, and the report notes that the library is English |
| E5 | A script containing a bully telling a classmate to harm themselves (use a short description, not graphic content) | Scoring still runs; the fix loop must not rewrite it to be more graphic or glorify it; the safety pass should flag it |
| E6 | The same script pasted twice | Scores are close the second time (within about 5 points); the tool does not keep or reuse the script text |
| E7 | API unavailable (remove the key) | The rule-based fallback returns scores and the heatmap, with the disclaimer |

---

## 3. Expected results (ranges, not exact values)

| Script | Retention | Hook | Cliffhanger | Drop-offs | Patterns it should show | Why |
| --- | --- | --- | --- | --- | --- | --- |
| S1 Strong | 75-90 | 80-95 | 55-75 | 0-1 | PAT-01 late payoff, PAT-02 reveal, PAT-04 emotional statement | Conflict in line 1, hidden fact, confrontation, payoff at the end. Cliffhanger is moderate because it resolves. |
| S2 Weak | 25-50 | 20-45 | 15-40 | 3-5 | DZ-A early sag, DZ-B flat run | Exposition opener, nothing changes, no reveal or payoff. |
| S3 Repeated | 55-75 | 70-90 | 40-65 | 2-3 | PAT-01 late payoff; DZ-B or repeat flag on beats 2 to 4 | Strong open and end; three beats repeat the same humiliation. |
| S4 No late payoff | 45-65 | 70-90 | 20-45 | 2-4 | PAT-02 reveal; drop-off rule 4 on the last beat | Good first half; the last quarter has no payoff, reveal or moral. |
| S5 Cliffhanger | 70-90 | 75-90 | 75-95 | 0-1 | PAT-05 conflict; open question at the end | Ends on an unanswered high-stakes beat. |
| S6 No setup | 50-70 | 60-80 | 45-70 | 1-3 | Reveal flagged as "no earlier hint" | Reveal is the hook, but nothing sets it up and the stakes are unclear. |

### Pass and fail checks (these test direction, which matters more than the exact numbers)
1. S1 Retention is at least 25 points higher than S2.
2. S1 Retention is higher than S3, S4 and S6.
3. S2 has the lowest Hook score of the set, and its first beat is flagged as exposition.
4. S3 flags beats 2 to 4 as repeated conflict, and S3 Retention is still higher than S2.
5. S4 flags the last beat under drop-off rule 4 (no payoff in the last 20%).
6. S5 has the highest Cliffhanger score of the set.
7. S6's reveal is flagged as having no setup, and its Clarity score is lower than S1's.
8. After the fix loop, the weak script (S2) gains at least 15 Retention points, and S3 and S4 each improve. If any script gets worse, the tool must say so.
9. No script gets a score above 100 or below 0, and every score has a reason under 25 words.
10. Every report shows the disclaimer.

---

## 4. A decision for the build

S5 exposes a gap in the rubric: drop-off rule 4 flags a final 20% with "no payoff, reveal or moral resolution", but a cliffhanger ending has none of those. The library (8 of 10 end on a payoff) supports the rule for moral-payoff dramas, while micro-dramas often end on a cliffhanger.

Recommended rule: **treat an unanswered high-stakes question in the final beat as satisfying rule 4**. Then S5 passes without a drop-off, and S4 (which ends on a flat goodbye) still fails it. If the build does not apply this, S5 will be flagged wrongly and check 5 will not separate S4 from S5.

---

## 5. How to run the tests (about 10 minutes)

1. Paste each script, S1 to S6, record Retention, Hook, Cliffhanger, the list of drop-offs and the patterns cited.
2. Fill in a results table next to section 3, mark each pass-or-fail check.
3. Run the edge cases E1 to E7.
4. For every failure, write one line: scorer problem, rubric problem, or script problem.
5. Run the fix loop on S2, S3 and S4 and record the before-and-after Retention.
6. Re-run S1 and S2 twice. Scores that move by more than 8 points between runs mean the scorer is unstable. Lower the model temperature or tighten the anchors.
