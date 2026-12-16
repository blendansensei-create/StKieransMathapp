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
    version: "v1.5",
    headline:
      "4-Strand Interactive Projector Visuals, Projector Question Bank, Bulk PTM Import & Update Guide",
    tag: "Current",
    items: [
      {
        whatChanged:
          "All 4 CCEA Northern Ireland strands now have interactive SVG classroom visuals: Number (100-Square, Ten-Frames, Base-10, Bar Model & Number Line, Fraction Bars/Circles), Measures (0–30 cm Ruler, Measuring Jug & Weighing Scales with mystery readings, Analogue/Digital Clock, UK Coins/Notes), Shape & Space (2D/3D Explorer with 3D nets, Symmetry Mirror Grid, Angle Comparer, Coordinates & Compass), and Handling Data (Scaled Bar Charts with draggable ruler guide, Pictograms with half-symbols, Venn & Carroll Diagrams, Tally Tables).",
        whereToFind:
          "Projector tab → select Number, Measures, Shape & Space, or Handling Data in the dark top bar, then pick any sub-tool underneath.",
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
          "Projector tab → use the Spiral Question Bank panel beside the board (or from the Planner tab click Open Question Bank in Projector).",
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
