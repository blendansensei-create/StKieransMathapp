# St Kieran's Primary School — NI Numeracy Support Hub Changelog

All notable updates to the **NI Numeracy Support Hub** are documented here in plain language, together with exact instructions on where to click to find each feature.

---

## v1.5 — Classroom Whiteboard Projector Theme, 4-Strand Interactive Visuals, P4–P7 Sample Data & In-App Update Guide

### What changed
- **Locked Multi-iPad "Pupil iPad Mode" with Frozen Result Codes & Safety Log**: Run 4–5 simultaneous classroom iPad check-ins safely with zero Gemini API calls:
  - Hides the top 6-tab navigation bar, all teacher records, and all Gemini API buttons; pupils enter their first name, pick their group/year code, and complete the 12 static visual check-in questions.
  - Locks immediately on a large **"Well Done! Show This Screen to Your Teacher"** Result Code card (e.g. `CONOR-9/12-20261216`) with no pupil dismiss buttons—only a corner **Teacher Reset / Exit (PIN)** button (default PIN `1234`).
  - Automatically logs every completed code into that iPad's `localStorage` Safety Log (behind **View Recent iPad Codes** + PIN) so no score is lost even if Safari closes, and adds a **Paste / Enter iPad Result Codes** box on the teacher's **PTM Check-in** tab to import all 4–5 iPads into the main class file at once.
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
- **Pupil iPad Mode**: Click **Pupil iPad Mode** in the top-right header utility bar (opening screen) or inside the **PTM Check-in** tab banner. Unlock or view saved iPad codes using the corner **Teacher Reset / Exit (PIN)** button (default PIN: `1234`).
- **Import iPad Result Codes**: Go to the **PTM Check-in** tab → scroll to **Paste / Enter iPad Result Codes** → type or paste codes from your classroom iPads and click **Import iPad Results**.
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
