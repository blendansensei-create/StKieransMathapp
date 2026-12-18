export type YearGroup = "P2" | "P3" | "P4" | "P5" | "P6" | "P7";

export type WeeklySchedule = "5x" | "4x" | "3x";

export type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri";

export const WEEKDAYS: Weekday[] = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export const WEEKDAY_FULL_LABELS: Record<Weekday, string> = {
  Mon: "Monday",
  Tue: "Tuesday",
  Wed: "Wednesday",
  Thu: "Thursday",
  Fri: "Friday",
};

export type NIStrand = "Number" | "Measures" | "Shape & Space" | "Handling Data";

export type ProcessCategory = "Fluency" | "Reasoning";

export type ManipulativeTool =
  // Number
  | "hundred-square"
  | "ten-frames"
  | "base-10"
  | "part-whole-number-line"
  | "fraction-visual"
  // Measures
  | "ruler"
  | "jug-scales"
  | "clock"
  | "uk-money"
  // Shape & Space
  | "shape-explorer"
  | "symmetry-grid"
  | "angle-comparer"
  | "coord-compass"
  // Handling Data
  | "data-visualizer";

export type LessonStatus = "Consolidate" | "Repeat with Scaffolding" | "Advance";

export type AttendanceStatus = "Present" | "Late" | "Absent";

export type AssessmentType = "Baseline" | "Monthly";

export type TabId =
  | "planner"
  | "assessment"
  | "progress"
  | "projector"
  | "log"
  | "report";

export const YEAR_GROUP_META: Record<
  YearGroup,
  { label: string; ptmLevel: string; startDifficulty: number; keyStage: string }
> = {
  P2: { label: "Primary 2", ptmLevel: "PTM 6", startDifficulty: 1, keyStage: "Foundation Stage" },
  P3: { label: "Primary 3", ptmLevel: "PTM 7", startDifficulty: 2, keyStage: "Key Stage 1" },
  P4: { label: "Primary 4", ptmLevel: "PTM 8", startDifficulty: 3, keyStage: "Key Stage 1" },
  P5: { label: "Primary 5", ptmLevel: "PTM 9", startDifficulty: 4, keyStage: "Key Stage 2" },
  P6: { label: "Primary 6", ptmLevel: "PTM 10", startDifficulty: 5, keyStage: "Key Stage 2" },
  P7: { label: "Primary 7", ptmLevel: "PTM 11", startDifficulty: 6, keyStage: "Key Stage 2" },
};

export const SCHEDULE_DAYS: Record<WeeklySchedule, Weekday[]> = {
  "5x": ["Mon", "Tue", "Wed", "Thu", "Fri"],
  "4x": ["Mon", "Tue", "Thu", "Fri"],
  "3x": ["Mon", "Wed", "Fri"],
};

export const SCHEDULE_LABELS: Record<WeeklySchedule, string> = {
  "5x": "Daily (5x / week)",
  "4x": "4x / week",
  "3x": "3x / week",
};

export const CCEA_STRANDS: NIStrand[] = [
  "Number",
  "Measures",
  "Shape & Space",
  "Handling Data",
];

export const TOOL_LABELS: Record<ManipulativeTool, string> = {
  "hundred-square": "100-Square Grid",
  "ten-frames": "Ten-Frames (10 / 20)",
  "base-10": "Base-10 Place Value Mat",
  "part-whole-number-line": "Part-Whole / Bar Model & Number Line",
  "fraction-visual": "Fraction Bars & Circles",
  ruler: "Interactive Ruler (cm / mm)",
  "jug-scales": "Measuring Jug (ml/l) & Weighing Scales (g/kg)",
  clock: "Analogue & Digital Clock",
  "uk-money": "UK Coins & Notes (£/p)",
  "shape-explorer": "2D & 3D Shape Explorer",
  "symmetry-grid": "Symmetry Mirror Grid",
  "angle-comparer": "Angle Comparer",
  "coord-compass": "1st-Quadrant Coordinates & Compass Turns",
  "data-visualizer": "Interactive Data Visualizer",
};

