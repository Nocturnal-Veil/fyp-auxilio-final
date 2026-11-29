# Observed results log (2026-10-16, localhost:3000)

## Access control (signed out)
- GET /dashboard (signed out) -> redirected to /login. PASS
- GET /dashboard/admin (signed out) -> redirect (opaqueredirect). PASS
- GET /api/sessions, /api/profile, /api/documents, /api/admin/stats, POST /api/speech/transcribe (signed out) -> 401 {"error":"Please sign in to continue."}. PASS
- Learner (personal acct) GET /dashboard/admin -> redirected to /dashboard. PASS
- Learner GET /api/admin/stats -> 403. PASS

## Sign-up form validation (client-side, nothing sent)
- Email "abc.gmail.com" -> browser blocks: "Please include an '@' in the email address. 'abc.gmail.com' is missing an '@'." PASS
- Password "abcdefgh" -> "Password must include at least 1 capital letter." PASS
- Password "Abcdefgh" -> "Password must include at least 1 number." PASS
- Password "Abcdefg1" -> "Password must include at least 1 special character." PASS

## Sign-up / login (performed by user, observed by me)
- Sign-up hubook.maimoona@gmail.com / Signup@2026 -> "email rate limit exceeded" (Supabase built-in mailer hourly limit; user had done 2 sign-ups today). No account created. Retry later.
- Login mustafvimaimoona@gmail.com / Wrong@123 -> stays on /login, red error "Invalid login credentials". PASS
- Login mustafvimaimoona@gmail.com / Auxilio@25 (onboarded learner) -> /dashboard "Welcome Mustafvi", Curated Practice + Your Content Interview cards, sessions attempted list. PASS
  (note: the account logged in at session start was this same profile c40f1e17; the learner->/dashboard/admin redirect and 403 on /api/admin/stats above were on this test learner)

## PDF upload (learner, /dashboard/content)
- UI upload "Tasks to do.docx" (18 KB) -> red banner "Only PDF files are accepted.", no document added. PASS
- API POST /api/documents fake.pdf (text, type application/pdf) -> 400 "The uploaded file is not a valid PDF." PASS
- API POST /api/documents .docx MIME -> 400 "Only PDF files are accepted." PASS
- API POST /api/documents with no file -> 400 "Attach a PDF file in the file field." PASS
- API POST /api/documents 12 MB application/pdf (random_12MB.pdf size; tool caps UI upload at 10 MB) -> 500 "Failed to parse body as FormData." EXPECTED 400 "PDF files must be between 1 byte and 10 MB." FAIL (body > 10 MB cut off by Next proxy before route validation)
- UI upload History_of_Pakistan.pdf (13 KB) -> button "Processing..." ~ <10 s, card "History_of_Pakistan.pdf, 5 pages, 0.0 MB, READY", count 2 -> 3 documents. PASS

## Answering (session 90679510..., History_of_Pakistan.pdf, 8 questions all grounded in the PDF)
- Q1 strong answer -> correctness 100, matched national_flower, national_bird. PASS (rubric part)
- Q2 weak answer -> correctness 0, missing title_1, title_2. PASS (rubric part)
- LLM evaluation for Q1 and Q2 -> evaluation_status "fallback", "AI semantic feedback is temporarily unavailable." No follow-up. Suspected OpenRouter free-model daily limit (dots-studio/dots-3-note-preview:free). A direct small request to the same model succeeded at the same time, so retest tomorrow before calling it a fail.

## Still to test (next round)
- Learner: continue session 90679510 (Q3 partial, Q5-Q7 weak -> follow-ups, max 3), follow-up verdicts, session completion, feedback screen, history average, pause/exit/resume, curated interview setup, onboarding/profile edit, delete document, voice (Piper sentence -> Whisper; chime_10sec.wav as non-speech), read aloud.
- Admin (user logs in maimoona8800@gmail.com): create bank manually + import computer_networks_question_bank.csv, edit/delete-archive/restore, users promote/demote, self-role block, delete throwaway mustafvi.services@gmail.com, stats, analytics.
- Sign-up with hubook.maimoona@gmail.com (was blocked by Supabase "email rate limit exceeded").
- FIXED 2026-10-16: 12 MB upload used to return 500 "Failed to parse body as FormData." (the Next 16 proxy has a 10 MB body limit by default). Fix: proxyClientMaxBodySize '11mb' in next.config.mjs, a formData() catch in app/api/documents/route.ts that returns the 400 size message, and a size check in ContentScreen. Retest: 12 MB -> 400 "PDF files must be between 1 byte and 10 MB."; 10 MB+1 -> same 400; exactly 10 MB -> reaches the PDF parser. PASS

# Round 2 (2026-10-17)
OpenRouter key is free tier (~50 free-model requests/day).

