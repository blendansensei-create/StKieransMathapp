# St Kieran's Primary School — NI Numeracy Support Hub Changelog

All notable updates to the **NI Numeracy Support Hub** are documented here in plain language, together with exact instructions on where to click to find each feature.

---

## v1.7 — Teacher-Log-Adapted Weekly Plans, Automatic Week History Archives & Management-Ready A4 Print Packs

### What changed
- **Teacher-Log-Driven Weekly Lesson Adaptation**:
  - Audited and upgraded **Generate / Refresh Week's Lessons** (`gemini-3.5-flash-lite`) so every generation explicitly passes the **latest 3 Post-Lesson Teacher Logs** for the active group (Effort `/3`, Understanding `/3`, Attendance, general session `teacherNotes`, and full written individual pupil notes — fully anonymised via the privacy layer).
  - Gemini decides per session whether to **Consolidate / Reteach** (`Repeat with Scaffolding` / `Consolidate`) or **Advance** to the next CCEA step and explicitly references the teacher note inside each session's **Focus Reminder** box.
  - Added a **General Session Comments & Next Steps** (`teacherNotes`) box to the **Teacher Log** tab.
- **Automatic & Manual Weekly Archiving (`weeklyArchives`)**:
  - Added per-group `weeklyArchives` storage in `localStorage` (100% backwards-compatible with existing saved pupil data).
  - Before **Generate / Refresh Week's Lessons** replaces the active week, the current week is automatically saved to `weeklyArchives` with its `weekCommencing` date (e.g., `14 Dec 2026`), all generated sessions (`S1/S2/S3+`), CCEA objectives, pupil differentiation notes, and all Post-Lesson Teacher Logs recorded for that week.
  - Added a **Save Current Week to History** button so you can manually snapshot a week at any time.
- **Week History Switcher (Read-Only Evidence View)**:
  - Added a **Week History** bar at the top of the **Planner** tab with `← Prev Week`, a `W/C [date]` dropdown, and a **Current Week** button.
  - Viewing an archived week displays a subtle **`Archived Week — W/C [date] (Read-Only Evidence View)`** banner and lists every session card (`S1`, `S2`, `S3`...) with full written teacher comments, next steps, Effort/Understanding ratings, and attendance directly underneath (nothing hidden or cut off).
- **Management-Ready A4 Print View**:
  - Added **Print Week Pack** (works for both Current Week and any Archived Week) and **Print All Archived Weeks** (continuous termly management log) buttons in the **Planner** header.
  - Added clean `@media print` styling that hides app navigation, sidebars, and edit controls and formats each week on A4 paper with the St Kieran's Primary School header, Group Name, W/C Date, Current Focus, CCEA Objective, 3-Part Session Structure, Pupil Differentiation, and side-by-side Post-Lesson Teacher Logs.

### Where to find it
- **General Session Comments & Next Steps**: **Teacher Log** tab → **General Session Comments & Next Steps** box above **Save Log & Adapt Upcoming Lessons**.
- **Week History Switcher & Manual Archive**: **Planner** tab → **Week History** bar right below the green banner (**← Prev Week**, **W/C dropdown**, **Current Week**, and **Save Current Week to History**).
- **A4 Management Printing**: **Planner** tab top-right header → **Print Week Pack** or **Print All Archived Weeks**.

---

## v1.6 — Welcome Entry Gate & 6-Digit Teacher PIN, Short iPad Result Codes & Separated Progress Sections

### What changed
- **Welcome / Entry Landing Page (Pupil vs. Teacher Gate) & 6-Digit Teacher PIN**:
  - Opening the app now presents a clean St Kieran's Primary School landing screen with two large cards: **Pupil Check-In** (launches **Pupil iPad Mode** directly with zero teacher tabs visible) and **Teacher Hub** (opens a 6-digit PIN keypad, default PIN `112233`).
  - Added a **Switch to Welcome** lock button and a **Change PIN** button in the Teacher Hub header so you can safely lock the hub before handing a device to a pupil or customise your 6-digit Teacher PIN in `localStorage`.
- **Short iPad Result Codes & Backwards-Compatible Importer**:
  - Updated the frozen completion code on classroom iPads to a compact format `FIRSTNAMELASTINITIAL-YEARPERIOD-NMSD` (e.g. `ERINL-5B-1113` for Erin L., P5 Baseline, N=1, M=1, S=1, D=3, summed automatically out of 12) and widened the green code box with responsive text sizing so codes never clip on the right edge.
  - Updated **Paste / Enter iPad Result Codes** to trim whitespace, ignore case, and accept both short codes (`ERINL-5B-1113`, `ERIN-L-5B-1113`) and legacy formats (`ERIN-L-6/12-P5B-N1M1S1D3`, `CONOR-8/10-20261216`) with a live preview table before clicking **Import iPad Results**.