export const TOOL_SHORT_LABELS: Record<ManipulativeTool, string> = {
  "hundred-square": "100-Square",
  "ten-frames": "Ten-Frames",
  "base-10": "Base-10 Mat",
  "part-whole-number-line": "Bar Model & Line",
  "fraction-visual": "Fraction Bars/Circles",
  ruler: "Ruler (cm/mm)",
  "jug-scales": "Jug & Scales",
  clock: "Clock (Analogue/Digital)",
  "uk-money": "UK Money (£/p)",
  "shape-explorer": "2D & 3D Shapes",
  "symmetry-grid": "Symmetry Mirror",
  "angle-comparer": "Angle Comparer",
  "coord-compass": "Coords & Compass",
  "data-visualizer": "Charts, Venn & Tally",
};

export const TOOL_STRAND_MAP: Record<ManipulativeTool, NIStrand> = {
  "hundred-square": "Number",
  "ten-frames": "Number",
  "base-10": "Number",
  "part-whole-number-line": "Number",
  "fraction-visual": "Number",
  ruler: "Measures",
  "jug-scales": "Measures",
  clock: "Measures",
  "uk-money": "Measures",
  "shape-explorer": "Shape & Space",
  "symmetry-grid": "Shape & Space",
  "angle-comparer": "Shape & Space",
  "coord-compass": "Shape & Space",
  "data-visualizer": "Handling Data",
};

export const TOOLS_BY_STRAND: Record<NIStrand, ManipulativeTool[]> = {
  Number: [
    "hundred-square",
    "ten-frames",
    "base-10",
    "part-whole-number-line",
    "fraction-visual",
  ],
  Measures: ["ruler", "jug-scales", "clock", "uk-money"],
  "Shape & Space": [
    "shape-explorer",
    "symmetry-grid",
    "angle-comparer",
    "coord-compass",
  ],
  "Handling Data": ["data-visualizer"],
};

export interface LessonVisualConfig {
  caption?: string;
  // Number
  hundredSquare?: {
    highlighted?: number[];
    skipStep?: number | null;
    hiddenMystery?: number[];
  };
  tenFrames?: {
    frameCount?: 1 | 2;
    redCount?: number;
    yellowCount?: number;
  };
  base10?: {
    hundreds?: number;
    tens?: number;
    ones?: number;
  };
  partWhole?: {
    viewMode?: "cherry" | "bar-model";
    whole?: number;
    partA?: number;
    partB?: number;
    startVal?: number;
    jump1?: number;
    jump2?: number;
    minRange?: number;
    maxRange?: number;
  };
  fractions?: {
    mode?: "bars" | "circles" | "both";
    numeratorA?: number;
    denominatorA?: number;
    numeratorB?: number;
    denominatorB?: number;
    compareMode?: boolean;
  };
  // Measures
  ruler?: {
    objectType?: "pencil" | "crayon" | "ribbon" | "paperclip" | "leaf" | "bar";
    lengthCm?: number;
    startOffsetCm?: number;
    hideReading?: boolean;
  };
  jugScales?: {
    mode?: "jug" | "scales";
    capacityMax?: 500 | 1000 | 2000;
    value?: number;
    step?: number;
    hideReading?: boolean;
  };
  clock?: {
    hours?: number;
    minutes?: number;
    stepMode?: 5 | 1;
    showDigital?: boolean;
    showPastTo?: boolean;
    elapsedPrompt?: string;
  };
  ukMoney?: {
    coins?: number[];
    targetPence?: number;
    paidPence?: number;
    hideTotal?: boolean;
    shopItemLabel?: string;
  };
  // Shape & Space
  shapeExplorer?: {
    dimension?: "2D" | "3D";
    shapeId?: string;
    showLabels?: boolean;
    showRightAngles?: boolean;
    showNet?: boolean;
  };
  symmetry?: {
    gridSize?: 8 | 10;
    axis?: "vertical" | "horizontal" | "diagonal";
    challengeMode?: boolean;
    cells?: Array<{ r: number; c: number; color: string }>;
  };
  angleComparer?: {
    angleDeg?: number;
    showRightAngleTester?: boolean;
    hideReading?: boolean;
  };
  coordCompass?: {
    mode?: "coordinates" | "compass";
    gridMax?: 6 | 8;
    points?: Array<{ x: number; y: number; label?: string }>;
    connectPolygon?: boolean;
    startFacing?: "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
    targetInstruction?: string;
  };
  // Handling Data
  dataVisualizer?: {
    chartType?: "bar" | "pictogram" | "venn" | "carroll" | "tally";
    title?: string;
    yAxisLabel?: string;
    axisStep?: 2 | 5 | 10 | 20;
    guideValue?: number;
    pictogramKey?: 1 | 2 | 5 | 10;
    pictogramSymbol?: "star" | "apple" | "book" | "leaf" | "circle";
    categories?: Array<{ label: string; value: number; color?: string }>;
    vennLeftLabel?: string;
    vennRightLabel?: string;
    carrollRowLabel?: string;
    carrollColLabel?: string;
    sortPreset?: "even-mult5" | "shapes-4sides-right" | "custom";
    sortItems?: Array<{ id: string; label: string; inA: boolean; inB: boolean }>;
  };
}


