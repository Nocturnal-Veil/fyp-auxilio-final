// Builds Chapter 5 (Testing and Evaluation) for Auxilio AI following the FYP formatting guidelines.
const fs = require('fs')
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle,
  AlignmentType, HeadingLevel, Footer, PageNumber, TableLayoutType,
} = require('docx')

const FONT = 'Times New Roman'
const BLACK = '000000'
const LINE = 276 // 1.15 line spacing
const TABLE_WIDTH = 9360 // 6.5 inches between 1-inch margins (US Letter)

let tableNo = 0
const nextTable = () => `Table 5.${++tableNo}`

const body = (text) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 160, line: LINE }, children: runs(text) })
// **bold** segments inside a string
function runs(text, opts = {}) {
  return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part) =>
    part.startsWith('**') ? new TextRun({ text: part.slice(2, -2), bold: true, ...opts }) : new TextRun({ text: part, ...opts }))
}
const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(text)] })
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] })
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] })
const objective = (text) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 160, line: LINE }, children: [new TextRun({ text: 'Testing Objective: ', bold: true }), new TextRun(text)] })
const caption = (label, title) => new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 80, line: LINE }, children: [new TextRun({ text: `${label}: `, bold: true }), new TextRun({ text: title, bold: true })] })

const border = { style: BorderStyle.SINGLE, size: 4, color: BLACK }
const borders = { top: border, bottom: border, left: border, right: border }

function cell(text, width, { bold = false, center = false } = {}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: String(text).split('\n').map((line) => new Paragraph({
      alignment: center ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { line: 240 },
      children: runs(line, bold ? { bold: true } : {}),
    })),
  })
}

function table(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0)
  const scaled = widths.map((w) => Math.round((w / total) * TABLE_WIDTH))
  scaled[scaled.length - 1] += TABLE_WIDTH - scaled.reduce((a, b) => a + b, 0)
  return new Table({
    width: { size: TABLE_WIDTH, type: WidthType.DXA },
    columnWidths: scaled,
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, scaled[i], { bold: true, center: true })) }),
      ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((v, i) => cell(v, scaled[i], { center: /^(No\.|Result|Rule \d+|Test cases|Passed)$/.test(headers[i]) })) })),
    ],
  })
}
const spacer = () => new Paragraph({ spacing: { after: 120 }, children: [] })

// A test block: heading, objective, reference sentence, caption, table.
function testBlock(title, objectiveText, intro, captionTitle, headers, rows, widths) {
  const label = nextTable()
  return [h3(title), objective(objectiveText), body(intro.replace('{T}', label)), caption(label, captionTitle), table(headers, rows, widths), spacer()]
}
const UNIT_HEAD = ['No.', 'Test case/Test script', 'Attribute and Value', 'Expected Result', 'Actual Result']
const UNIT_W = [6, 24, 24, 23, 23]
const unit = (n, title, obj, intro, cap, rows) => testBlock(`Unit Testing ${n}: ${title}`, obj, intro, cap, UNIT_HEAD, rows.map((r, i) => [i + 1, ...r]), UNIT_W)
const FUNC_HEAD = ['No.', 'Test case/Test script', 'Attribute and Value', 'Expected Result', 'Actual Result', 'Result']
const FUNC_W = [6, 19, 22, 20, 23, 10]
const func = (n, title, obj, intro, cap, rows) => testBlock(`Functional Testing ${n}: ${title}`, obj, intro, cap, FUNC_HEAD, rows.map((r, i) => [i + 1, ...r, 'Pass']), FUNC_W)
const integ = (n, title, obj, intro, cap, rows) => testBlock(`Integration Testing ${n}: ${title}`, obj, intro, cap, FUNC_HEAD, rows.map((r, i) => [i + 1, ...r, 'Pass']), FUNC_W)

// Decision table: conditions/actions rows x rule columns.
function rule(n, title, statement, intro, cap, ruleCount, conditions, actions) {
  const label = nextTable()
  const headers = ['Condition / Action', ...Array.from({ length: ruleCount }, (_, i) => `Rule ${i + 1}`)]
  const widths = [40, ...Array(ruleCount).fill(60 / ruleCount)]
  const rows = [
    ...conditions.map(([name, ...v]) => [name, ...v]),
    ...actions.map(([name, ...v]) => [`Action: ${name}`, ...v]),
  ]
  return [
    h3(`Business Rule ${n}: ${title}`),
    new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 160, line: LINE }, children: [new TextRun({ text: 'Rule Statement: ', bold: true }), new TextRun(statement)] }),
    body(intro.replace('{T}', label)),
    caption(label, cap),
    table(headers, rows, widths),
    spacer(),
  ]
}

const content = []

// ---------------- Chapter intro ----------------
content.push(h1('Chapter 5: Testing and Evaluation'))
content.push(body('Once Auxilio AI was developed, it was tested to make sure that it works as intended and that it meets the requirements stated earlier in this report. Testing also helps to find errors that may stay hidden from the user. Four kinds of testing were carried out: unit testing, functional testing, business rules testing and integration testing. This chapter records the tests that were executed and passed in two testing rounds on 16 and 17 October 2026. Defects found during testing were fixed and retested; they are summarised in Section 5.5.'))
content.push(body('All tests were run on a local development build of the system. The test environment is described in {T}.'.replace('{T}', 'Table 5.1')))
{
  const label = nextTable()
  content.push(caption(label, 'Test Environment'))
  content.push(table(['Item', 'Details'], [
    ['Operating system', 'Windows 11 Enterprise'],
    ['Runtime', 'Node.js v22.15.0'],
    ['Application', 'Auxilio AI, Next.js 16 development server at http://localhost:3000'],
    ['Browser', 'Google Chrome (driven with the Claude in Chrome extension)'],
    ['Database, authentication and storage', 'Supabase (PostgreSQL with pgvector, Supabase Auth, Supabase Storage)'],
    ['AI provider', 'OpenRouter (chat completions and embeddings)'],
    ['Unit test framework', 'Vitest 3.2.4'],
    ['AI model', 'dots-studio/dots-3-note-preview:free (OpenRouter free tier)'],
    ['Speech services', 'Whisper (whisper.cpp HTTP server) for transcription; Piper for text to speech'],
    ['Test data', 'History_of_Pakistan.pdf (5 pages), computer_networks_question_bank.csv (30 questions), Tasks to do.docx, random_12MB.pdf, chime_10sec.wav'],
    ['Test accounts', 'Admin: maimoona8800@gmail.com\nOnboarded learner: mustafvimaimoona@gmail.com\nNew sign-up: hubook.maimoona@gmail.com\nThrowaway learner (deleted during testing): mustafvi.services@gmail.com'],
  ], [35, 65]))
  content.push(spacer())
}

// ---------------- 5.1 Unit testing ----------------
content.push(h2('5.1 Unit Testing'))
content.push(body('Unit testing verifies the smallest testable parts of the software, such as single functions, in isolation from the rest of the system. For Auxilio AI, automated unit tests were written with the Vitest framework for the core logic in the src/lib folder: password validation, PDF validation and text chunking, rubric scoring, answer verification, question bank import and admin question validation. The tests are stored next to the code they test (src/lib/*.test.ts) and are run with the command npm test.'))
{
  const label = nextTable()
  content.push(body(`${label} summarises the unit test run. All 56 test cases in 6 test files passed, with a total run time of 1.80 seconds.`))
  content.push(caption(label, 'Unit Test Execution Summary'))
  content.push(table(['No.', 'Test file', 'Unit under test', 'Test cases', 'Passed'], [
    [1, 'password.test.ts', 'validatePassword()', 6, 6],
    [2, 'documents.test.ts', 'validatePdf(), chunkPages()', 9, 9],
    [3, 'scoring.test.ts', 'parseConcepts(), toCorrectWords(), scoreCorrectness()', 11, 11],
    [4, 'verification.test.ts', 'verifyAnswers(), easierDifficulty()', 12, 12],
    [5, 'questionDrafts.test.ts', 'parseCsv(), parseQuestionFile(), toQuestionPayload(), fromStoredQuestion()', 13, 13],
    [6, 'adminData.test.ts', 'parseQuestionInput()', 5, 5],
    ['', '**Total**', '', '**56**', '**56**'],
  ], [6, 26, 44, 12, 12]))
  content.push(spacer())
}