- **Clear Section A / B / C Separation on Pupil Progress Profiles**:
  - **Section A — ANNUAL FORMAL TEST (GL Assessment PTM)**: Cool slate/indigo card displaying SAS, Stanine, vs. 100 Benchmark, weak strands, and the SAS Benchmark bar chart.
  - **Section B — CLASSROOM CHECK-INS (12-Question Adaptive)**: Teal/amber card with a chronological table showing numbered periods (`Baseline 1 (18 Sep)`, `Baseline 2 (18 Dec)`), source badges (**iPad Import**, **Teacher Entry**, **Sample Data**), exact score & `N# · M# · S# · D#` strand breakdown, and an interactive **Strand Mastery Chart Switcher** with bold `Showing: ...` subtitle.
  - **Section C — DAILY SESSION LOGS (Effort & Understanding)**: Dedicated card for attendance, effort/understanding trends, and recent session logs.
  - **Synced Top Narrative Summary**: Displays a timestamp pill showing which check-in date it reflects and refreshes automatically whenever new iPad codes are imported (plus a **Refresh Summary** button).

### Where to find it
- **Welcome Gate & Change PIN**: Appears automatically on app open; click **Switch to Welcome** or **Change PIN** in the top-right Teacher Hub header anytime.
- **Short iPad Result Codes**: Displayed automatically at the end of a pupil's iPad test; paste them in **PTM Check-in** → **Paste / Enter iPad Result Codes**.
- **Separated Progress Sections & Strand Switcher**: Go to the **Progress** tab → select any pupil → toggle check-ins in the **CCEA NI Curriculum Strand Mastery & Process Gaps** header or click **Refresh Summary** on the top summary card.

---

## v1.5 — Classroom Whiteboard Projector Theme, 4-Strand Interactive Visuals, P4–P7 Sample Data & In-App Update Guide

### What changed
- **Whole-Group "Launch Group iPad Session" & Locked Multi-iPad Check-Ins**: Run Baseline or Monthly check-ins for an entire support group (8–10 classroom iPads at once) safely with zero Gemini API calls:
  - Click **Launch Group iPad Session** in **PTM Check-in** to open a high-contrast **Classroom iPad Join Codes** whiteboard card in a clean 2-column grid showing each pupil alongside their unique short Join Code using first name + last initial + year group + period (e.g. `CALLUM-R-P4M`, `AOIFE-D-P4M`) so two pupils with the same first name never collide.
  - On each classroom iPad, **Pupil iPad Mode** hides the 6-tab bar, all teacher records, and all Gemini API buttons, and asks the pupil to enter their **Pupil Join Code** from the board—automatically setting their name, year group (`P2`–`P7`), and Baseline/Monthly period with zero class roster stored on the public pupil screen.
  - Locks immediately on a large **"Well Done! Show This Screen to Your Teacher"** card displaying a clean single-line Result Code (e.g. `CALLUM-R-8/12-P4M-N2M2S2D2`) with no pupil dismiss buttons—only a corner **Teacher Reset / Exit (PIN)** button (default PIN `1234`), while automatically logging every code to that iPad's `localStorage` Safety Log.
  - Pasting all 7–10 single-line codes into **Paste / Enter iPad Result Codes** on the teacher's **PTM Check-in** tab automatically matches each pupil (including last initial) and saves every record under its exact **Baseline** or **Monthly** period.
