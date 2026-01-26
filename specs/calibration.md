## Calibration Spec (Comprehension-Based)

Status: Deferred for v1. This spec will be rethought. Any existing implementation
should be removed from the v1 scope.

This calibration flow determines a comfortable WPM using a short comprehension
test. It is part of onboarding and should be fully local (no network calls).

### Goals
- Measure comprehension at a given WPM.
- Adjust WPM based on accuracy.
- Confirm the adjustment with a short re-test.

### Entry/Exit
- Entry: After interactive onboarding, or via a manual "Calibrate" action.
- Exit: On completion (two stages) or user skip.
- Skipping keeps the current WPM and marks calibration as skipped.

### Reading Interaction
- Uses the same press-to-play behavior as the main reader.
- The passage must be read to the end to unlock the questions.
- Releasing pauses; pressing resumes from the current word.

### Calibration Passage (Origins of Reading)
Title: "How Reading Began"

Text:
Reading did not arrive as a single invention. It grew from the older need to
count, record, and remember. Long before alphabetic letters, people pressed
marks into clay or tied knots into cords to track grain, trade, and time. Those
marks were not sentences, but they created a habit: signs could stand in for
things and ideas.

In early cities, temple scribes began to draw pictures for common objects. A
picture of a fish meant a fish, a picture of a jar meant a jar. Over time, the
pictures simplified. The shapes became quicker to write and easier to repeat.
When those symbols were used for their sounds instead of their pictures, true
reading began to form.

The alphabet was a powerful shortcut. It broke language into a small set of
repeatable sounds, which meant anyone could learn to read without memorizing
thousands of symbols. This made literacy portable. Messages could travel, laws
could be copied, and stories could outlive the storyteller.

Reading still changes how humans think. It trains attention, memory, and the
ability to imagine the mind of another person. That is why reading is not only
a tool for information, but also a technology for empathy.

### Question Format
- Multiple choice (A/B/C/D), single correct answer.
- Stage 1: 4 questions (Q1–Q4).
- Stage 2: 4 questions (Q5–Q8).

### Questions (Stage 1)
Q1. What did early people use marks or knots for?
A) Decorating clothing
B) Tracking grain, trade, and time
C) Mapping the stars
D) Recording songs
Correct: B

Q2. What changed when symbols began to represent sounds?
A) Reading began to form
B) Writing became slower
C) Pictures became more detailed
D) Knots replaced clay
Correct: A

Q3. Why was the alphabet a powerful shortcut?
A) It used pictures for every word
B) It required thousands of symbols
C) It reduced language to repeatable sounds
D) It eliminated the need for memory
Correct: C

Q4. What does reading train besides attention?
A) Strength and speed
B) Memory and empathy
C) Vision and hearing
D) Painting and drawing
Correct: B

### Questions (Stage 2)
Q5. What came before alphabetic letters?
A) Printed books
B) Clay marks and knotted cords
C) Digital text
D) Spoken poetry
Correct: B

Q6. Why did simplified symbols help reading evolve?
A) They were easier to write and repeat
B) They were more artistic
C) They were larger
D) They were louder
Correct: A

Q7. What did literacy make portable?
A) Food and water
B) Buildings and roads
C) Messages, laws, and stories
D) Coins and tools
Correct: C

Q8. What is reading described as beyond information?
A) A sport
B) A technology for empathy
C) A puzzle
D) A game
Correct: B

### Scoring and WPM Adjustment
- Stage 1 uses the current preferred WPM (or DEFAULT_WPM if unset).
- Accuracy = correct answers / 4.
- Stage 1 adjustment:
  - >= 80%: increase WPM by 10%
  - 60–79%: keep WPM unchanged
  - < 60%: decrease WPM by 10%
- Stage 2 uses the adjusted WPM.
- Stage 2 confirmation:
  - >= 80%: accept adjusted WPM as final
  - < 80%: apply the same +/-10% adjustment once more and accept
- Clamp final WPM to MIN_WPM/MAX_WPM.

### Data Storage
Persist calibration results locally:
- `calibration`: {
    baselineWpm,
    stage1Accuracy,
    stage2Accuracy,
    finalWpm,
    completedAt,
    passageId: "origins-of-reading-v1",
    questionSetVersion: "v1",
    skipped: boolean
  }
- Update preferences WPM to `finalWpm` on completion.

### UI Requirements
- Show passage title and stage indicator (Stage 1 / Stage 2).
- Disable question view until the user reaches the end of the passage.
- Provide a clear "Skip calibration" action.
- Show results and the final WPM before finishing.