export const UNIVERSAL_EVALUATION_CHIPS = {
  Engagement: [
    "High focus throughout",
    "Confident explaining aloud",
    "Hesitant without reassurance",
    "Needed redirection",
  ],
  "General Working": [
    "Showed working clearly",
    "Needed scaffolding to set out",
    "Self-corrected after prompt",
  ],
} as const;

export interface LessonEvaluationChips {
  canDo: string[];
  needsSupport: string[];
  commonMistakes: string[];
}

export const PROCESS_CHIPS = {
  Manipulatives: [
    "Used counters accurately 1:1",
    "Successfully built number with Base-10",
    "Needed support grouping tens",
    "Relied heavily on 100-square",
    "Ready to move from 10-frame to abstract",
    "Struggled to bridge through 10",
  ],
  "Whiteboard Work": [
    "Clear number formation",
    "Reversed digits",
    "Showed working clearly",
    "Needed scaffolding to set out",
    "Self-corrected after prompt",
  ],
  Engagement: [
    "High focus throughout",
    "Confident explaining aloud",
    "Hesitant without reassurance",
    "Needed redirection",
  ],
} as const;

export const POSITIVE_PROCESS_CHIPS = new Set<string>([
  "Used counters accurately 1:1",
  "Successfully built number with Base-10",
  "Ready to move from 10-frame to abstract",
  "Clear number formation",
  "Showed working clearly",
  "Self-corrected after prompt",
  "High focus throughout",
  "Confident explaining aloud",
]);

export interface StrandScores {
  Number: number; // 0-100
  Measures: number; // 0-100
  "Shape & Space": number; // 0-100
  "Handling Data": number; // 0-100
}

export interface ProcessScores {
  Fluency: number; // 0-100
  Reasoning: number; // 0-100
}

export interface GLPtmBaseline {
  assessmentWindow: string; // e.g., "Autumn 2026", "Summer 2026"
  sas: number; // GL Assessment Standard Age Score (69–141, 100 = national average)
  stanine: number; // 1–9
  weakStrands: string[]; // Priority weak CCEA strands
  notes: string; // Diagnostic notes from GL PTM report
  recordedDate: string; // YYYY-MM-DD
}

export type AssessmentSource = "iPad Import" | "Teacher Entry" | "Sample Data";

export interface PupilSnapshot {
  narrative: string; // 3–4 sentence synthesis
  currentStrength: string;
  keyStickingPoint: string;
  nextSessionFocus: string;
  updatedAt: string;
  generatedByAI: boolean;
  syncedCheckInDate?: string; // YYYY-MM-DD of latest check-in reflected
  syncedCheckInLabel?: string; // e.g. "Baseline 2 (18 Dec)"
}

