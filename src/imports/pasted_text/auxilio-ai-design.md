Here is the complete **Auxilio AI** design system based on your vision, strictly adhering to your palette: **#EFF0F4** (Cloud White), **#6192FC** (Electric Blue), **#11358B** (Deep Navy), **#C7EF66** (Signal Lime).

---

## 1. Authentication Flow

### Login Screen (User Mode)
**Layout**: Full-screen **#11358B** background with subtle animated gradient orbs ( **#6192FC** at 15% opacity ) floating slowly to suggest "AI processing."

**Center Card** (max-w-md):
- **Background**: **#EFF0F4** (not pure white - softer on eyes)
- **Border-radius**: 24px (rounded-3xl)
- **Shadow**: `0 25px 50px -12px rgba(17, 53, 139, 0.5)`

**Form Elements**:
- **Inputs**: White bg, border **#6192FC/30**, focus ring **#C7EF66** (lime focus states are unique and on-brand)
- **Primary Button**: **#C7EF66** background, **#11358B** text (bold), full width, rounded-xl
- **Secondary Link**: "Create account" in **#6192FC** with underline on hover

**Left Side Content** (Desktop only, like your first image):
- Headline: "Master your interview with AI that adapts to you"
- Checkmarks in **#C7EF66**: 
  - "Upload study materials or practice curated questions"
  - "Identify weak spots instantly"

---

## 2. Navigation Architecture (The Drawer)

**Sidebar** (Left, 280px, collapsible to 80px):
- **Background**: **#EFF0F4**
- **Active Item**: 
  - Left border: 4px **#C7EF66**
  - Background: **#6192FC/10** (very subtle blue tint)
  - Text: **#11358B** (bold)
  - Icon: **#6192FC**
- **Inactive Item**: Text **#11358B/60**, icon **#11358B/40**
- **Hover**: Background **#11358B/5**

**Navigation Items**:
1. **Home** (The two cards screen)
2. **My Content** (Uploads & RAG sources)
3. **Practice History** (Past sessions with weak-spot heatmap)
4. **Analytics** (Progress tracking - 3D scores over time)
5. **Settings**

**Mobile**: Bottom tab bar with **#EFF0F4** background, active icon filled with **#11358B**, inactive outlined.

---

## 3. Home Screen (The Decision Hub)