content.push(...unit(1, 'Password Validation Function', 'To ensure that the password validation function accepts passwords that meet every rule and rejects weak passwords with the correct message.',
  'The function requires at least 8 characters, 1 capital letter, 1 number and 1 special character. The test cases are listed in {T}.', 'Password Validation Function', [
    ['Call validatePassword() with a password meeting all rules', '"Auxilio@25"', 'Returns null (valid)', 'null'],
    ['Call validatePassword() with a short password', '"Ab@1" (length < 8)', 'Returns "Password must be at least 8 characters."', '"Password must be at least 8 characters."'],
    ['Call validatePassword() without a capital letter', '"auxilio@25"', 'Returns "Password must include at least 1 capital letter."', '"Password must include at least 1 capital letter."'],
    ['Call validatePassword() without a number', '"Auxilio@ai"', 'Returns "Password must include at least 1 number."', '"Password must include at least 1 number."'],
    ['Call validatePassword() without a special character', '"Auxilio2025"', 'Returns "Password must include at least 1 special character."', '"Password must include at least 1 special character."'],
    ['Call validatePassword() with an empty string', '""', 'Returns "Password must be at least 8 characters."', '"Password must be at least 8 characters."'],
  ]))

content.push(...unit(2, 'PDF Upload Validation Function', 'To ensure that only PDF files between 1 byte and 10 MB are accepted for upload.',
  'The function checks the file size first and then the MIME type. The test cases are listed in {T}.', 'PDF Upload Validation Function', [
    ['Call validatePdf() with a small PDF', 'Size: 1,024 bytes\nType: application/pdf', 'File accepted (no error)', 'No error thrown'],
    ['Call validatePdf() with a PDF of exactly 10 MB', 'Size: 10,485,760 bytes\nType: application/pdf', 'File accepted (no error)', 'No error thrown'],
    ['Call validatePdf() with a PDF larger than 10 MB', 'Size: 10,485,761 bytes\nType: application/pdf', 'Throws "PDF files must be between 1 byte and 10 MB."', 'Error thrown with the expected message'],
    ['Call validatePdf() with an empty file', 'Size: 0 bytes', 'Throws DocumentInputError', 'DocumentInputError thrown'],
    ['Call validatePdf() with a non-PDF file', 'Size: 1,024 bytes\nType: text/plain', 'Throws "Only PDF files are accepted."', 'Error thrown with the expected message'],
  ]))

content.push(...unit(3, 'Document Text Chunking Algorithm', 'To ensure that page text is split into chunks of 700 words with a 100-word overlap before embedding.',
  'Chunking keeps each piece of text small enough for embedding while the overlap keeps context between chunks. The test cases are listed in {T}.', 'Document Text Chunking Algorithm', [
    ['Call chunkPages() with a short page', 'Page 1 with 300 words', 'Returns 1 chunk of 300 words', '1 chunk, 300 words'],
    ['Call chunkPages() with a long page', 'Page 2 with 1,500 words', 'Returns 3 chunks of 700, 700 and 300 words; chunk 2 starts at word 600 (100-word overlap); all chunks keep page number 2', 'Chunks of [700, 700, 300] words; chunk 2 starts at word 600; page number 2'],
    ['Check chunk numbering', 'Page with 1,500 words', 'Chunk indexes 0, 1, 2', '[0, 1, 2]'],
    ['Call chunkPages() with exactly 700 words', 'Page with 700 words', 'Returns 1 chunk', '1 chunk'],
  ]))

content.push(...unit(4, 'Rubric Concept Parsing Function', 'To ensure that stored rubric concepts are cleaned before scoring, so that invalid entries cannot affect a score.',
  'The test cases are listed in {T}.', 'Rubric Concept Parsing Function', [
    ['Call parseConcepts() with a value that is not a list', '"TCP"', 'Returns an empty list []', '[]'],
    ['Call parseConcepts() with invalid entries', '[{name: " TCP ", keywords: ["protocol", " ", 5]}, {keywords: ["x"]}, null]', 'Keeps only [{name: "TCP", keywords: ["protocol"], weight: 1}]', '[{name: "TCP", keywords: ["protocol"], weight: 1}]'],
    ['Call parseConcepts() with a negative and a valid weight', 'Weights -5 and 40', 'Weights become [1, 40]', '[1, 40]'],
  ]))

content.push(...unit(5, 'Question Bank Correct-Word Weighting Function', 'To ensure that each distinct correct word of an admin question receives an equal share of 100 points.',
  'The test cases are listed in {T}.', 'Question Bank Correct-Word Weighting Function', [
    ['Call toCorrectWords() with 4 distinct words', '"router", "switch", "hub", "bridge"', 'Each word weighted 25', '[25, 25, 25, 25]'],
    ['Call toCorrectWords() with duplicate words', '"IP-Address", "ip address", "subnet"', 'Duplicate removed: ["IP-Address", "subnet"]', '["IP-Address", "subnet"]'],
    ['Call toCorrectWords() with only blank words', '"  "', 'Returns []', '[]'],
  ]))

content.push(...unit(6, 'Answer Correctness Scoring Function', 'To ensure that an answer is scored by the weighted share of required facts it contains, using whole-term matching.',
  'The rubric used in this test has two equally weighted facts: "Quaid-e-Azam" (alias "Muhammad Ali Jinnah") and "1947". The test cases are listed in {T}.', 'Answer Correctness Scoring Function', [
    ['Call scoreCorrectness() with both facts present', '"Quaid e Azam founded Pakistan in 1947."', 'Score 100; matched both facts', 'Score 100; matched ["Quaid-e-Azam", "1947"]'],
    ['Call scoreCorrectness() with one fact present (alias)', '"It was Muhammad Ali Jinnah."', 'Score 50; missing ["1947"]', 'Score 50; missing ["1947"]'],
    ['Call scoreCorrectness() with no fact present', '"I am not sure."', 'Score 0', 'Score 0'],
    ['Check whole-term matching', 'Answer "I build software." with concept "war"', 'Score 0 ("war" is not matched inside "software")', 'Score 0'],
    ['Call scoreCorrectness() with an empty rubric', 'Rubric: []', 'Score 0', 'Score 0'],
  ]))

content.push(...unit(7, 'Answer Verification and Score Recovery Function', 'To ensure that weak answers receive the correct verdict from their follow-up question and that a learner who passes the follow-up is rewarded correctly.',
  'An answer scoring below 50 is weak. If its follow-up scores 50 or more, the original question is rewarded with original score + 0.7 x follow-up score, capped at 100. The test cases are listed in {T}.', 'Answer Verification and Score Recovery Function', [
    ['Call verifyAnswers() with a strong answer', 'Overall score 80', 'No verdict; no recovered score', 'verdict: null, recoveredScore: null'],
    ['Weak answer with a strong follow-up', 'Original 30; follow-up 90', 'Verdict knows_concept; recovered score 30 + 63 = 93', 'knows_concept, 93'],
    ['Weak answer where original is higher than 0.7 x follow-up', 'Original 45; follow-up 60', 'Verdict knows_concept; recovered score 45 + 42 = 87', 'knows_concept, 87'],
    ['Recovered score above 100', 'Original 45; follow-up 100', 'Recovered score capped at 100 (45 + 70 = 115)', 'knows_concept, 100'],
    ['Weak answer with a weak follow-up', 'Original 20; follow-up 30', 'Verdict gap_confirmed', 'gap_confirmed'],
    ['Long weak answer with a weak follow-up', 'Original 20 with 60 words; follow-up 10', 'Verdict unsupported', 'unsupported'],
    ['Weak answer without a follow-up', 'Original 10', 'Verdict not_verified', 'not_verified'],
    ['Session score uses original questions only', 'Q1 30 (follow-up 90), Q2 80', 'Session score (93 + 80) / 2 = 86.5', '86.5'],
    ['Call verifyAnswers() with no answers', '[]', 'Session score 0', '0'],
  ]))