export interface PTMAssessmentRecord {
  id: string;
  pupilId: string;
  type: AssessmentType;
  date: string; // YYYY-MM-DD
  ptmEquivalent: string; // e.g., PTM 7
  scaledScore: number; // 12-question adaptive check-in indicator 70-130
  secureLevel: number; // 1-6 (maps to P2-P7)
  correctCount: number;
  totalQuestions: number;
  strandScores: StrandScores;
  strandCounts?: { N: number; M: number; S: number; D: number };
  processScores: ProcessScores;
  source?: AssessmentSource;
  rawCode?: string;
  missedTopics?: string[]; // Specific missed question prompts/strands for AI differentiation
  summaryNote?: string;
}

export interface PupilDifferentiationItem {
  pupilName: string;
  scaffold: string;
  targetNumbers: string;
  manipulative: string;
}

export type SpiralQuestionSection =
  | "warmupRetrieval"
  | "coreFocus"
  | "stretchReasoning";

export type QuestionModality = "text" | "visual" | "hybrid";

export type SpiralQuestionVisual =
  | { type: "ten-frame"; red: number; yellow?: number; frames: 1 | 2 }
  | { type: "base-10"; hundreds: number; tens: number; ones: number }
  | {
      type: "bar-model";
      whole: number | "?";
      parts: Array<number | "?">;
      label?: string;
    }
  | {
      type: "number-line";
      min: number;
      max: number;
      step: number;
      start: number;
      jump?: number;
      mystery?: boolean;
    }
  | { type: "clock"; hour: number; minute: number }
  | {
      type: "uk-coins";
      coins: Array<
        "1p" | "2p" | "5p" | "10p" | "20p" | "50p" | "£1" | "£2" | "£5" | "£10"
      >;
    }
  | {
      type: "bar-chart";
      title: string;
      unit: string;
      bars: Array<{ label: string; value: number; color?: string }>;
      hideValues?: boolean;
      axisStep?: number;
      orientation?: "vertical" | "horizontal";
    }
  | {
      type: "pictogram";
      title: string;
      keyVal: number;
      keyUnit?: string;
      symbol: "star" | "apple" | "book" | "circle" | "square" | "smiley";
      rows: Array<{ label: string; value: number }>;
    }
  | {
      type: "venn";
      title?: string;
      leftLabel: string;
      rightLabel: string;
      leftItems?: string[];
      bothItems?: string[];
      rightItems?: string[];
      neitherItems?: string[];
      targetItem?: string;
      targetRegion?: "left" | "right" | "both" | "neither";
      neitherLabel?: string;
    }
  | {
      type: "tally-chart";
      title: string;
      rows: Array<{ label: string; count: number }>;
      hideTotals?: boolean;
    }
  | {
      type: "shape";
      shape:
        | "triangle"
        | "square"
        | "rectangle"
        | "pentagon"
        | "hexagon"
        | "octagon"
        | "cube"
        | "cuboid"
        | "cylinder"
        | "square-pyramid"
        | "symmetry-butterfly"
        | "right-angle";
      dimensionLabels?: string[];
    }
  | {
      type: "measure";
      kind: "ruler" | "jug" | "scale";
      value: number;
      max: number;
      unit: string;
      label?: string;
      hideReading?: boolean;
    }
  | {
      type: "fraction-bar";
      totalParts: number;
      shadedParts: number;
      label?: string;
      secondBar?: { totalParts: number; shadedParts: number; label?: string };
    };

export interface SpiralQuestion {
  id: string;
  prompt: string;
  answer: string;
  topicTag?: string;
  section: SpiralQuestionSection;
  modality?: QuestionModality;
  visual?: SpiralQuestionVisual;
  hint?: string;
}

export interface SpiralQuestionBank {
  warmupRetrieval: SpiralQuestion[];
  coreFocus: SpiralQuestion[];
  stretchReasoning: SpiralQuestion[];
  updatedAt: string;
  generatedByAI?: boolean;
}

export interface ProjectedQuestionSet {
  groupId: string;
  day: Weekday;
  title: string;
  sectionLabel: string;
  questions: SpiralQuestion[];
  activeIndex: number;
}

export interface WarmUpItem {
  id: string;
  prompt: string;
  answer: string;
  visual?: SpiralQuestionVisual;
  hint?: string;
}

