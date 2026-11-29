# Answer Evaluation and Scoring

Status: **implemented 2026-11-19.** Section 0 describes what the code does now. Sections 1–6 are the original proposal and research; where the implementation differs, the text says so.

## 0. Implemented algorithm

1. **Instant score.** On submit, `scoreCorrectness` (`src/lib/scoring.ts`) matches the rubric's words in the answer. This score is shown at once but is provisional.
2. **AI checks each rubric point.** `evaluateAnswer` (`src/lib/evaluateAnswer.ts`) asks the LLM, at temperature 0, for one verdict per rubric point: `covered`, `partial` or `missing`, plus the exact quote from the answer. Synonyms and paraphrases count ("thirty-two bits" covers `32 bits`). The LLM never gives a number.
3. **Evidence check.** If the quote is not found in the answer (ignoring case, punctuation and spacing), that point counts as missing.
4. **Score = arithmetic in code.** `scoreFromPoints`: `Σ weight × (covered 1, partial 0.5, missing 0) / Σ weight × 100`. Weights are equal (`100 / number of points`). This one number replaces `correctness_score` and `overall_score`; there is no 50/50 blend and `semantic_score` is null.
5. **Models.** Primary `OPENROUTER_MODEL` (default `baidu/ernie-5.5-flash-preview:free`). If it fails or takes over 45 s, the backup `OPENROUTER_FALLBACK_MODEL` (`particle-ai/particle-1:free`) is tried once.
6. **Fallback.** If both models fail, the keyword score from step 1 is kept, the answer gets `evaluation_status = 'fallback'`, and the results page says the score is estimated.
7. **Rubric rule.** Rubric points never repeat words from the question. All existing banks were cleaned to this rule, and the System Design and DevOps rubrics were rewritten as key points from their reference answers.

Example results with the free models (2026-11-19):

| Question | Answer | Old | New |
|---|---|---|---|
| How many bits are in an IPv4 address? | "thirty-two bits long" | 50 | 100 |
| Default port for HTTP? | "port 443" (wrong) | 50 | 0 |
| git merge vs rebase (3 points) | paraphrase covering 2 points | — | 67 |

**Not implemented from the proposal:** alias lists per key point, an admin "key point + aliases" UI, plural/stem matching in the keyword fallback, and falling back to keywords for a single rejected quote (a rejected quote just scores 0).


## 1. The problem (FYP committee objection)

Example from a completed session:

| | |
|---|---|
| Question | Which layer of the OSI model is responsible for routing? |
| Answer | network layer |
| Rubric (correct words) | `Network layer`, `Layer 3`, `routing` — 33.3 points each |
| Correctness (keywords) | 33 (only "network layer" matched) |
| Semantic (LLM) | 100 |
| Overall | (33 + 100) / 2 = **67** |

Session level: correctness 23%, semantic 67%.

### Why the current algorithm is unfair

1. **Synonyms count as separate required facts.** "Layer 3" is another name for "Network layer". Requiring both makes the learner say the same thing twice.
2. **Words from the question are required in the answer.** "routing" is part of the question. A correct, natural answer never repeats it.
3. **Two scores that disagree are averaged.** If one grader says 33 and the other 100, one is wrong. The 50/50 average produces a number neither grader supports, which is how "23% correctness vs 67% semantic" appears.

Old code: `toCorrectWords` in `src/lib/scoring.ts` gives every word an equal share and no aliases, and the overall score blended correctness 50% and semantic 50%. Both issues are fixed by section 0.

## 2. Proposed approach: one score from key points

### Step 1: rubric = key points, not words

Each key point is one fact the answer must contain, with its accepted wordings:

```text
Q: Which layer of the OSI model is responsible for routing?
Key point 1: "Network layer"   aliases: Layer 3, L3   → 100%
```

A harder question has several key points, for example:

```text
Q: How does the network layer deliver a packet?
Key point 1: IP / logical addressing                → 33.3%
Key point 2: path selection using routing tables    → 33.3%
Key point 3: router is the device that does it      → 33.3%
```

Rules:
- One key point = one fact. Synonyms go into aliases, not into new key points.
- Words that already appear in the question are never required.
- **Weights are always equal: each key point gets `100 / number of key points`.** The admin never types a weight or ranks key points. This matches what admin banks already do today (`toCorrectWords` in `src/lib/scoring.ts`).
~
### Step 2: the LLM checks each key point and does not pick a 0–100 number

For each key point the LLM returns:
- a verdict: `covered`, `partial`, or `missing`
- the **exact quote** from the learner's answer that supports it

The key point text is a **description of the fact, not a phrase to match**. The LLM is asked "does the answer say this, in any wording?", so paraphrases count:

```text
Key point 2: path selection using routing tables
Answer:      "path will be selected from routing tables"

LLM → covered
      quote: "path will be selected from routing tables"
```

### Step 3: the score is plain arithmetic in code