content.push(...unit(8, 'Follow-up Difficulty Selection Function', 'To ensure that a follow-up question is always one level easier than the original question, with beginner as the lowest level.',
  'The test cases are listed in {T}.', 'Follow-up Difficulty Selection Function', [
    ['Call easierDifficulty()', '"advanced"', 'Returns "intermediate"', '"intermediate"'],
    ['Call easierDifficulty()', '"intermediate"', 'Returns "beginner"', '"beginner"'],
    ['Call easierDifficulty()', '"beginner"', 'Returns "beginner"', '"beginner"'],
  ]))

content.push(...unit(9, 'CSV Parsing Function', 'To ensure that CSV files used for question bank import are read correctly, including quoted fields.',
  'The test cases are listed in {T}.', 'CSV Parsing Function', [
    ['Call parseCsv() with simple rows', '"a,b" and "c,d" on two lines', 'Returns [["a","b"],["c","d"]]', '[["a","b"],["c","d"]]'],
    ['Call parseCsv() with quoted fields', '"x, y" / "line1 (new line) line2" / "say ""hi"""', 'Commas, new lines and escaped quotes kept inside fields', '["x, y", "line1 (new line) line2", "say "hi""]'],
    ['Call parseCsv() with Windows line endings and blank lines', '"a,b", blank line, "c,d" separated by CRLF', 'Returns [["a","b"],["c","d"]]', '[["a","b"],["c","d"]]'],
  ]))

content.push(...unit(10, 'Question Bank File Import Function', 'To ensure that CSV and JSON question files are converted into questions and that invalid files are rejected with a clear message.',
  'The sample file computer_networks_question_bank.csv contains 30 questions (10 beginner, 12 intermediate and 8 advanced). The test cases are listed in {T}.', 'Question Bank File Import Function', [
    ['Import the sample CSV file', 'computer_networks_question_bank.csv', 'Questions imported; first is beginner "What is a computer network?" with 3 correct words', 'First question matches, with correct words "interconnected devices", "share data", "resources"'],
    ['Import a JSON array', '[{difficulty: "advanced", question: "What is BGP?", concepts: ["Border Gateway", {name: "routing"}]}]', 'One advanced question with 2 correct words', 'Question imported as expected'],
    ['Import JSON shaped {"questions": [...]}', 'Question with no difficulty', 'Difficulty defaults to intermediate', '"intermediate"'],
    ['Import CSV without a header row', '"beginner,Q?,A,a"', 'Error "CSV needs a header row ..."', 'Error thrown with the expected message'],
    ['Import CSV with an invalid difficulty', 'Difficulty "expert"', 'Error "Question 1: difficulty must be beginner, intermediate or advanced."', 'Error thrown with the expected message'],
    ['Import CSV with no correct words', 'Empty concepts column', 'Error "Question 1: add at least one correct word."', 'Error thrown with the expected message'],
    ['Import malformed JSON', '"{oops"', 'Error "The JSON file could not be read."', 'Error thrown with the expected message'],
    ['Import a file with a header only', 'Header row, no questions', 'Error "The file has no questions."', 'Error thrown with the expected message'],
  ]))

content.push(...unit(11, 'Question Draft Conversion Functions', 'To ensure that question drafts in the admin editor are converted correctly to and from the format sent to the server.',
  'The test cases are listed in {T}.', 'Question Draft Conversion Functions', [
    ['Call toQuestionPayload() with untrimmed text', 'Prompt " What is DNS? ", correct words " Domain Name " and " "', 'Text trimmed; blank correct word dropped', 'Prompt "What is DNS?", correct words [{name: "Domain Name"}]'],
    ['Call fromStoredQuestion() with a stored row', '{difficulty: "advanced", prompt: "P", reference_answer: "R", concepts: [{name: "x"}]}', 'Editable draft with referenceAnswer "R"', 'Draft returned as expected'],
  ]))

content.push(...unit(12, 'Admin Question Input Validation Function', 'To ensure that the admin API accepts only complete questions and splits 100 points across their correct words.',
  'The test cases are listed in {T}.', 'Admin Question Input Validation Function', [
    ['Call parseQuestionInput() with a valid question', 'Beginner, "What is TCP?", 2 correct words', 'Question accepted; weights [50, 50]', '[50, 50]'],
    ['Call parseQuestionInput() with a blank prompt', 'prompt: "  "', 'Error "Every question needs a difficulty, question text, and reference answer."', 'Error returned with the expected message'],
    ['Call parseQuestionInput() with an unknown difficulty', 'difficulty: "expert"', 'Error returned', 'Error returned'],
    ['Call parseQuestionInput() with no correct words', 'concepts: []', 'Error "Every question needs at least one correct word."', 'Error returned with the expected message'],
    ['Call parseQuestionInput() with no body', 'null', 'Error returned', 'Error returned'],
  ]))

// ---------------- 5.2 Functional testing ----------------
content.push(h2('5.2 Functional Testing'))
content.push(body('Functional testing checks that the modules of the system work correctly as a whole from the user\'s point of view. For Auxilio AI, functional tests were executed on the running application in Google Chrome through the user interface. Where a check could not be performed by clicking (for example, a file that the browser upload control cannot attach, or audio that would need a microphone), the same request was sent to the application\'s API from the signed-in browser page.'))

content.push(...func(1, 'Login with Different Roles and Credentials', 'To ensure that each role reaches its own dashboard and that a wrong password is rejected.',
  'The test cases are listed in {T}.', 'Login with Different Roles and Credentials', [
    ['Login as onboarded learner', 'Email: mustafvimaimoona@gmail.com\nPassword: Auxilio@25', 'Learner dashboard with sidebar is displayed', 'Redirected to /dashboard showing "Welcome Mustafvi" with Curated Practice and Your Content Interview cards'],
    ['Login with a wrong password', 'Email: mustafvimaimoona@gmail.com\nPassword: Wrong@123', 'Login rejected with an error message', 'Stayed on /login with the error "Invalid login credentials"'],
    ['Login as admin', 'Email: maimoona8800@gmail.com\nPassword: Admin@2026', 'Admin dashboard with admin sidebar is displayed', 'Redirected to /dashboard/admin showing "Welcome back, Test" with Dashboard, Create Question Bank, Manage Question Banks, Users and Analytics'],
  ]))

content.push(...func(2, 'Account Creation Form Validation', 'To ensure that the Create Account form rejects an invalid email address and passwords that do not meet the password rules.',
  'These checks run in the browser before any data is sent. The test cases are listed in {T}.', 'Account Creation Form Validation', [
    ['Enter an email without "@"', 'Email: abc.gmail.com', 'Form not submitted; email error shown', '"Please include an \'@\' in the email address. \'abc.gmail.com\' is missing an \'@\'."'],
    ['Enter a password without a capital letter', 'Password: abcdefgh', 'Error shown and account not created', '"Password must include at least 1 capital letter."'],
    ['Enter a password without a number', 'Password: Abcdefgh', 'Error shown and account not created', '"Password must include at least 1 number."'],
    ['Enter a password without a special character', 'Password: Abcdefg1', 'Error shown and account not created', '"Password must include at least 1 special character."'],
  ]))

content.push(...func(3, 'Sign-up, Email Confirmation and Onboarding', 'To ensure that a new user can create an account, must confirm the email before signing in, and is taken to onboarding after confirmation.',
  'The test cases are listed in {T}.', 'Sign-up, Email Confirmation and Onboarding', [
    ['Create a new account', 'Full name: Test Signup\nEmail: hubook.maimoona@gmail.com\nPassword: Signup@2026', 'Account created and confirmation email sent', 'Message "Check your email to confirm your account, then sign in."; confirmation email received'],
    ['Sign in before confirming the email', 'Email: hubook.maimoona@gmail.com\nPassword: Signup@2026', 'Sign-in refused', 'Error "Email not confirmed"'],
    ['Open the confirmation link', 'Link from the confirmation email', 'User signed in and sent to onboarding', 'Signed in and redirected to /onboarding with the name "Test Signup" pre-filled'],
    ['Skip onboarding', 'Click "Skip for now"', 'Learner dashboard is displayed', 'Redirected to /dashboard showing "Welcome Test Signup"; onboarding marked complete'],
  ]))