- **Automatic Pupil Privacy Layer on Every Gemini Call**: Before sending any prompt to `gemini-3.5-flash-lite` (Weekly Lesson generation, Pre-Lesson Pupil Snapshots, Spiral Question Bank generation, and Term Reports), every pupil's real name is automatically replaced with an anonymous label (`Pupil A`, `Pupil B`, `Pupil C`, etc.) and only the anonymous label, year group (P4–P7), PTM SAS/Stanine, weak CCEA strands, and scrubbed check-in notes leave the browser. As soon as Gemini responds, anonymous labels are automatically swapped back to each pupil's real name before displaying in the Planner, Pupil Snapshot, or Term Report.
- **Bright Primary Classroom Whiteboard Theme (Pupil-Facing Screens Only)**: Replaced the dark Projector background with warm cream whiteboard cards (`#FFFBEB` / `#FEF9E7`) framed by a subtle soft-sky & pastel maths doodle backdrop and crisp dark navy text (`#1E293B`). Added bright colour-coded CCEA strand buttons (**Number** Amber, **Measures** Teal, **Shape & Space** Coral Orange, **Handling Data** Soft Purple), rounded lesson phase pills (**5m Warm-Up**, **15m Hands-On**, **5m Show-Me**), a friendly green play button for the countdown timer, and matching bright classroom styling on the active **Pupil Check-In Kiosk** screen—while keeping all teacher tabs unchanged.
- **All 4 CCEA Northern Ireland Strands in the Projector**: Every lesson now renders rich, interactive classroom SVG visuals tailored to the exact strand—never defaulting non-Number lessons to a 100-Square Grid:
  - **Number**: 100-Square, Ten-Frames, Base-10 H|T|O Mat, Part-Whole / Bar Model & Number Line, and Fraction Bars & Circles.
  - **Measures**: Interactive 0–30 cm Ruler (with mm & 0.5 cm ticks and movable objects), Measuring Jug (ml/l) & Weighing Scales (g/kg) with Hide/Reveal Mystery Readings, Analogue/Digital Clock (5-min & 1-min steps), and UK Coins & Notes (£/p).
  - **Shape & Space**: 2D & 3D Shape Explorer (with sides, vertices, right angles, faces, edges, and unfoldable 3D nets), Symmetry Mirror Grid, Angle Comparer (acute, right, obtuse), and 1st-Quadrant Coordinate & 8-Point Compass Grid.
  - **Handling Data**: Interactive Data Visualizer switching between Scaled Bar Charts (steps of 2, 5, 10, 20 + draggable horizontal ruler guide line), Pictograms (with key selector and half-symbols), Venn & Carroll Sorting Diagrams, and Tally/Frequency Tables.
- **Dynamic Lesson-Specific Visual Payloads from Gemini**: Gemini (`gemini-3.5-flash-lite`) now chooses the matching visual tool and pre-loads exact lesson numbers, shapes, scales, or chart datasets automatically.
- **Spiral Question Bank inside Lesson Projector**: All 20–25 structured practice questions (Prior Retrieval, Core Focus, Stretch & Reasoning) now sit directly alongside the Projector board with clickable questions, Previous/Next controls, and a **Reveal Answer on Board** toggle, keeping the Planner tab compact and clutter-free.
- **Enriched P4–P7 Demo / Sample Groups (20 Pupils)**: Added 4 distinct sample groups spanning targeted support and below-potential bridging — **P4 Triangles** (SAS 78–88), **P5 Pentagons** (SAS 92–102, below potential 108+), **P6 Hexagons** (SAS 80–89), and **P7 Octagons** (SAS 98–106, Post-Primary bridging) — protected by a backup-first confirmation prompt so real pupil data is never mixed or overwritten.
- **Bulk PTM Data Import & Direct Pupil PTM Editing in Planner**: Paste rows straight from Excel/CSV (or upload a `.csv` file) to update SAS, Stanine, and Weak Strands for a whole group at once, or edit any individual pupil's GL PTM Baseline right from their roster card.
- **In-App "What's New & Where to Find It" Update Guide**: Click the header version button anytime to review release notes, and automatically see what changed once after each new deployment.

### Where to find it
- **Whole-Group Join Codes & Pupil iPad Mode**: Go to **PTM Check-in** → pick a group & **Baseline Test / Monthly Progress Check** → click **Launch Group iPad Session** to show the 2-column **Classroom iPad Join Codes** on your whiteboard. On each classroom iPad, tap **Pupil iPad Mode** (in the top header or **PTM Check-in** banner). Unlock or view saved iPad codes via the corner **Teacher Reset / Exit (PIN)** button (default PIN: `1234`).
- **Import iPad Result Codes**: Go to the **PTM Check-in** tab → scroll to **Paste / Enter iPad Result Codes** → paste all single-line codes (e.g. `CALLUM-R-8/12-P4M-N2M2S2D2`) and click **Import iPad Results**.
- **Bright Classroom Whiteboard & 4-Strand Visuals**: Go to the **Projector** tab → pick **Number**, **Measures**, **Shape & Space**, or **Handling Data** using the colour-coded strand buttons, or start the countdown timer with the green **Play** button.
- **Bright Pupil Check-In Kiosk**: Go to the **PTM Check-in** tab → choose a pupil and click **Launch Check-In**.
- **Pre-Loaded Lesson Visuals**: Go to the **Planner** tab → check the **Pre-Loaded Projector Visual Ready** card → click **Open [Day] Visual on Projector**.
- **Spiral Question Bank on the Board**: Go to the **Planner** tab → click **Open Question Bank in Projector** (or open the **Projector** tab directly → click **Spiral Questions** and use the warm cream side panel → click any question, step with **Prev / Next**, and click **Reveal Answer on Board**).
- **Load P4–P7 Sample Data**: Click **Load Sample Data** in the top-right header utility bar (includes a one-click **Export Current Backup (JSON) First** safety option).
- **Bulk PTM Upload & Individual Editing**: Go to the **Planner** tab → look at the **Group Roster** on the left → click **Upload / Paste PTM Data** at the top of the roster, or click **PTM Baseline** directly on any pupil card.
- **Update Guide**: Click the **v1.5 · What's New** button next to **NI Numeracy Support Hub** in the top-left header.