## Document delete + fresh upload
- Delete History_of_Pakistan.pdf (7421d1ac) from My Content -> confirm text "Delete "History_of_Pakistan.pdf" and its generated questions?" (window.confirm stubbed to OK), card removed (3 -> 2 docs). Old session 90679510 still GET 200 with its 2 answered questions kept. PASS
- Re-upload History_of_Pakistan.pdf -> READY, 5 pages. PASS
- Generate interview -> ~80 s, session d66e7523, topic "Document: History_of_Pakistan.pdf (8d5fca4f)", 8 questions, mixed difficulty (3 beginner, 3 intermediate, 2 advanced), all answerable from the PDF (Aga Khan III/Dhaka s3; 1998/Youm-e-Takbeer s12; 25 Dec 1876/Karachi s4; Fazlul Haq/CM Bengal s6; 23 Mar 1956/Islamic Republic s12; 1875/Aligarh Muslim University s2; Now or Never/Cambridge s5; jasmine/markhor s11). PASS

## Bug found + fixed: LLM evaluation with follow-up timed out
- Q2 weak answer -> fallback, no follow-up. Root cause: evaluation calls that also request a follow-up took 35-56 s on the free model (one hung > 180 s); the app aborted at 45 s, and the catch swallowed the error. (A schema-constraint theory was tested and ruled out.)
- Fix (user chose): evaluateAnswer timeout 45 s -> 90 s; evaluate route now logs the error with console.error before falling back.

## Interview session d66e7523 (written answers)
- Q1 strong -> c100 sem100 o100 completed, feedback "completely accurate". PASS
- Q2 weak (before fix) -> c0, fallback, verdict not_verified. (Feedback text wrongly says "follow-up limit ... had been reached" - minor UI copy bug)
- Q3 strong -> 100/100/100. PASS
- Q4 long off-point (~75 words) -> c0 sem10 o5; follow-up 4bcc75b7 [beginner, one level easier than intermediate] inserted, shown as "FOLLOW-UP QUESTION BEGINNER", count 8 -> 9. PASS
- FU1 weak -> c0 (eval fallback once even at 90 s); Q4 verdict unsupported, shown "UNSUPPORTED ANSWER". PASS
- Q5 weak -> c0 sem0 o0; follow-up eace4b6f [intermediate, one below advanced]; FU2 strong -> 100/100/100; Q5 verdict knows_concept, recovered 70 (= 0.7 x 100), shown "70 / 100 recovered from 0 VERIFIED: KNOWS THE CONCEPT". PASS
- Q6 weak -> c0 sem5 o2.5; follow-up b5882323 [beginner]; FU3 answer "I think it was just called the Aligarh school." (wrong) -> c100 (keyword "Aligarh" matched) sem0 o50 -> Q6 knows_concept, recovered 35. OBSERVATION: AI-written follow-up keywords can repeat words from the question, letting a wrong answer pass the 50 threshold.
- Q7 weak -> c50 sem10 o30; no 4th follow-up (cap 3). verdict not_verified, "NOT VERIFIED". PASS
- Q8 partial (jasmine only) -> c50 sem50 o50, no verdict. PASS
- Last question shows "Finish interview"; after finishing: "Checking your answers..." then auto-redirect to /dashboard/feedback. PASS
- Session: status completed, llm_status fallback, overall 48.75 = (100+0+100+5+70+35+30+50)/8 (originals only, recovered scores). PASS
- Feedback screen: "Session complete", "8 questions · 3 follow-ups", "390 / 800 Points · 49%", banner "free LLM evaluator was unavailable for this session", Correctness 38% (=300/8), Semantic quality 39% (=275/7). PASS
- Read aloud showed "Playing..." when questions loaded.
- History: "13 completed sessions · Average score: 54%" (API avg 54.49), new session 49 at top, old one "In progress" with Resume. PASS

## Bug found + fixed: deleted-PDF questions leaked into Curated Practice
- Curated topic list (GET /api/topics) showed 3 "Document: ..." topics incl. the PDF deleted today (7421d1ac). Cause: deleteDocument detached answered questions (document_id = null) but left is_active = true, and curated topics = active questions with no document -> a learner's PDF questions (with reference answers) became a bank for every learner. 26 questions leaked, all owned by test learner c40f1e17.
- Fix (user approved): deleteDocument sets is_active = false when detaching; one-off data fix deactivated the 26 leaked rows.
- Retest: curated topics = [Data Structures and Algorithms, DevOps, System Design]; old sessions 90679510 (2 q) and 28429aa0 (10 q) still GET 200. PASS