**Layout**: Centered content, generous whitespace (**#EFF0F4** background), sidebar collapsed or expanded based on viewport.

**Header**:
- Greeting: "Ready to practice?" in **#11358B**
- Subtext: "Choose your practice mode" in **#11358B/60**

**The Two Cards** (Side by side desktop, stacked mobile):

### Card A: Curated Interview (Left)
**Visual Treatment**:
- **Background**: **#11358B** (deep navy) - commands authority
- **Icon Container**: 48px circle, **#6192FC** bg, white icon (microphone or target)
- **Headline**: "Curated Practice" - **#EFF0F4** (white) text, 24px bold
- **Description**: "Practice with our expert-crafted question banks filtered by role, company, and difficulty level." - **#EFF0F4/80**
- **CTA Button**: **#C7EF66** background, **#11358B** text, with arrow icon
- **Hover Effect**: Card lifts (translateY -4px), shadow intensifies with **#6192FC** glow

### Card B: Bring Your Material (Right)
**Visual Treatment**:
- **Background**: White with **#EFF0F4** subtle inner shadow
- **Border**: 2px solid **#6192FC/20** (becomes **#6192FC** on hover)
- **Icon Container**: 48px circle, **#C7EF66** bg, **#11358B** icon (upload/document)
- **Headline**: "Your Content, Interviewed" - **#11358B** text
- **Description**: "Upload notes, slides, or documents. Our AI generates questions specific to your study materials." - **#11358B/70**
- **CTA Button**: Outline style - border **#6192FC**, text **#6192FC**, fill **#6192FC/10** on hover
- **Badge**: "RAG-Powered" pill in top right, **#C7EF66** bg, **#11358B** text

---

## 4. Curated Interview Mode

**Layout**: Immersive, distraction-free. Background **#EFF0F4**, but darker overlay **#11358B/5** to focus attention.

**Top Bar**:
- **Exit**: X button, **#11358B/40** → **#11358B** on hover
- **Progress Bar**: Thin line across top, fill **#C7EF66**, track **#6192FC/20**
- **Topic Indicator**: Pill badge, **#6192FC/20** bg, **#11358B** text ("System Design")

**Video Element** (Top-Left Corner):
- **Container**: 240x180px (desktop), 120x160px (mobile), rounded-2xl
- **Border**: 3px solid **#6192FC** (active recording) or **#C7EF66** (processing/feedback)
- **Background**: **#11358B** placeholder with user initials
- **Status Dot**: Bottom-right of video, **#C7EF66** pulse animation when recording

**Question Display** (Center-Right):
- **Card**: White, rounded-3xl, shadow-lg, max-w-2xl
- **Question Number**: "Question 3 of 12" in **#6192FC**, small caps
- **Question Text**: **#11358B**, 24px, leading-relaxed
- **Context Tag**: If probing a weak spot, show "Deep Dive" badge in **#C7EF66** with "Targeting: Load Balancing" subtext in **#11358B/60**

**Answer Interface** (Bottom):
**Toggle Control** (Voice vs Type):
- **Container**: Pill shape, **#EFF0F4** bg, border **#6192FC/30**
- **Active**: **#11358B** bg, white text
- **Inactive**: **#11358B/50** text

**Voice Mode**:
- Large circular button (80px) centered: 
  - Idle: **#6192FC** with microphone icon
  - Recording: **#C7EF66** pulsing ring animation, **#11358B** center
  - Processing: **#6192FC** spinning loader
- **Waveform Visualization**: Below button, bars in **#C7EF66** and **#6192FC** heights reacting to speech

**Text Mode**:
- **Textarea**: White bg, border **#6192FC/30**, focus **#C7EF66** ring, min-h-[120px]
- **Placeholder**: "Type your answer here... (or switch to voice ↑)"
- **Submit Button**: **#C7EF66** bg, **#11358B** text, right-aligned below textarea

---

## 5. Bring Your Material (Upload & Management)

**Header**:
- Title: "Your Study Materials" **#11358B**
- Primary Button (top right): **#C7EF66** "Upload New" with plus icon

**Existing Materials Grid**:
- **Cards**: White bg, rounded-xl, border **#EFF0F4** (subtle)
- **Thumbnail**: Document icon in **#6192FC/20** bg
- **Title**: **#11358B** semibold
- **Meta**: "Uploaded 2 days ago • 12 topics extracted" in **#11358B/50**
- **Actions**: 
  - "Start Interview" button: **#6192FC** outline
  - Delete: Trash icon, **#11358B/30** → red on hover
- **Hover**: Card border becomes **#6192FC**, lift effect

**Upload Zone** (Prominent if no files, or "Add More" area):
- **Dashed Border**: 2px **#6192FC**, border-radius 24px
- **Background**: **#6192FC/5** → **#6192FC/10** on drag-over
- **Icon**: Cloud upload in **#6192FC**
- **Text**: "Drop files here or click to browse" **#11358B**
- **Supported Formats**: "PDF, DOCX, TXT, PPTX" in **#11358B/50** small text

**Processing State** (Post-upload):
- **Animation**: Skeleton cards with **#6192FC/20** shimmer
- **Text**: "Building knowledge graph..." with **#C7EF66** animated dots
- **Progress**: Circular loader in **#C7EF66**

---

## 6. Admin Dashboard (role-protected after shared login)

**Overview Cards** (4-column grid):
1. **Total Sessions**: **#11358B** bg, **#C7EF66** number, **#EFF0F4** label
2. **Avg. Score**: **#6192FC** bg, white number, **#EFF0F4** label
3. **Active Users**: White bg, **#11358B** number, **#11358B/70** label
4. **Questions Generated**: **#C7EF66** bg, **#11358B** number

**Charts** (Using your palette):
- **Line Chart**: Improvement over time with **#6192FC** line and **#C7EF66** fill under
- **Bar Chart**: Weak spot distribution with **#11358B** bars, **#C7EF66** highlight for critical areas

**Content Moderation Queue**:
- **Table**: White rows on **#EFF0F4** bg
- **Status**: 
  - Pending: **#6192FC** dot
  - Approved: **#C7EF66** check
  - Rejected: **#11358B** X (or soft red if you want, but stick to palette)
- **Actions**: "Approve" button **#C7EF66**, "Edit" **#6192FC** outline

---

## 7. Feedback & Results Screen

**The Three Scores Visualization**:
```
[Horizontal Bars - Clean, minimal]
Semantic Accuracy  [████████░░] 80%  #6192FC bar
Similarity        [████████░░] 75%  #C7EF66 bar
```

**Detailed Breakdown**:
- **Your Answer**: 
  - Correct concepts: Underlined in **#6192FC** with subtle bg
  - Highlighted strengths: **#C7EF66** background highlight on excellent phrases

**Adaptive Path Indicator**:
- Visual flowchart showing: Question A → (weak spot detected) → Deep Dive A.1 → (improved) → Question B
- Nodes: **#C7EF66** for mastered, **#6192FC** for current, **#11358B/30** for upcoming

**Next Actions**:
- **"Practice This Topic Again"**: **#C7EF66** primary button (variation question)
- **"View Source Material"**: **#6192FC** ghost button (links to uploaded doc)

---

## 8. Mobile Adaptations

**Interview Mode**:
- Video becomes picture-in-picture (bottom-right, 100x140px) or toggleable
- Question takes full width with swipe gestures (swipe left to skip, right to submit)
- Voice button becomes floating action button (FAB) in **#C7EF66** at bottom center

**Navigation**:
- Bottom sheet for "My Content" instead of sidebar
- Hamburger menu for settings

---

## Component Specifications (Tailwind Reference)

```css
/* Primary Button (Lime Action) */
.btn-primary: bg-[#C7EF66] text-[#11358B] font-bold px-6 py-3 rounded-xl 
             hover:bg-[#b8e050] shadow-lg shadow-[#C7EF66]/20

/* Deep Navy Card (Curated) */
.card-dark: bg-[#11358B] text-[#EFF0F4] rounded-3xl p-8 
            border border-[#6192FC]/20

/* Light Card (BYOM) */
.card-light: bg-white text-[#11358B] rounded-3xl p-8 
             border-2 border-[#6192FC]/20 hover:border-[#6192FC]

/* Video Container */
.video-box: rounded-2xl border-3 border-[#6192FC] overflow-hidden
            shadow-xl bg-[#11358B]

/* Input Focus States (Unique Lime Focus) */
.input-focus: focus:ring-2 focus:ring-[#C7EF66] focus:border-[#C7EF66]
              transition-all duration-200

/* Adaptive Badge (Deep Dive) */
.badge-adaptive: bg-[#C7EF66] text-[#11358B] px-3 py-1 rounded-full 
                 text-xs font-bold uppercase tracking-wider
```

**The "Auxilio Signature"**: Every time the AI adapts to a weak spot, a subtle **lime pulse** (#C7EF66) travels along the progress bar or borders the question card, signaling "I'm helping you grow here."