---

## v1.4 — Automated GitHub Pages Deployment & Crest Asset Reliability

### What changed
- **Reliable School Crest on Static Hosting**: Stored the St Kieran's Primary School crest in `public/` and referenced it using Vite's `BASE_URL` so the badge renders reliably under `/StKieransMathapp/` on GitHub Pages.
- **Recharts Build Compatibility**: Added `react-is` to dependencies so automated production builds complete cleanly.

### Where to find it
- **School Crest**: Visible in the top-left header bar, inside the **Projector** tab toolbar, and on printable A4 reports in the **Term Report** tab.

---

## v1.3 — Spiral Question Banks, Tab Colour Themes & Auto-Backup File Linking

### What changed
- **20–25 Question Spiral Banks per Session**: Each scheduled lesson includes Prior Topic Retrieval, Core Lesson Focus, and Stretch & Reasoning questions, plus **Generate More Questions** powered by `gemini-3.5-flash-lite`.
- **Distinct Colour Scheme for Every Workspace Tab**: Deep Emerald (**Planner**), Warm Amber (**PTM Check-in**), Royal Indigo (**Progress**), Deep Slate & Teal (**Projector**), Warm Terracotta (**Teacher Log**), and Crisp Plum (**Term Report**).
- **Auto-Save Linked Backup File + Unsaved Warning**: Link a local `.json` file on your computer or USB drive so changes overwrite it automatically in the background, with an amber unsaved dot and tab-close warning when unlinked.

### Where to find it
- **Tab Colour Themes**: Use the 6-tab navigation bar across the top (**Planner**, **PTM Check-in**, **Progress**, **Projector**, **Teacher Log**, **Term Report**).
- **Auto-Backup Linking**: Click **Link Auto-Backup File** (next to **Export Backup (JSON)**) in the top-right utility bar.
- **Generate More Questions**: Open the **Projector** tab → inside the **Spiral Question Bank** panel, click **Generate More Questions**.

---

## v1.2 — Per-Session Weekly Lessons, GL Assessment PTM Baseline, Pupil Snapshots & Version Badge

### What changed
- **Distinct Progressive Lesson per Scheduled Day**: Generates a separate sequenced 3-part lesson (5m Warm-Up, 15m Hands-On, 5m Show-Me) for every scheduled timetable slot rather than repeating one static plan.
- **Individual Pupil Differentiation Inside Every Lesson**: Names every pupil in the group with tailored target values, scaffolds, and desk manipulatives informed by GL PTM SAS/Stanine, 12-question check-ins, and Teacher Logs.
- **Automatic Mid-Week Progression**: Saving a new Teacher Log or completing a PTM Check-in automatically adapts the remaining scheduled lessons that week.
- **GL Assessment PTM Baseline & SAS 100 Benchmark Chart**: Log real GL PTM Assessment Window, Standard Age Score (SAS), Stanine (1–9), and weak CCEA strands, visualised with a dedicated SAS 100 benchmark chart separate from weekly check-in percentages.
- **Current Pupil Snapshot**: 3–4 sentence pre-lesson narrative plus **Current Strength**, **Key Sticking Point**, and **Next Session Focus**, with a **Refresh Snapshot** button powered by `gemini-3.5-flash-lite`.
- **Header Version & Build Date Badge**: Added the live version and build date indicator in the top header.

### Where to find it
- **Weekly Per-Session Lessons**: Go to the **Planner** tab → click any day cell in the **Weekly Numeracy Timetable** or use the day buttons (**S1 Monday**, **S2 Tuesday**, etc.) and click **Generate / Refresh Week's Lessons**.
- **GL PTM SAS Benchmark Chart & Snapshots**: Go to the **Progress** tab → select a pupil to view their **GL Assessment PTM Baseline**, **SAS Benchmark Chart**, and **Current Pupil Snapshot** (click **Refresh Snapshot**).
- **Automatic Progression**: Go to the **Teacher Log** tab → click **Save Session Log & Update Remaining Lessons**, or finish a check-in on the **PTM Check-in** tab.
- **Printable A4 Reports**: Go to the **Term Report** tab → click **Print / Save PDF Term Report**, or click **Profile & GL PTM Baseline** on any pupil.