## Curated practice (Data Structures and Algorithms, session 8b8a79a8)
- Setup shows Difficulty (Mixed/Beginner/Intermediate/Advanced), Number of questions, hint "3 questions available for this topic and difficulty." PASS
- Count 8 with only 3 available -> Start blocked, red "Only 3 questions are available for this topic and difficulty." PASS
- Count 3, Mixed -> session created with 3 intermediate DSA questions. PASS
- Q1 submitted; typed a draft for Q2 and reloaded -> draft "Draft: merge sort is O(n log n)" restored, "Question 2 of 3". PASS
- Pause -> timer froze at 00:53 for 5 s, button "Resume". PASS. OBSERVATION: after Resume the timer jumped to 01:03 (paused time still counted; pause is display-only, known in CLAUDE.md).
- Exit -> in-app dialog "Exit this interview? Your progress is saved. You can resume this interview later." [Keep working] [Exit interview] -> /dashboard. PASS
- Home "Sessions to resume" -> reopened at "Question 2 of 3" with the draft. PASS
- BUG (minor): History screen card shows "In progress · Resume" but clicking opens /dashboard/feedback, not the interview (HistoryScreen always routes to feedback; HomeScreen routes in-progress to the interview).
- Finished: Q1 c25 sem100 o62.5; Q2 c40 sem95 o67.5; Q3 c0 sem100 o50; all evaluation_status completed, llm_status completed, no follow-ups (all >= 50), session score 60 = (62.5+67.5+50)/3. Feedback "181 / 300 Points · 60%", Correctness 22%, Semantic 98%. PASS
- OBSERVATION (data quality): existing DSA bank "correct words" are descriptive labels ("Linked list operations", "Use-case selection", "ordered data"), so a fully correct answer scored correctness 0-25. Scoring code works as designed; the bank content needs real answer words.