```text
score = Σ weight × verdict value
        covered = 1, partial = 0.5, missing = 0
```

The LLM never decides the number. It only finds evidence for each key point.

### Step 4: keyword matching becomes the safety net

- **Evidence check:** if the LLM says `covered` but its quote is not found in the answer, reject that verdict. *(Implemented: the point scores 0; no per-point keyword retry.)* The check only confirms the quote **exists in the learner's answer**, which stops the LLM from inventing evidence. It does not require the quote to use the key point's words, so paraphrases still pass.
- **Fallback:** if the LLM is unavailable, score with keyword/alias matching alone and label the result "approximate".
- **Fallback keywords are short anchor terms, not full phrases.** For key point 2 the anchor is `routing table`, so "path selection using routing tables" and "path will be selected from routing tables" both match. Matching ignores plurals ("table" = "tables").

#### How the evidence check works: three cases

Think of the LLM as a teaching assistant with one rule: "If you say the student wrote something, point to the exact line in their answer." The code then checks that the line is really there (ignoring capital letters, punctuation and extra spaces).

Key point: **path selection using routing tables**

**Case 1: the student paraphrases. The verdict is accepted.**

```text
Answer: "the path will be selected from routing tables"
LLM:    covered, quote = "path will be selected from routing tables"
Check:  is the quote in the answer? YES → accept "covered"
```

The student never wrote the key point's words, but the meaning matches and the quote is real.

**Case 2: the LLM makes up evidence. The verdict is rejected.**

```text
Answer: "the network layer sends packets"
LLM:    covered, quote = "uses routing tables to pick the path"
Check:  is the quote in the answer? NO → reject, point = 0
```

The student never mentioned routing tables. The LLM invented the quote, for example by mixing up the reference answer with the student's answer. The code rejects the verdict and gives the point 0.

**Case 3: the student doesn't mention the point. The verdict is accepted.**

```text
Answer: "the network layer sends packets"
LLM:    missing, no quote
Check:  nothing to verify → accept "missing"
```

The check only matters when the LLM says "the student said it". A "missing" verdict has no quote to check.

| | Student's answer | LLM says | LLM's quote | Quote in the answer? | Result |
|---|---|---|---|---|---|
| Case 1 | "path will be selected from routing tables" | covered | "path will be selected from routing tables" | ✅ Yes | Point given |
| Case 2 | "the network layer sends packets" | covered | "uses routing tables to pick the path" | ❌ No, invented | LLM ignored, point = 0 |
| Case 3 | "the network layer sends packets" | missing | none | nothing to check | Point = 0 |

**Rule: the LLM can only give a point if it proves the student actually wrote it.**

**What the check cannot catch:** a real quote that the LLM misjudges. For example, "routing tables are stored in switches" exists in the answer but does not describe path selection. This is handled by showing the quote on the results screen and by the human-graded agreement test (section 3).

### Step 5: depth and clarity are reported, not scored

Explanation quality (e.g. "Good", "Needs more detail") is shown as feedback but not blended into the score. A short, correct answer to a factual question gets 100. When a question asks for depth ("Explain…", "Compare…"), the extra content is added to the rubric as key points.

### Worked example (same question)

| Key point | Verdict | Quote | Points |
|---|---|---|---|
| Network layer (aliases: Layer 3, L3) | covered | "network layer" | 100 |
| **Score** | | | **100** |

## 3. Answers for the committee

> **Overall:** The LLM only reads the answer and finds evidence for each rubric point. It never sets the number. The score is deterministic arithmetic over those findings, every "covered" verdict must quote the learner's own words, and if the LLM fails the system falls back to keyword matching.

> **"Who decides the weights?"** Nobody. Every key point counts equally: 100 divided by the number of key points. No percentages are typed by hand.

> **"What if the learner uses different words?"** Key points are checked by meaning, not wording. The LLM must quote the learner's own sentence as proof, and the system verifies that sentence exists in the answer. Keywords are only used when the LLM is unavailable.

### Likely follow-up objections

| Objection | Answer |
|---|---|
| "The LLM can give different verdicts for the same answer." | Temperature 0. Each key point gets only covered / partial / missing, so variation is small. Verdicts are stored, so a score never changes after it is given. |
| "What if the LLM marks a wrong answer as covered?" | It must quote the learner's words, and the quote is shown on the results screen. Anyone can check that the quote really states the fact. |
| "What if the learner writes extra wrong facts?" | There is no penalty, so they do not lower the score. The LLM points them out in the feedback instead. |
| "How do you know the scores are fair?" | Grade 30–50 answers by hand, run them through the system, and report how often the two agree. One table like this in the testing chapter is strong evidence. |

## 4. What implementation touched