content.push(...func(4, 'Protected Page Access', 'To ensure that dashboard pages cannot be opened without signing in and that learners cannot open admin pages.',
  'The test cases are listed in {T}.', 'Protected Page Access', [
    ['Open the learner dashboard while signed out', 'URL: /dashboard', 'Redirected to the login page', 'Redirected to /login'],
    ['Open the admin dashboard while signed out', 'URL: /dashboard/admin', 'Redirected away from the admin page', 'Redirected (not served)'],
    ['Open the admin dashboard as a learner', 'Learner session\nURL: /dashboard/admin', 'Redirected to the learner dashboard', 'Redirected to /dashboard'],
  ]))

content.push(...func(5, 'Study Material Upload', 'To ensure that learners can upload PDF study material and that other files are rejected with a clear message.',
  'Test cases 3 to 5 were sent to the upload API from the browser, because the browser upload control used for testing cannot attach files larger than 10 MB. The test cases are listed in {T}.', 'Study Material Upload', [
    ['Upload a Word document', 'File: Tasks to do.docx (18 KB)', 'File rejected with an error message', '"Only PDF files are accepted." shown; no document added'],
    ['Upload a valid PDF', 'File: History_of_Pakistan.pdf (13 KB, 5 pages)', 'File processed and listed as ready', 'Button showed "Processing..."; card "History_of_Pakistan.pdf, 5 pages, READY" added; count changed from 2 to 3 documents'],
    ['Upload a text file renamed to .pdf', 'File: fake.pdf (plain text, type application/pdf)', 'File rejected as not a real PDF', 'HTTP 400 "The uploaded file is not a valid PDF."'],
    ['Upload a PDF larger than 10 MB', 'File: random_12MB.pdf (12 MB, type application/pdf)', 'File rejected with the size message', 'HTTP 400 "PDF files must be between 1 byte and 10 MB."'],
    ['Submit the upload without a file', 'Empty form', 'Request rejected', 'HTTP 400 "Attach a PDF file in the file field."'],
  ]))

content.push(...func(6, 'Study Material Deletion', 'To ensure that a learner can delete an uploaded PDF after confirming, and that past interview results from that PDF are kept.',
  'The test cases are listed in {T}.', 'Study Material Deletion', [
    ['Click the delete icon on a PDF', 'Document: History_of_Pakistan.pdf', 'Confirmation is requested', 'Confirmation "Delete "History_of_Pakistan.pdf" and its generated questions?"'],
    ['Confirm the deletion', 'Click OK', 'Document removed from My Content', 'Card removed; document count changed from 3 to 2'],
    ['Open an earlier interview made from the deleted PDF', 'Session with 2 answered questions', 'Past answers are still available', 'Session opened with its 2 answered questions'],
  ]))

content.push(...func(7, 'Interview Generation from Uploaded PDF', 'To ensure that an interview is generated from the uploaded PDF, that every question comes from the PDF, and that the interview screen shows the question and its controls.',
  'The PDF was uploaded again and a new interview was generated. The test cases are listed in {T}.', 'Interview Generation from Uploaded PDF', [
    ['Click "Generate interview" on the uploaded PDF', 'Document: History_of_Pakistan.pdf\nRequest: 8 questions, mixed difficulty', 'Interview with 8 questions opens', 'Interview opened after about 80 seconds showing "Question 1 of 8" (3 beginner, 3 intermediate, 2 advanced)'],
    ['Check that questions come from the PDF', 'The 8 generated questions', 'Every question can be answered from the PDF', 'All 8 answers found in the PDF: Aga Khan III and Dhaka; 1998 and Youm-e-Takbeer; 25 December 1876 and Karachi; A. K. Fazlul Haq; 23 March 1956; 1875 and Aligarh Muslim University; "Now or Never" and Cambridge; jasmine and markhor'],
    ['Check interview screen controls', 'Open interview session', 'Question, timer, progress, Pause, Exit, Read aloud and Record answer are shown', 'All controls shown; timer counting; progress 13% at question 1'],
    ['Check that reference answers stay hidden', 'Session data sent to the browser', 'No reference answer or rubric is sent to the learner', 'Each question contains only id, prompt, difficulty and parent_question_id'],
  ]))

content.push(...func(8, 'Answer Submission and Scoring', 'To ensure that a typed answer is saved, scored immediately against the question rubric, evaluated by the AI, and that the next question is shown.',
  'The overall score of an answer is the average of its correctness and semantic quality scores. The test cases are listed in {T}.', 'Answer Submission and Scoring', [
    ['Submit a complete answer', '"The Simla Deputation of 1906 was led by Sir Aga Khan III, and later that year the All-India Muslim League was founded in Dhaka."', 'Correctness 100; AI feedback added; next question shown', 'Correctness 100, semantic 100, overall 100; feedback "The candidate answer is completely accurate..."; question 2 shown'],
    ['Submit a weak answer', '"I do not remember the exact year or what the day is called."', 'Correctness 0 with the missing facts listed', 'Correctness 0; feedback "Review: Year of tests, Celebration name."'],
    ['Submit a partial answer', '"The national flower of Pakistan is the jasmine." (flower and animal asked)', 'Correctness 50', 'Correctness 50, semantic 50, overall 50'],
  ]))

content.push(...func(9, 'Verification Follow-up Questions', 'To ensure that a weak answer receives an easier follow-up question on the same concept, and that no more than 3 follow-ups are added to one interview.',
  'A follow-up is added when an answer scores below 50 overall. The test cases are listed in {T}.', 'Verification Follow-up Questions', [
    ['Give a long answer that misses the facts', 'Question 4 (intermediate), 75-word answer without the presenter or his position', 'Answer scored below 50; easier follow-up added', 'Overall 5; follow-up "Who was the key leader associated with the Lahore Resolution, and what was his official role in 1940?" labelled "FOLLOW-UP QUESTION · BEGINNER"; question count 8 to 9'],
    ['Give a weak answer to an advanced question', 'Question 5 (advanced)', 'Follow-up one level easier is added', 'Overall 0; follow-up "What was the official name of Pakistan after its first constitution was adopted?" labelled INTERMEDIATE; count 9 to 10'],
    ['Give a third weak answer', 'Question 6 (intermediate)', 'Third follow-up added', 'Overall 2.5; follow-up at BEGINNER level added; count 10 to 11'],
    ['Give a fourth weak answer', 'Question 7 (intermediate), overall 30', 'No fourth follow-up (limit is 3)', 'No follow-up added; count stayed at 11'],
  ]))

content.push(...func(10, 'Interview Completion and Feedback Report', 'To ensure that the interview completes after the last answer and that the feedback report shows the score, breakdown and a verdict for each weak answer.',
  'This test was run on 17 October 2026, before the score recovery rule was changed (Defect 4 in Section 5.5), so recovered scores here use the earlier rule max(original, 0.7 x follow-up). The test cases are listed in {T}.', 'Interview Completion and Feedback Report', [
    ['Finish the interview', 'Click "Finish interview" on question 11 of 11', 'Remaining answers are checked, then the report opens', '"Checking your answers..." shown, then redirected to the feedback page with "Session complete"'],
    ['Check the session score', '8 original questions and 3 follow-ups', 'Score averages original questions only, using recovered scores', '"390 / 800 Points · 49%"; session score 48.75 = (100+0+100+5+70+35+30+50) / 8; "8 questions · 3 follow-ups"'],
    ['Check the score breakdown', 'Correctness and semantic quality', 'Both percentages shown', 'Correctness 38%, Semantic quality 39%'],
    ['Check a recovered answer', 'Question 5 with a correct follow-up (100)', 'Verdict "knows the concept"; score recovered from the follow-up', '"70 / 100, recovered from 0, VERIFIED: KNOWS THE CONCEPT"'],
    ['Check a long but weak answer', 'Question 4 with a weak follow-up', 'Verdict "unsupported"', '"UNSUPPORTED ANSWER: A long first answer missed the key concepts, and the follow-up confirmed it."'],
    ['Check a weak answer after the follow-up limit', 'Question 7', 'Verdict "not verified"', '"NOT VERIFIED"'],
  ]))

content.push(...func(11, 'Practice History', 'To ensure that the history page lists every session with its status and score, and shows the correct average.',
  'The test cases are listed in {T}.', 'Practice History', [
    ['Open Practice History', 'Learner with 13 completed sessions', 'Count and average of completed sessions shown', '"13 completed sessions · Average score: 54%" (average calculated from the API: 54.49)'],
    ['Check the newest session', 'Session finished in Functional Test 10', 'Listed first with its score', '"Document: History_of_Pakistan.pdf · 11 questions · Complete · 49"'],
    ['Check an unfinished session', 'Session left in progress', 'Shown as in progress', '"8 questions · In progress · Resume"'],
  ]))