## Curated setup (recheck) and profile
- Difficulty changed to Beginner with real keyboard input -> "0 questions available for this topic and difficulty." PASS (yesterday's "3" was a form_input tool artifact)
- Edit profile: Target role "Software Engineer", Profession "Computer Science Student", Entry level, Job seeker, interests Software engineering + System design -> Save -> /api/profile returns all fields; profile page shows them. PASS. OBSERVATION: page says "Your next practice session will prioritize Software Engineering" but question selection does not use the profile (CLAUDE.md 9.5).

## Voice (API from the signed-in page; no microphone available to the tester)
- POST /api/speech/synthesize "Pakistan came into existence on 14 August 1947, and Quaid-e-Azam became the first Governor-General." -> 200 audio/wav, 297,120 bytes, RIFF header, 3.3 s. PASS
- POST /api/speech/transcribe with that Piper WAV -> 200 in 4.8 s, "Pakistan came into existence on 14 August 1947, and Kuwaiti Azim became the first governor general." PASS (name misheard by Whisper base.en)
- POST /api/speech/transcribe chime_10sec.wav (10 s, 44.1 kHz, no speech) -> rejected "Whisper returned an empty transcript." (HTTP 500; a 4xx would fit better)
- transcribe with no file -> 400 "Attach recorded audio in the audio field."; empty file -> 400 "The recorded audio is empty." PASS
- synthesize blank -> 400 "Text is required."; 2,001 chars -> 400 "Text must be 2,000 characters or fewer." PASS
- Not tested: Record answer button with a real microphone (MediaRecorder) and answer_source = voice.

## Sign-up flow (performed by user, observed by me) - retry 2026-10-17
- Create account "Test Signup" / hubook.maimoona@gmail.com / Signup@2026 -> green "Check your email to confirm your account, then sign in." PASS
- Sign in before confirming -> "Email not confirmed" (reported by user). PASS
- Confirmation link from email -> signed in, landed on /onboarding (user clicked the link). PASS
- New profile 2907563b: onboarding_completed false, full_name null in profile; onboarding form pre-filled "Test Signup". PASS
- "Skip for now" -> /dashboard "Welcome Test Signup", onboarding_completed true; GET /api/admin/stats -> 403 (new user has learner role). PASS

## Admin (maimoona8800@gmail.com / Admin@2026, user logged in)
- Login -> /dashboard/admin "Welcome back, Test". Stats: 7 users, 7 active (30 days), 3 banks, 34 questions (3+30+1), 23 completed this week, avg 61%, "14 sessions scored without AI feedback (fallback)", recent sessions list shows today's learner sessions (60%, 49%). PASS
- Create bank with empty form -> browser blocks "Please fill out this field." on Bank name. PASS
- Create bank "Computer Networks (Test)" + description, Import CSV computer_networks_question_bank.csv -> "Imported 30 questions. Review them below, then save.", "2. Questions (30)", button "Save bank with 30 questions". PASS
- Save -> /dashboard/admin/banks "Computer Networks (Test)" was saved.; bank 45661c63 with 30 questions (Beginner 10, Intermediate 12, Advanced 8). Stored correct words: 3 words -> 33.33 each, 2 words -> 50 each. PASS
- Rename to "Computer Networks (Test Bank)" -> "Bank details saved." PASS
- Edit question "What does LAN stand for?" -> new text "What does LAN stand for, and what kind of area does it cover?" + 3rd correct word "home or office"; hint changed to "Each is worth 33.33 of 100 correctness points"; "Question saved."; DB 3 words x 33.33. PASS
- Add question "What is the purpose of the Domain Name System (DNS)?" (intermediate, words "domain names", "IP addresses") -> "Question added.", Questions (31), weights 50/50. PASS
- Delete unused DNS question -> in-app dialog "Delete this question? ... If learners already answered it, it is archived instead so their history stays intact." -> "Question deleted.", Questions (30), row gone. PASS
- Session eaca2838 on the bank (30 q) via API; POST answer with answerSource "text" -> 400 "The answer source is invalid." PASS (validation)
- POST voice answer to LAN question (answerSource voice, metadata {durationSeconds 6, mimeType audio/webm, transcriptEdited false}) -> 200; stored answer_source "voice", voice_metadata kept, correctness 100 matched all 3 words. PASS
- Delete answered LAN question -> "This question was used in past interviews, so it was archived instead of deleted."; is_active false, 29/30 active, shown under "Archived" with a Restore button; session answer kept. PASS
- Restore -> "Question restored — learners can practise it again."; 30/30 active. PASS
- Delete bank (used in a session) -> dialog "Archive this question bank? ... was used in past interviews, so it will be archived ..." [Archive bank] -> "\"Computer Networks (Test Bank)\" was archived. Learners no longer see it, but their past results are kept."; card "Archived", 0 active; learner /api/topics = [DSA, DevOps, System Design]; stats back to 3 banks / 34 questions. PASS
- DELETE /api/sessions/eaca2838 -> 200 {"deleted":true}; GET after -> 404 "Session not found." PASS
- Admin GET learner's session d66e7523 via /api/sessions/[id] -> 404 (sessions are owner-only). PASS
- OBSERVATION: /dashboard/admin/banks/undefined shows raw DB error "invalid input syntax for type uuid: \"undefined\"".
- Users screen: 7 accounts with role, joined, last active, sessions, PDFs, status; own row "Test Admin (you)" has no Make admin/Delete buttons. PASS
- API PATCH own role -> 400 "You cannot change your own role."; DELETE own account -> 400 "You cannot delete your own account."; role "superuser" -> 400 "Role must be admin or user."; empty delete -> 400 "Choose at least one user." PASS
- Make admin on Throwaway User -> "Throwaway User is now an admin.", role admin, button "Remove admin". PASS
- Remove admin -> "Throwaway User is now a regular user.", role user. PASS
- Filter "Inactive 60+ days" -> "No users match." (no inactive users, so bulk delete not exercised); "Active (30 days)" -> 7 rows; search "juri" -> 1 row (Juri). PASS
- Delete Throwaway User -> dialog "Delete this account? This permanently deletes the account, all interview history, and every uploaded PDF. This can't be undone. • Throwaway User — last active Oct 16, 2026" [Delete account] -> account removed (Supabase Auth now 6 users, no profile row). PASS (browser extension disconnected right after the click; result verified in the database)
- OBSERVATION: new sign-up's full name "Test Signup" is not stored in profiles.full_name after "Skip for now" (Users list shows "—").
- Analytics: "Question Analytics" lists 30 bank questions sorted lowest first (20% ... 100%), each with attempts, most-missed words and "Edit question"; only DevOps/DSA/System Design (no PDF topics). PASS
- "Edit question" on the secrets question -> /dashboard/admin/banks/ba31ea2b?question=26949a09, DevOps bank with that question expanded. PASS
- Retest of the deleted-PDF fix with a fresh deletion (as admin): upload History_of_Pakistan.pdf -> ready; generate 2 questions -> 200; session f06c8443; answer 1 question (92b644a1); DELETE document -> 200, docs 0; session still 200 with 1 kept question + 1 answer; question 92b644a1 document_id null, is_active false; unanswered question removed; curated topics still [DSA, DevOps, System Design]. PASS. Test session deleted afterwards.

## Rule change (user request, 2026-10-17): follow-up reward
- Old: recovered = max(original, 0.7 x follow-up) -> original 45 + follow-up 60 stayed 45 (no reward).
- New (src/lib/verification.ts): recovered = min(100, original + 0.7 x follow-up). Cap needed: recovered_score is checked <= 100 in the DB.
- Unit Test 7 now: 30+fu90 -> 93; 45+fu60 -> 87; 45+fu100 -> 100 (cap); session (93+80)/2 = 86.5. npm test 56/56 pass; verification.check.ts ok.
- Functional Test 10 numbers were recorded under the old rule (Q6 35 would be 37.5 now); the doc says so. Sessions already completed keep their old recovered scores.