| Area | Change | Status |
|---|---|---|
| `src/lib/scoring.ts` | `scoreFromPoints` with evidence check | Done |
| `src/lib/evaluateAnswer.ts` | Per-point verdicts and quotes instead of `semanticScore`; backup model | Done |
| Evaluate route | One score, no 50/50 blend | Done |
| `FeedbackScreen.tsx` | Correctness/semantic bars removed | Done |
| Existing banks and Computer Networks CSV | Question words removed; System Design/DevOps rewritten | Done (data) |
| Alias groups, admin "key point + aliases" UI | | Not done; the AI already accepts synonyms |
| PDF-generated rubrics | Already factors with keywords; scored the same way | No change needed |

## 5. Comparison with other platforms

Researched 2026-10-29. Except for the Huru, Careerflow and Big Interview help pages, most sources are marketing pages or third-party listings. No platform publishes exact weights or algorithms.

| Platform | What it scores | Scale / output | Checks facts? |
|---|---|---|---|
| Huru.ai | Each answer on 5 criteria: relevance, structure, specificity, impact, articulation. Relevance is checked against the key points an interviewer looks for. | 0–100 per answer. Live-interview score is 70% answer quality + 30% conversation skills, with a verdict from "Keep practicing" to "Outstanding". | Not stated. Matches key points, does not claim fact verification. |
| Google Interview Warmup | Job terms, talking points and most-used words in the answer | No number; shows which talking points were covered | No |
| Careerflow.ai | Understanding, depth of reasoning, relevance, examples. Content only, no tone or body language. | Each criterion rated on 5 levels (Weak → Exceptional); average mapped to a grade: >75 A+, 51–75 B+, 21–50 C+, ≤20 D | Not stated |
| Big Interview | Mostly delivery: pace, filler words, pauses, eye contact, "power words", length | Bronze / Silver / Gold medal with a category breakdown | No; content judging not documented |
| Yoodli | Tone, pacing, content delivery | No published rubric | No |
| Final Round AI | "Main criteria" covered; 80 = main points covered, could be more specific | 0–100, criteria not published | Not stated |

Couldn't find scoring details for Exponent, Hello Interview or interviewing.io.

### What this means for Auxilio AI

1. **No platform averages a keyword score with an LLM score.** The 50/50 blend is what the committee questioned. Huru, the closest match, scores content against key points, which is the approach in section 2.
2. **Content counts more than presentation.** Huru gives answer quality 70%; Careerflow ignores delivery completely.
3. **Rating levels instead of free numbers.** Careerflow rates each criterion on named levels instead of asking for 0–100. Same idea as the covered / partial / missing verdicts here.
4. **Auxilio AI is different, and that is a strength.** These platforms mainly coach behavioural and communication skills. Auxilio AI asks technical questions with right answers, and none of them claim to check facts. "We check facts against a rubric and show the evidence" sets the project apart.
5. **Research backs checklist rubrics** (based on paper abstracts):
   - LLMs grade most reliably with checklist-style rubrics, and agree least with human graders on open analytic or evaluative judgements ([arXiv 2505.04645](https://www.arxiv.org/pdf/2505.04645)).
   - Good analytic rubrics bring LLM grading closer to human grading ([arXiv 2407.18328](https://arxiv.org/abs/2407.18328)).
   - LLM judges are sensitive to synonym substitution, which supports listing aliases explicitly in each key point ([arXiv 2601.08843](https://arxiv.org/abs/2601.08843)).

### Sources

- [Huru.ai](https://huru.ai)
- [Grow with Google Interview Warmup](https://grow.google/interview-warmup)
- [Dice: Google's AI interview tool review](https://insights.dice.com/2022/05/24/googles-a-i-job-interview-practice-tool-how-well-does-it-work/)
- [Careerflow: calculating mock interview verdicts](https://help.careerflow.ai/en/articles/12663445-calculating-mock-interview-verdicts)
- [Big Interview AI feedback FAQ](https://omjsupport.biginterview.com/en/article/faq-ai-feedback-dfr8q1/)
- [SIU Big Interview AI brochure](https://careerservices.siu.edu/_common/documents/interviewing/ai-brochure.pdf)
- [Yoodli: top AI tools for interview prep](https://yoodli.ai/blog/the-top-ai-tools-for-interview-preparation)
- [Final Round AI: interview scoring glossary](https://www.finalroundai.com/glossary/interview-scoring)
- [Karat: human + AI technical interview rubrics](https://karat.com/resource/human-ai-technical-interview-rubrics/)
- [arXiv 2505.04645](https://www.arxiv.org/pdf/2505.04645), [arXiv 2407.18328](https://arxiv.org/abs/2407.18328), [arXiv 2601.08843](https://arxiv.org/abs/2601.08843), [arXiv 2504.05239](https://arxiv.org/abs/2504.05239)

## 6. Open questions

- ~~Should `partial` exist?~~ Implemented with `partial` = half credit.
- Who writes the aliases: the admin only, or the LLM suggests and the admin approves?
- How should old session scores be shown once the algorithm changes?
- Should explanation quality ever affect the score for "Explain…" questions, or stay feedback-only?