content.push(...func(12, 'Curated Practice Setup', 'To ensure that a learner can choose a question bank, difficulty and number of questions, and cannot request more questions than are available.',
  'The test cases are listed in {T}.', 'Curated Practice Setup', [
    ['Open curated practice', 'Topic: Data Structures and Algorithms\nDifficulty: Mixed', 'Number of available questions shown', '"3 questions available for this topic and difficulty."'],
    ['Change the difficulty', 'Difficulty: Beginner', 'Available count updates', '"0 questions available for this topic and difficulty."'],
    ['Request more questions than available', 'Number of questions: 8', 'Interview not started; message shown', '"Only 3 questions are available for this topic and difficulty."'],
    ['Start a valid interview', 'Number of questions: 3', 'Interview with 3 questions starts', 'Interview opened with 3 intermediate questions; all 3 answers evaluated; score 60'],
  ]))

content.push(...func(13, 'Interview Draft, Pause, Exit and Resume', 'To ensure that an unsent answer survives a page reload and that a learner can pause, exit and later resume an interview.',
  'The test cases are listed in {T}.', 'Interview Draft, Pause, Exit and Resume', [
    ['Reload the page with an unsent answer', 'Draft "Draft: merge sort is O(n log n)" on question 2', 'Draft and position kept', 'After reload: "Question 2 of 3" with the draft still in the answer box'],
    ['Click Pause', 'Timer at 00:53', 'Timer stops; button changes to Resume', 'Timer stayed at 00:53 for 5 seconds; button showed "Resume"'],
    ['Click Exit', 'Interview in progress', 'Confirmation dialog shown', 'Dialog "Exit this interview? Your progress is saved. You can resume this interview later." with Keep working and Exit interview'],
    ['Confirm exit', 'Click "Exit interview"', 'Learner returns to the dashboard', 'Redirected to /dashboard; session listed under "Sessions to resume"'],
    ['Resume from the dashboard', 'Click the session under "Sessions to resume"', 'Interview reopens at the next question', 'Reopened at "Question 2 of 3" with the draft kept'],
  ]))

content.push(...func(14, 'Profile Editing', 'To ensure that a learner can update profile details and that the changes are saved and displayed.',
  'The test cases are listed in {T}.', 'Profile Editing', [
    ['Edit and save the profile', 'Target role: Software Engineer\nProfession: Computer Science Student\nExperience: Entry level\nStage: Job seeker\nInterests: Software engineering, System design', 'Profile saved', 'Profile page shows all new values; GET /api/profile returns the same values'],
  ]))

content.push(...func(15, 'Read Aloud and Speech Transcription', 'To ensure that questions can be converted to speech and that recorded speech is converted to text, with invalid audio rejected.',
  'No microphone was available during testing, so the speech services were called from the signed-in page. The speech produced by Piper was used as the spoken answer for Whisper. The test cases are listed in {T}.', 'Read Aloud and Speech Transcription', [
    ['Convert text to speech', 'Text: "Pakistan came into existence on 14 August 1947, and Quaid-e-Azam became the first Governor-General."', 'WAV audio returned', 'HTTP 200, audio/wav, 297,120 bytes, in 3.3 seconds'],
    ['Transcribe the spoken sentence', 'The WAV produced above', 'Transcript returned', 'HTTP 200 in 4.8 seconds: "Pakistan came into existence on 14 August 1947, and Kuwaiti Azim became the first governor general." (only the name was misheard)'],
    ['Transcribe audio with no speech', 'File: chime_10sec.wav (10 s chime)', 'Rejected with an error message', '"Whisper returned an empty transcript."'],
    ['Transcribe an empty recording', 'Empty audio file', 'Rejected', 'HTTP 400 "The recorded audio is empty."'],
    ['Request speech for empty or very long text', 'Blank text; 2,001 characters', 'Rejected', 'HTTP 400 "Text is required."; HTTP 400 "Text must be 2,000 characters or fewer."'],
  ]))

content.push(...func(16, 'Admin Dashboard Statistics', 'To ensure that the admin dashboard shows correct system statistics.',
  'The test cases are listed in {T}.', 'Admin Dashboard Statistics', [
    ['Open the admin dashboard', 'Admin session', 'Users, banks, questions, interviews and average score shown', '7 total users, 7 active (30 days), 3 question banks, 34 questions, 23 interviews completed this week, 61% average score'],
    ['Check the counts against the data', 'Banks: Data Structures and Algorithms (3), DevOps (30), System Design (1)', 'Question count equals the sum of bank questions', '34 = 3 + 30 + 1'],
    ['Check recent activity', 'Learner sessions completed the same day', 'Recent sessions listed', 'Recent sessions list shows the learner\'s sessions with 60% and 49%'],
  ]))

content.push(...func(17, 'Question Bank Creation with CSV Import', 'To ensure that an admin can create a question bank by importing questions from a CSV file.',
  'The test cases are listed in {T}.', 'Question Bank Creation with CSV Import', [
    ['Save with an empty form', 'Bank name empty', 'Save blocked', 'Browser message "Please fill out this field." on Bank name'],
    ['Import the CSV file', 'Bank name: Computer Networks (Test)\nFile: computer_networks_question_bank.csv', 'All questions loaded for review', '"Imported 30 questions. Review them below, then save."; heading "Questions (30)"'],
    ['Save the bank', 'Click "Save bank with 30 questions"', 'Bank created with 30 questions', '"Computer Networks (Test)" was saved; 30 questions (10 beginner, 12 intermediate, 8 advanced)'],
    ['Check correct-word points', 'Question with 3 correct words; question with 2', 'Points split equally', '33.33 points per word; 50 points per word'],
  ]))

content.push(...func(18, 'Question Bank Management', 'To ensure that an admin can rename a bank, edit, add, delete and restore questions, and that banks and questions used in interviews are archived instead of deleted.',
  'For test cases 5 to 7, one answer was first saved to the LAN question so that it counts as used. The test cases are listed in {T}.', 'Question Bank Management', [
    ['Rename the bank', 'New name: Computer Networks (Test Bank)', 'Name saved', '"Bank details saved."'],
    ['Edit a question', 'LAN question: new wording and a third correct word "home or office"', 'Question saved with new points', '"Question saved."; 3 correct words at 33.33 points each'],
    ['Add a question', '"What is the purpose of the Domain Name System (DNS)?" with 2 correct words', 'Question added', '"Question added."; questions 30 to 31; 50 points per word'],
    ['Delete an unused question', 'DNS question', 'Question removed', 'Dialog explained the rule; "Question deleted."; questions 31 to 30'],
    ['Delete a used question', 'LAN question (already answered)', 'Question archived, not deleted', '"This question was used in past interviews, so it was archived instead of deleted."; shown under Archived with a Restore button'],
    ['Restore the archived question', 'Click Restore', 'Question active again', '"Question restored — learners can practise it again."'],
    ['Delete the used bank', 'Computer Networks (Test Bank)', 'Bank archived and hidden from learners', 'Dialog "Archive this question bank?"; "was archived. Learners no longer see it, but their past results are kept."; bank removed from the learner topic list'],
  ]))

content.push(...func(19, 'User Management', 'To ensure that an admin can view, search, filter, promote, demote and delete users, but cannot change or delete their own account.',
  'The test cases are listed in {T}.', 'User Management', [
    ['Open the Users page', 'Admin session', 'All users listed with role and activity', '7 users with role, joined date, last active date, sessions, PDFs and status; own row "Test Admin (you)" has no Make admin or Delete buttons'],
    ['Search and filter users', 'Search "juri"; filter "Inactive 60+ days"', 'Matching users shown', 'Search showed only Juri; inactive filter showed "No users match."'],
    ['Promote a learner to admin', 'Throwaway User: Make admin', 'Role changed to admin', '"Throwaway User is now an admin."'],
    ['Demote the admin back to learner', 'Throwaway User: Remove admin', 'Role changed to user', '"Throwaway User is now a regular user."'],
    ['Change own role or delete own account', 'Requests for the signed-in admin\'s own account', 'Both refused', 'HTTP 400 "You cannot change your own role."; HTTP 400 "You cannot delete your own account."'],
    ['Delete a user', 'Throwaway User (mustafvi.services@gmail.com)', 'Account permanently deleted after confirmation', 'Dialog "Delete this account? This permanently deletes the account, all interview history, and every uploaded PDF."; account removed (6 accounts remain)'],
  ]))