export interface WarmUpSprintItem {
  expression: string;
  answer: string;
  linkedFact?: string;
}

export interface StructuredWarmUpPlan {
  prompt: string;
  answer: string;
  flashMode?: boolean;
  flashLabel?: string;
  visual?: SpiralQuestionVisual;
  revealSteps?: string[];
  sprintItems?: WarmUpSprintItem[];
  linkedFactLabel?: string;
}

export interface HandsOnSumExample {
  label: string;
  operation: "+" | "-";
  partA: number;
  partB: number;
  whole: number;
  startVal: number;
  jumps: number[];
}

export interface StructuredHandsOnPlan {
  instructions: string;
  keyPrompts?: string[];
  preloadCaption?: string;
}

export interface StructuredShowMePlan {
  question: string;
  answer: string;
  topicTag?: string;
  visual?: SpiralQuestionVisual;
  workingMethodHint?: string;
}

export interface LessonPlan {
  day?: Weekday;
  title: string;
  status: LessonStatus;
  statusReason: string;
  niObjective: string;
  targetStrand: NIStrand;
  recommendedTool: ManipulativeTool;
  visualSummary?: string;
  visualConfig?: LessonVisualConfig;
  focusReminder: string;
  warmUp: string;
  handsOnActivity: string;
  showMeCheck: string;
  warmUpItems?: WarmUpItem[];
  structuredWarmUp?: StructuredWarmUpPlan;
  structuredHandsOn?: StructuredHandsOnPlan;
  structuredShowMe?: StructuredShowMePlan;
  pupilDifferentiation?: PupilDifferentiationItem[];
  resourcesNeeded: string[];
  evaluationChips?: LessonEvaluationChips;
  questionBank?: SpiralQuestionBank;
  updatedAt: string;
  updatedByAI?: boolean;
}

export interface Pupil {
  id: string;
  name: string; // First name or initials only
  yearGroup: YearGroup;
  profileNote: string; // Editable sharing note for class teachers / parents
  glPtmBaseline?: GLPtmBaseline;
  currentSnapshot?: PupilSnapshot;
}

export interface WeeklyArchiveEntry {
  id: string;
  weekCommencing: string; // YYYY-MM-DD (Monday of the archived week)
  weekLabel: string; // e.g., "14 Dec 2026"
  archivedAt: string; // ISO timestamp
  archiveTrigger: "auto" | "manual";
  currentFocus: string;
  schedule: WeeklySchedule;
  timeSlot: string;
  pupilsSnapshot: Array<{ id: string; name: string; yearGroup: YearGroup }>;
  weeklyLessons: Partial<Record<Weekday, LessonPlan>>;
  sessionLogs: SessionLogEntry[]; // Full Post-Lesson Teacher Logs recorded for that week
}

export interface SupportGroup {
  id: string;
  name: string;
  schedule: WeeklySchedule;
  timeSlot: string; // e.g., "09:15 – 09:40"
  currentFocus: string;
  pupils: Pupil[];
  nextLesson: LessonPlan; // Kept synced to next upcoming scheduled session
  weeklyLessons: Partial<Record<Weekday, LessonPlan>>;
  activeWeekCommencing?: string; // YYYY-MM-DD Monday of active week
  weeklyArchives?: WeeklyArchiveEntry[]; // Archived completed weeks (newest first)
}

export interface PupilSessionLog {
  pupilId: string;
  attendance: AttendanceStatus;
  effort: 1 | 2 | 3 | null;
  understanding: 1 | 2 | 3 | null;
  chips: string[];
  note: string;
}

export interface SessionLogEntry {
  id: string;
  groupId: string;
  date: string; // YYYY-MM-DD
  sessionDay?: Weekday;
  lessonTitle: string;
  teacherNotes?: string; // General post-lesson teacher comments & next steps
  pupilLogs: PupilSessionLog[];
  createdAt: string;
}

export interface HubState {
  version: 1;
  schoolName: string;
  termLabel: string;
  teacherName: string;
  principalSummary: string;
  groups: SupportGroup[];
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
}
