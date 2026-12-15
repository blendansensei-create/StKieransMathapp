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
  | "hundred-square"
  | "ten-frames"
  | "base-10"
  | "part-whole-number-line";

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

export const TOOL_LABELS: Record<ManipulativeTool, string> = {
  "hundred-square": "100-Square Grid",
  "ten-frames": "Ten-Frames (10 / 20)",
  "base-10": "Base-10 Place Value Mat",
  "part-whole-number-line": "Part-Whole & Number Line",
};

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

export interface PupilSnapshot {
  narrative: string; // 3–4 sentence synthesis
  currentStrength: string;
  keyStickingPoint: string;
  nextSessionFocus: string;
  updatedAt: string;
  generatedByAI: boolean;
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
  processScores: ProcessScores;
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

export interface SpiralQuestion {
  id: string;
  prompt: string;
  answer: string;
  topicTag?: string;
  section: SpiralQuestionSection;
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

export interface LessonPlan {
  day?: Weekday;
  title: string;
  status: LessonStatus;
  statusReason: string;
  niObjective: string;
  targetStrand: NIStrand;
  recommendedTool: ManipulativeTool;
  focusReminder: string;
  warmUp: string;
  handsOnActivity: string;
  showMeCheck: string;
  pupilDifferentiation?: PupilDifferentiationItem[];
  resourcesNeeded: string[];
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

export interface SupportGroup {
  id: string;
  name: string;
  schedule: WeeklySchedule;
  timeSlot: string; // e.g., "09:15 – 09:40"
  currentFocus: string;
  pupils: Pupil[];
  nextLesson: LessonPlan; // Kept synced to next upcoming scheduled session
  weeklyLessons: Partial<Record<Weekday, LessonPlan>>;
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
