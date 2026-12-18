export interface ReleaseNoteItem {
  whatChanged: string;
  whereToFind: string;
}

export interface ReleaseVersionEntry {
  version: string;
  headline: string;
  tag?: string;
  items: ReleaseNoteItem[];
}

export const RELEASE_NOTES: ReleaseVersionEntry[] = [
  {
    version: "v1.7",
    headline:
      "Teacher-Log-Adapted Weekly Plans, Automatic Week History Archives & Management-Ready A4 Week Packs",
    tag: "Current",
    items: [
      {
        whatChanged:
          "Audited and upgraded Generate / Refresh Week's Lessons so Gemini (gemini-3.5-flash-lite) explicitly receives the latest 3 Post-Lesson Teacher Logs (Effort ratings /3, Understanding ratings /3, Attendance, general Session Comments & Next Steps, and every pupil's written teacher note — all scrubbed through the pupil privacy layer). Gemini decides per session whether to Consolidate / Reteach or Advance to the next CCEA step and cites the specific teacher note inside each session's Focus Reminder box.",
        whereToFind:
          "Teacher Log tab → add General Session Comments & Next Steps + pupil notes; Planner tab → click Generate / Refresh Week's Lessons and inspect each session's Focus Reminder box.",
      },
      {
        whatChanged:
          "Added per-group weeklyArchives storage in localStorage: whenever you click Generate / Refresh Week's Lessons, the current week (W/C date, all S1/S2/S3+ sessions, CCEA objectives, pupil differentiation, and full Post-Lesson Teacher Logs) is automatically archived before the new week replaces it. You can also snapshot any week manually at any time.",
        whereToFind:
          "Planner tab → Week History toolbar at the top → click Save Current Week to History (or runs automatically whenever you refresh a week).",
      },
      {
        whatChanged:
          "Added a Week History Switcher (← Prev Week button, W/C dropdown, and Current Week button) with a subtle 'Archived Week — W/C [date] (Read-Only Evidence View)' banner. Every archived session card (S1, S2, S3...) displays full written teacher comments, next steps, Effort/Understanding ratings, and attendance underneath with nothing hidden or truncated.",
        whereToFind:
          "Planner tab → Week History bar right below the emerald header banner → click Prev Week or choose any W/C date from the dropdown.",
      },
      {
        whatChanged:
          "Added Management-Ready A4 Printing for both single weeks (Current or Archived) and a continuous termly log of All Archived Weeks. Clean @media print styling hides app navigation, sidebars, and buttons, formatting the St Kieran's Primary School header, CCEA objectives, 3-part lesson structures, individual pupil differentiation, and side-by-side Post-Lesson Teacher Logs cleanly on A4 paper.",
        whereToFind:
          "Planner tab header (top right) → click Print Week Pack or Print All Archived Weeks.",
      },
    ],
  },
  {
    version: "v1.6",
    headline:
      "Welcome Gate & 6-Digit Teacher PIN, Short iPad Result Codes & Redesigned Progress View",
    items: [
      {
        whatChanged:
          "Added a branded St Kieran's Primary School Welcome / Entry Landing Gate when opening the app with two large cards: Pupil Check-In (goes straight to the Pupil iPad Mode Join-Code screen with zero teacher tabs visible) and Teacher Hub (unlocked via a 6-digit Teacher PIN keypad, default PIN 112233). Added Switch to Welcome and Change PIN controls in the Teacher Hub top bar.",
        whereToFind:
          "Shown automatically when the app opens; return anytime by clicking Switch to Welcome in the top-right Teacher Hub header, or change your 6-digit PIN via Change PIN.",
      },
      {
        whatChanged:
          "Shortened the iPad completion Result Code to a compact, typo-resistant format (FIRSTNAMELASTINITIAL-YEARPERIOD-NMSD, e.g. ERINL-5B-1113 for Erin L., P5 Baseline, N1 · M1 · S1 · D3 = 6/12) with generous responsive padding so the green code card never clips on iPads. The Paste / Enter iPad Result Codes importer trims whitespace, handles uppercase/lowercase, and decodes both new short codes (ERINL-5B-1113) and legacy codes (ERIN-L-6/12-P5B-N1M1S1D3) with a clear preview table before importing.",
        whereToFind:
          "Completed automatically on classroom iPads in Pupil iPad Mode; paste codes back on your laptop in PTM Check-in → Paste / Enter iPad Result Codes.",
      },
      {
        whatChanged:
          "Clearly separated every pupil's Progress profile into three distinct bordered sections: Section A (ANNUAL FORMAL TEST — GL Assessment PTM & SAS 100 Benchmark), Section B (CLASSROOM CHECK-INS — 12-Question Adaptive table with numbered periods like Baseline 1 / Baseline 2, source badges for iPad Import / Teacher Entry / Sample Data, exact score & N·M·S·D counts), and Section C (DAILY SESSION LOGS — Effort & Understanding).",
        whereToFind:
          "Progress tab → select any pupil to view Sections A, B, and C cleanly separated.",
      },
      {
        whatChanged:
          "Added an interactive Strand Mastery Chart Switcher inside the CCEA NI Curriculum Strand Mastery & Process Gaps card (with a bold 'Showing: ...' subtitle) so you can toggle between any historical check-in, plus a synced check-in timestamp pill on the Top Narrative Summary that auto-refreshes whenever new iPad codes are imported.",
        whereToFind:
          "Progress tab → Section B (CCEA NI Curriculum Strand Mastery & Process Gaps header pills) and the top Current Pupil Snapshot card (includes Refresh Summary).",
      },
    ],
  },
  {
    version: "v1.5",
    headline:
      "Bright Classroom Whiteboard Projector, 4-Strand Visuals, P4–P7 Sample Data & Bulk PTM Import",
    items: [
      {
        whatChanged:
          "Added Whole-Group Pupil iPad Mode with Classroom Join Codes for simultaneous check-ins (up to 8–10 iPads, zero Gemini API calls): click Launch Group iPad Session to display a 2-column Classroom iPad Join Codes whiteboard (e.g. CALLUM-R-P4M, AOIFE-D-P4M) using first name + last initial so identical first names never collide; pupils type their Join Code on the iPad (zero class roster stored on the pupil screen) to automatically set their name, year group, and Baseline/Monthly period; freezes on a single-line Result Code (e.g. CALLUM-R-8/12-P4M-N2M2S2D2) locked behind Teacher PIN 1234 and saved to the iPad's Safety Log; and automatically matches every pupil (with last initial) and Baseline/Monthly period when pasted back into the Teacher Dashboard.",
        whereToFind:
          "PTM Check-in tab → select a group & Baseline/Monthly period → click Launch Group iPad Session (for the 2-column whiteboard Join Codes), click Pupil iPad Mode on each classroom iPad, and afterwards paste all codes into PTM Check-in → Paste / Enter iPad Result Codes.",
      },
      {
        whatChanged:
          "Added an automatic pupil privacy layer to every Gemini (gemini-3.5-flash-lite) call: real pupil names are replaced with anonymous labels (Pupil A, Pupil B, Pupil C...) before leaving the browser—sending only the anonymous label, year group, PTM SAS/Stanine, weak CCEA strands, and scrubbed check-in notes—and automatically restored to real names before displaying in the Planner, Pupil Snapshot, or Term Report.",
        whereToFind:
          "Runs automatically in the background whenever you click Generate / Refresh Week's Lessons, Refresh Snapshot, Generate More Questions, or update lessons from Teacher Log / PTM Check-in.",
      },
      {
        whatChanged:
          "Updated the pupil-facing Lesson Projector tab and active Pupil Check-In Kiosk screen with a bright primary classroom whiteboard theme: warm cream board cards (#FFFBEB / #FEF9E7), soft-sky pastel maths doodle frame, crisp dark navy text (#1E293B), colour-coded CCEA strand buttons (Number Amber, Measures Teal, Shape & Space Coral Orange, Handling Data Purple), rounded lesson phase pills, and a friendly green timer Play button—while keeping all teacher tabs unchanged.",
        whereToFind:
          "Projector tab (colour-coded CCEA strand buttons, rounded timer pills, and warm cream board) and PTM Check-in tab → click Launch Check-In for any pupil.",
      },
      {
        whatChanged:
          "All 4 CCEA Northern Ireland strands now have interactive SVG classroom visuals: Number (100-Square, Ten-Frames, Base-10, Bar Model & Number Line, Fraction Bars/Circles), Measures (0–30 cm Ruler, Measuring Jug & Weighing Scales with mystery readings, Analogue/Digital Clock, UK Coins/Notes), Shape & Space (2D/3D Explorer with 3D nets, Symmetry Mirror Grid, Angle Comparer, Coordinates & Compass), and Handling Data (Scaled Bar Charts with draggable ruler guide, Pictograms with half-symbols, Venn & Carroll Diagrams, Tally Tables).",
        whereToFind:
          "Projector tab → select Number, Measures, Shape & Space, or Handling Data using the colour-coded strand buttons, then pick any sub-tool underneath.",
      },
      {
        whatChanged:
          "Gemini (gemini-3.5-flash-lite) now picks the exact visual tool and pre-loads lesson-specific numbers, shapes, scales, or chart datasets for every session.",
        whereToFind:
          "Planner tab → check the Pre-Loaded Projector Visual Ready card → click Open [Day] Visual on Projector.",
      },
      {
        whatChanged:
          "Full 20–25 Spiral Question Bank (Prior Retrieval, Core Focus, Stretch & Reasoning) now sits directly inside the Lesson Projector next to the board with clickable questions, Prev / Next buttons, and Reveal Answer on Board.",
        whereToFind:
          "Projector tab → click Spiral Questions to use the warm cream panel beside the board (or from the Planner tab click Open Question Bank in Projector).",
      },
      {
        whatChanged:
          "Enriched St Kieran's sample dataset with 4 complete P4–P7 groups (20 pupils) covering targeted support and below-potential bridging: P4 Triangles (SAS 78–88), P5 Pentagons (SAS 92–102, below potential 108+), P6 Hexagons (SAS 80–89), and P7 Octagons (SAS 98–106, Post-Primary bridging), complete with pre-loaded 4-strand visuals and a backup-first safety prompt.",
        whereToFind:
          "Top-right header utility bar → click Load Sample Data (includes Export Current Backup JSON First so real pupil data is never overwritten).",
      },
      {
        whatChanged:
          "Paste Excel/CSV rows or upload a CSV file to import GL Assessment PTM SAS, Stanine (1–9), and Weak Strands for a group in seconds, or edit any pupil's PTM baseline directly from their roster card.",
        whereToFind:
          "Planner tab → Group Roster (left column) → click Upload / Paste PTM Data at the top of the roster, or click PTM Baseline on any pupil card.",
      },
      {
        whatChanged:
          "Added this clickable What's New & Where to Find It guide (plus CHANGELOG.md in the repository) that automatically opens once after each new version deployment.",
        whereToFind:
          "Top-left header bar → click the v1.5 · What's New button next to NI Numeracy Support Hub anytime.",
      },
    ],
  },
  {
    version: "v1.4",
    headline: "Reliable School Crest & GitHub Pages Production Build",
    items: [
      {
        whatChanged:
          "Bundled the St Kieran's Primary School crest using Vite's base path so the school logo always loads reliably on GitHub Pages under /StKieransMathapp/.",
        whereToFind:
          "Top-left header bar, Projector tab toolbar, and printable A4 sheets in the Term Report tab.",
      },
      {
        whatChanged:
          "Added react-is dependency compatibility for smooth Recharts production builds.",
        whereToFind:
          "Progress tab → GL PTM SAS Benchmark & Weekly Check-in charts.",
      },
    ],
  },
  {
    version: "v1.3",
    headline:
      "Spiral Question Banks, Distinct Tab Colour Themes & Auto-Backup File Linking",
    items: [
      {
        whatChanged:
          "Every scheduled lesson includes a 20–25 question Spiral Question Bank split into Warm-Up / Prior Retrieval, Core Lesson Focus, and Stretch & Reasoning, plus on-demand Generate More Questions.",
        whereToFind:
          "Projector tab → Spiral Question Bank side panel → filter sections or click Generate More Questions.",
      },
      {
        whatChanged:
          "Each of the 6 workspaces has its own cohesive colour scheme (Emerald Planner, Amber PTM Check-in, Indigo Progress, Slate & Teal Projector, Terracotta Teacher Log, Plum Term Report).",
        whereToFind:
          "Primary 6-tab navigation strip across the top of the screen.",
      },
      {
        whatChanged:
          "Link a local .json file on your computer or USB stick for automatic background saving whenever pupil data changes, with an amber unsaved dot and tab-close warning if unlinked.",
        whereToFind:
          "Top-right header utility bar → click Link Auto-Backup File next to Export Backup (JSON).",
      },
    ],
  },
  {
    version: "v1.2",
    headline:
      "Per-Session Weekly Lessons, GL PTM Baselines, Pupil Snapshots & Build Badge",
    items: [
      {
        whatChanged:
          "Generates a distinct, progressive 3-part lesson (5m Warm-Up, 15m Hands-On, 5m Show-Me) for every scheduled timetable slot, naming every pupil with tailored scaffolds, and automatically adapts upcoming days after Teacher Logs or Check-ins.",
        whereToFind:
          "Planner tab → click any day slot in the Weekly Numeracy Timetable or click Generate / Refresh Week's Lessons.",
      },
      {
        whatChanged:
          "Log formal GL Assessment PTM baselines (Window, SAS, Stanine 1–9, weak CCEA strands) with a dedicated SAS 100 benchmark chart and printable Term Report integration.",
        whereToFind:
          "Planner tab (PTM Baseline button on each pupil) or Progress tab → GL Assessment PTM Baseline section & SAS Benchmark chart.",
      },
      {
        whatChanged:
          "Current Pupil Snapshot synthesises PTM baseline, check-in trends, and Teacher Logs into a 3–4 sentence narrative plus Strength, Sticking Point, and Next Focus bullets.",
        whereToFind:
          "Planner tab → Pre-Lesson Pupil Snapshot strip at the bottom (click Refresh Snapshot), or Progress tab.",
      },
      {
        whatChanged:
          "Added the live version and Vite build date badge in the header so you can confirm when GitHub Pages has updated.",
        whereToFind:
          "Top-left header bar next to NI Numeracy Support Hub.",
      },
    ],
  },
];