content.push(...func(20, 'Question Analytics', 'To ensure that the analytics page shows the lowest-scoring bank questions first and links each one to its editor.',
  'The test cases are listed in {T}.', 'Question Analytics', [
    ['Open Analytics', 'Admin session', 'Bank questions listed from lowest to highest average score', '30 questions sorted from 20% to 100%, each with attempts and most-missed words'],
    ['Check which questions are included', 'All listed questions', 'Only question bank questions, no PDF questions', 'Only DevOps, Data Structures and Algorithms and System Design questions listed'],
    ['Click "Edit question"', 'Lowest-scoring question: "How should you manage secrets such as passwords and API keys in a pipeline?"', 'Bank editor opens on that question', 'DevOps bank opened with that question expanded'],
  ]))

// ---------------- 5.3 Business rules ----------------
content.push(h2('5.3 Business Rules Testing'))
content.push(body('Business rules were tested with the decision table technique. Each table lists the conditions as inputs and the actions as outputs, and each column is one rule. Y means the condition is true or the action happens, N means it is false or does not happen, and "-" means the condition does not matter. The rules below are taken from the implemented system and were exercised by the unit and functional tests in Sections 5.1 and 5.2.'))

content.push(...rule(1, 'Authentication Required for Protected Features', 'All dashboard pages and application APIs require a signed-in user. Signed-out visitors are sent to the login page, and signed-out API calls are refused.',
  'The decision table is given in {T}.', 'Access Control Authentication', 4, [
    ['User signed in', 'Y', 'N', 'Y', 'N'],
    ['Request is for a dashboard page', 'Y', 'Y', 'N', 'N'],
    ['Request is for an application API', 'N', 'N', 'Y', 'Y'],
  ], [
    ['Allow access', 'Y', 'N', 'Y', 'N'],
    ['Redirect to /login', 'N', 'Y', 'N', 'N'],
    ['Return HTTP 401 "Please sign in to continue."', 'N', 'N', 'N', 'Y'],
  ]))

content.push(...rule(2, 'Admin-Only Pages and APIs', 'Only users with the admin role can open admin pages or call admin APIs. A learner is redirected from admin pages and receives HTTP 403 from admin APIs.',
  'The decision table is given in {T}.', 'Role-Based Admin Access', 4, [
    ['User role is admin', 'Y', 'N', 'Y', 'N'],
    ['Request is for an admin page', 'Y', 'Y', 'N', 'N'],
    ['Request is for an admin API', 'N', 'N', 'Y', 'Y'],
  ], [
    ['Allow access', 'Y', 'N', 'Y', 'N'],
    ['Redirect to /dashboard', 'N', 'Y', 'N', 'N'],
    ['Return HTTP 403', 'N', 'N', 'N', 'Y'],
  ]))

content.push(...rule(3, 'Email Confirmation and Onboarding', 'A new account must confirm its email before it can sign in. After the first sign-in, the user is sent to onboarding until they complete or skip it.',
  'The decision table is given in {T}.', 'Email Confirmation and Onboarding', 3, [
    ['Email confirmed', 'N', 'Y', 'Y'],
    ['Onboarding completed or skipped', '-', 'N', 'Y'],
  ], [
    ['Refuse sign-in: "Email not confirmed"', 'Y', 'N', 'N'],
    ['Show onboarding', 'N', 'Y', 'N'],
    ['Show learner dashboard', 'N', 'N', 'Y'],
  ]))

content.push(...rule(4, 'PDF Upload Acceptance', 'A study material file is stored and indexed only if it is between 1 byte and 10 MB, has the PDF type, starts with the PDF signature and contains extractable text.',
  'The checks run in the order listed. The decision table is given in {T}.', 'PDF Upload Acceptance', 5, [
    ['Size between 1 byte and 10 MB', 'Y', 'N', 'Y', 'Y', 'Y'],
    ['MIME type is application/pdf', 'Y', '-', 'N', 'Y', 'Y'],
    ['File starts with "%PDF-"', 'Y', '-', '-', 'N', 'Y'],
    ['PDF contains extractable text', 'Y', '-', '-', '-', 'N'],
  ], [
    ['Store, index and mark Ready', 'Y', 'N', 'N', 'N', 'N'],
    ['Reject: "PDF files must be between 1 byte and 10 MB."', 'N', 'Y', 'N', 'N', 'N'],
    ['Reject: "Only PDF files are accepted."', 'N', 'N', 'Y', 'N', 'N'],
    ['Reject: "The uploaded file is not a valid PDF."', 'N', 'N', 'N', 'Y', 'N'],
    ['Reject: "The PDF contains no extractable text."', 'N', 'N', 'N', 'N', 'Y'],
  ]))

content.push(...rule(5, 'Password Policy for New Accounts', 'A new password must have at least 8 characters, 1 capital letter, 1 number and 1 special character. The first rule that fails decides the message shown.',
  'The decision table is given in {T}.', 'Password Policy', 5, [
    ['At least 8 characters', 'Y', 'N', 'Y', 'Y', 'Y'],
    ['Contains a capital letter', 'Y', '-', 'N', 'Y', 'Y'],
    ['Contains a number', 'Y', '-', '-', 'N', 'Y'],
    ['Contains a special character', 'Y', '-', '-', '-', 'N'],
  ], [
    ['Accept password', 'Y', 'N', 'N', 'N', 'N'],
    ['Show "at least 8 characters" error', 'N', 'Y', 'N', 'N', 'N'],
    ['Show "1 capital letter" error', 'N', 'N', 'Y', 'N', 'N'],
    ['Show "1 number" error', 'N', 'N', 'N', 'Y', 'N'],
    ['Show "1 special character" error', 'N', 'N', 'N', 'N', 'Y'],
  ]))

content.push(...rule(6, 'Curated Interview Question Count', 'A curated interview starts only if the requested number of questions is a whole number greater than zero and no more than the number of active questions for the chosen topic and difficulty.',
  'The decision table is given in {T}.', 'Curated Interview Question Count', 3, [
    ['Requested count is a whole number > 0', 'Y', 'Y', 'N'],
    ['Requested count <= available questions', 'Y', 'N', '-'],
  ], [
    ['Start interview with the requested count', 'Y', 'N', 'N'],
    ['Show "Only N questions are available for this topic and difficulty."', 'N', 'Y', 'N'],
    ['Reject: "Enter a whole number of questions greater than zero."', 'N', 'N', 'Y'],
  ]))

content.push(...rule(7, 'Verification Follow-up Creation', 'After an answer is evaluated, an easier follow-up question on the same concept is added only if the AI evaluation succeeded, the answer scored below 50 overall, the answer was not itself to a follow-up, and fewer than 3 follow-ups exist in the interview.',
  'The decision table is given in {T}.', 'Verification Follow-up Creation', 5, [
    ['AI evaluation succeeded', 'Y', 'N', 'Y', 'Y', 'Y'],
    ['Overall score < 50', 'Y', '-', 'N', 'Y', 'Y'],
    ['Question is an original (not a follow-up)', 'Y', '-', '-', 'N', 'Y'],
    ['Fewer than 3 follow-ups in the interview', 'Y', '-', '-', '-', 'N'],
  ], [
    ['Add a follow-up one difficulty level easier', 'Y', 'N', 'N', 'N', 'N'],
    ['No follow-up', 'N', 'Y', 'Y', 'Y', 'Y'],
  ]))

content.push(...rule(8, 'Verification Verdict and Score Recovery', 'An answer scoring below 50 is weak. Its verdict depends on its follow-up question: a follow-up scoring 50 or more proves the learner knows the concept and raises the original score to original + 0.7 x follow-up (at most 100); a weak follow-up confirms the gap, or marks the answer unsupported when the original answer was 60 or more words but missed most required facts.',
  'The decision table is given in {T}.', 'Verification Verdict and Score Recovery', 5, [
    ['Original overall score >= 50', 'Y', 'N', 'N', 'N', 'N'],
    ['Follow-up answered', '-', 'N', 'Y', 'Y', 'Y'],
    ['Follow-up score >= 50', '-', '-', 'Y', 'N', 'N'],
    ['Original answer >= 60 words and correctness < 50', '-', '-', '-', 'N', 'Y'],
  ], [
    ['No verdict; keep original score', 'Y', 'N', 'N', 'N', 'N'],
    ['Verdict not_verified', 'N', 'Y', 'N', 'N', 'N'],
    ['Verdict knows_concept; add 0.7 x follow-up score', 'N', 'N', 'Y', 'N', 'N'],
    ['Verdict gap_confirmed', 'N', 'N', 'N', 'Y', 'N'],
    ['Verdict unsupported', 'N', 'N', 'N', 'N', 'Y'],
  ]))

content.push(...rule(9, 'Admin Question Validation', 'A question bank question is saved only if it has a valid difficulty (beginner, intermediate or advanced), question text, a reference answer and at least one correct word. Each distinct correct word receives 100 / count points.',
  'The decision table is given in {T}.', 'Admin Question Validation', 3, [
    ['Valid difficulty, question text and reference answer', 'Y', 'N', 'Y'],
    ['At least one correct word', 'Y', '-', 'N'],
  ], [
    ['Save question with equal word weights', 'Y', 'N', 'N'],
    ['Reject: "Every question needs a difficulty, question text, and reference answer."', 'N', 'Y', 'N'],
    ['Reject: "Every question needs at least one correct word."', 'N', 'N', 'Y'],
  ]))

content.push(...rule(10, 'Delete or Archive Banks and Questions', 'A question that learners have answered, or a bank that has been used in an interview, is archived (hidden from learners, history kept) instead of deleted. Unused questions and banks are deleted permanently.',
  'The decision table is given in {T}.', 'Delete or Archive Banks and Questions', 4, [
    ['Target is a question', 'Y', 'Y', 'N', 'N'],
    ['Target is a bank', 'N', 'N', 'Y', 'Y'],
    ['Used in an interview', 'N', 'Y', 'N', 'Y'],
  ], [
    ['Delete permanently', 'Y', 'N', 'Y', 'N'],
    ['Archive and keep learner history', 'N', 'Y', 'N', 'Y'],
  ]))

content.push(...rule(11, 'Admin Self-Protection', 'An admin can change the role of, or delete, any other account, but never their own.',
  'The decision table is given in {T}.', 'Admin Self-Protection', 4, [
    ['Target is the signed-in admin', 'N', 'N', 'Y', 'Y'],
    ['Action is a role change', 'Y', 'N', 'Y', 'N'],
    ['Action is an account delete', 'N', 'Y', 'N', 'Y'],
  ], [
    ['Perform the action', 'Y', 'Y', 'N', 'N'],
    ['Reject: "You cannot change your own role."', 'N', 'N', 'Y', 'N'],
    ['Reject: "You cannot delete your own account."', 'N', 'N', 'N', 'Y'],
  ]))

content.push(...rule(12, 'Interview Session Ownership', 'An interview session can only be read, answered or deleted by the user who started it. Requests for another user\'s session are answered as if the session does not exist.',
  'The decision table is given in {T}.', 'Interview Session Ownership', 3, [
    ['User signed in', 'Y', 'Y', 'N'],
    ['Session belongs to the user', 'Y', 'N', '-'],
  ], [
    ['Return or change the session', 'Y', 'N', 'N'],
    ['Return HTTP 404 "Session not found."', 'N', 'Y', 'N'],
    ['Return HTTP 401', 'N', 'N', 'Y'],
  ]))

// ---------------- 5.4 Integration testing ----------------
content.push(h2('5.4 Integration Testing'))
content.push(body('Integration testing checks that the modules of the system work together correctly. It focuses on the interfaces and the data that flow between the frontend, the Next.js server, Supabase (authentication, database and storage), the OpenRouter AI service and the local speech services. The flows below were executed end to end on the running system.'))

content.push(...integ(1, 'Sign-in and Access Control Flow (Frontend <-> Supabase Auth <-> Proxy <-> Database)', 'To ensure that a signed-in session is recognised by the proxy and the APIs, and that the user\'s role from the database controls access.',
  'The test cases are listed in {T}.', 'Sign-in and Access Control Flow', [
    ['User signs in (Frontend -> Supabase Auth)', 'Email: mustafvimaimoona@gmail.com\nPassword: Auxilio@25', 'Session created and user redirected', 'Signed in and redirected to /dashboard'],
    ['Proxy checks the session (Proxy -> Supabase Auth)', 'Request for /dashboard with session cookie', 'Dashboard page served', 'Learner dashboard rendered'],
    ['Profile read (API -> Database)', 'GET /api/profile', 'Profile returned with onboarding status', 'Profile c40f1e17... returned with onboarding_completed: true'],
    ['Role check on admin page (Proxy -> profiles.role)', 'Learner opens /dashboard/admin', 'Learner redirected', 'Redirected to /dashboard'],
    ['Role check on admin API (requireAdmin -> Database)', 'Learner calls GET /api/admin/stats', 'HTTP 403', 'HTTP 403'],
    ['APIs without a session', 'Signed out: GET /api/sessions, /api/profile, /api/documents, /api/admin/stats; POST /api/speech/transcribe', 'HTTP 401 for every request', 'HTTP 401 "Please sign in to continue." for all 5 requests'],
  ]))

content.push(...integ(2, 'Sign-up to Dashboard Flow (Frontend <-> Supabase Auth <-> Email <-> Database)', 'To ensure that a new account is created in Supabase Auth, confirmed by email, given a profile in the database and taken through onboarding.',
  'The test cases are listed in {T}.', 'Sign-up to Dashboard Flow', [
    ['Submit sign-up (Frontend -> Supabase Auth)', 'Test Signup / hubook.maimoona@gmail.com / Signup@2026', 'Unconfirmed account created; email sent', '"Check your email to confirm your account, then sign in."; email received'],
    ['Sign-in before confirmation (Frontend -> Supabase Auth)', 'Same credentials', 'Refused', '"Email not confirmed"'],
    ['Confirm email (Email link -> /auth/callback)', 'Confirmation link', 'Session created; redirect to onboarding', 'Signed in at /onboarding'],
    ['Profile created (Supabase Auth -> profiles)', 'GET /api/profile', 'Profile row with learner role and onboarding not complete', 'Profile 2907563b... with onboarding_completed: false; admin API returns 403'],
    ['Skip onboarding (Frontend -> PATCH /api/profile)', 'Click "Skip for now"', 'Onboarding marked complete; dashboard shown', 'onboarding_completed: true; "Welcome Test Signup"'],
  ]))

content.push(...integ(3, 'PDF to Interview Flow (Frontend <-> Documents API <-> PDF Parser <-> OpenRouter <-> Supabase)', 'To ensure that an uploaded PDF passes through text extraction, embedding, storage, retrieval and question generation, and becomes an interview session.',
  'The test cases are listed in {T}.', 'PDF to Interview Flow', [
    ['Upload PDF (Frontend -> POST /api/documents)', 'History_of_Pakistan.pdf', 'Document record created', 'Document card added to My Content'],
    ['Extract text (Server -> pdf-parse)', '5-page PDF', 'Text extracted page by page', 'Page count 5 stored'],
    ['Embed and store chunks (Server -> OpenRouter -> Supabase)', 'Extracted chunks', 'Embeddings stored; document marked ready', 'Status "ready" returned by GET /api/documents'],
    ['Generate questions (POST /api/documents/{id}/questions -> vector search -> OpenRouter)', 'count: 8, difficulty: mixed', '8 grounded questions saved under a generated topic', '8 questions saved under topic "Document: History_of_Pakistan.pdf (8d5fca4f)"'],
    ['Create session (Frontend -> POST /api/sessions)', 'Generated topic', 'Session created with 8 question ids', 'Session d66e7523... created with status in_progress and 8 questions'],
    ['Open interview (Frontend -> GET /api/sessions/{id})', 'Session id in URL', 'Question 1 of 8 displayed', 'Question 1 of 8 displayed'],
  ]))

content.push(...integ(4, 'Answer Evaluation and Verification Flow (Frontend <-> Answers API <-> Scoring <-> OpenRouter <-> Database)', 'To ensure that each answer is scored, evaluated by the AI, given a follow-up when weak, and that the completed session receives verdicts and a final score.',
  'The test cases are listed in {T}.', 'Answer Evaluation and Verification Flow', [
    ['Save answer (Frontend -> POST /api/sessions/{id}/answers)', 'Weak answer to question 5', 'Answer stored with rubric score; evaluation pending', 'Correctness 0; evaluation_status "pending"'],
    ['Evaluate answer (Evaluate API -> OpenRouter)', 'Same answer', 'Semantic score and feedback stored', 'Semantic 0, overall 0; evaluation_status "completed"'],
    ['Insert follow-up (Evaluate API -> insert_follow_up_question)', 'Overall 0 < 50; 1 follow-up so far', 'Easier follow-up inserted into the session', 'Intermediate follow-up added to question_ids; screen showed "Question 7 of 10"'],
    ['Answer follow-up and evaluate', 'Correct answer to the follow-up', 'Follow-up scored', 'Correctness 100, semantic 100, overall 100'],
    ['Complete session (completeSession -> verification)', 'Last answer evaluated', 'Verdicts and final score saved', 'Status "completed"; question 5 verdict knows_concept with recovered score 70; session score 48.75'],
    ['Show report (Frontend -> GET /api/sessions/{id})', 'Feedback page', 'Report matches stored results', '"390 / 800 Points · 49%"; verdict labels shown per question'],
  ]))

content.push(...integ(5, 'Speech Flow (Frontend <-> Speech APIs <-> Piper <-> Whisper <-> Answers API)', 'To ensure that speech generated by Piper can be transcribed by Whisper, and that a voice answer is stored with its source and recording details.',
  'The test cases are listed in {T}.', 'Speech Flow', [
    ['Generate speech (POST /api/speech/synthesize -> Piper)', 'Sentence about 14 August 1947', 'WAV audio returned', 'HTTP 200, audio/wav, 297,120 bytes'],
    ['Transcribe speech (POST /api/speech/transcribe -> Whisper)', 'WAV from Piper', 'Transcript returned', 'HTTP 200; sentence transcribed (only "Quaid-e-Azam" misheard)'],
    ['Save a voice answer (POST /api/sessions/{id}/answers)', 'answerSource: voice; metadata: 6 s, audio/webm', 'Answer stored as voice with metadata', 'answer_source "voice"; voice_metadata stored; correctness 100'],
    ['Reject an invalid answer source', 'answerSource: text', 'Request refused', 'HTTP 400 "The answer source is invalid."'],
  ]))

content.push(...integ(6, 'Question Bank to Learner Flow (Admin UI <-> Admin APIs <-> Database <-> Learner APIs)', 'To ensure that a bank created by an admin is stored with correct scoring rules, can be practised, and disappears for learners once archived.',
  'The test cases are listed in {T}.', 'Question Bank to Learner Flow', [
    ['Import and save bank (Admin UI -> POST /api/admin/banks)', 'computer_networks_question_bank.csv', 'Bank and 30 questions stored', 'Bank 45661c63... with 30 active questions'],
    ['Store correct-word points (parseQuestionInput -> Database)', 'Questions with 2 and 3 correct words', 'Equal points per word', '50 and 33.33 points per word'],
    ['Practise the bank (POST /api/sessions)', 'Topic: the new bank, 30 questions', 'Session created from the bank', 'Session created with 30 questions'],
    ['Score an answer against the edited question', 'Answer containing all 3 correct words', 'Correctness 100', 'Correctness 100; all 3 words matched'],
    ['Archive bank (DELETE /api/admin/banks/{id})', 'Bank used in a session', 'Bank archived; hidden from learners', 'Bank archived; GET /api/topics no longer lists it; dashboard back to 3 banks and 34 questions'],
  ]))

content.push(...integ(7, 'Study Material Deletion Flow (Frontend <-> Documents API <-> Storage <-> Database)', 'To ensure that deleting a PDF removes it for the learner, keeps their interview history, and does not expose its questions to other learners.',
  'This flow was run after the fix described in Section 5.5. The test cases are listed in {T}.', 'Study Material Deletion Flow', [
    ['Prepare data (Documents API -> OpenRouter -> Sessions API)', 'History_of_Pakistan.pdf; 2 generated questions; 1 answered', 'Document ready; interview with 1 answer', 'Document ready; session created; answer saved'],
    ['Delete document (Frontend -> DELETE /api/documents/{id})', 'The uploaded PDF', 'Document removed', 'HTTP 200; GET /api/documents returns no documents'],
    ['Keep answered question (Documents API -> questions)', 'The answered and the unanswered question', 'Answered question kept but inactive; unanswered question removed', 'Answered question: document_id null, is_active false; unanswered question removed'],
    ['Read old interview (GET /api/sessions/{id})', 'Interview made from the deleted PDF', 'Interview and answer still available', 'HTTP 200 with its answered question and answer'],
    ['Check curated topics (GET /api/topics)', 'Any learner', 'Questions from deleted PDFs are not listed', 'Only Data Structures and Algorithms, DevOps and System Design listed'],
  ]))

// ---------------- 5.5 Defects found and fixed ----------------
content.push(h2('5.5 Defects Found and Fixed During Testing'))
{
  const label = nextTable()
  content.push(body(`Testing found four defects. Each was fixed and the affected tests were run again; all of them passed after the fix. The defects are summarised in ${label}.`))
  content.push(caption(label, 'Defects Found and Fixed'))
  content.push(table(['No.', 'Defect', 'Cause', 'Fix', 'Retest Result'], [
    [1, 'Uploading a 12 MB PDF returned HTTP 500 "Failed to parse body as FormData." instead of the size message', 'The Next.js proxy limits request bodies to 10 MB, so the upload was cut off before the size check ran', 'Proxy limit raised to 11 MB; oversized uploads return the size message; the page checks the size before uploading', 'HTTP 400 "PDF files must be between 1 byte and 10 MB." (Functional Test 5, case 4)'],
    [2, 'Weak answers received no AI feedback and no follow-up question', 'The AI evaluation with a follow-up took 35 to 56 seconds on the free model, but the request was stopped after 45 seconds', 'Time limit raised to 90 seconds; evaluation errors are now logged', 'Follow-ups created and verdicts given (Functional Tests 9 and 10)'],
    [3, 'Questions from a deleted PDF appeared in Curated Practice for every learner', 'Answered questions were detached from the deleted PDF but stayed active, so they were treated as a question bank', 'Detached questions are set inactive; 26 affected questions were corrected in the database', 'After a new PDF deletion the answered question is inactive and Curated Practice lists only the real banks (Integration Test 7)'],
    [4, 'A learner who passed the follow-up got no reward when the original score was higher than 0.7 x the follow-up score (original 45, follow-up 60 stayed at 45)', 'The recovered score used max(original, 0.7 x follow-up) instead of adding the follow-up reward to the original', 'Recovered score changed to original + 0.7 x follow-up, capped at 100', 'Original 45 with follow-up 60 now recovers 87 (Unit Test 7, case 3)'],
  ], [6, 26, 26, 24, 18]))
  content.push(spacer())
}

const doc = new Document({
  creator: 'Auxilio AI',
  title: 'Chapter 5: Testing and Evaluation',
  styles: {
    default: { document: { run: { font: FONT, size: 24, color: BLACK }, paragraph: { spacing: { line: LINE } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 32, bold: true, color: BLACK }, paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 0, after: 240, line: LINE }, outlineLevel: 0, keepNext: true } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true, color: BLACK }, paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 240, after: 120, line: LINE }, outlineLevel: 1, keepNext: true } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 26, bold: true, color: BLACK }, paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 200, after: 120, line: LINE }, outlineLevel: 2, keepNext: true } },
    ],
  },
  sections: [{
    properties: {
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }, pageNumbers: { start: 1 } },
    },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT] })] })] }) },
    children: content,
  }],
})

const out = process.argv[2]
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(out, buf); console.log('written', out, 'tables:', tableNo) })
