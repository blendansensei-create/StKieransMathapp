import {
  AssessmentSource,
  LessonPlan,
  LessonVisualConfig,
  ManipulativeTool,
  NIStrand,
  PTMAssessmentRecord,
  Pupil,
  PupilDifferentiationItem,
  PupilSnapshot,
  QuestionModality,
  SCHEDULE_DAYS,
  SessionLogEntry,
  SpiralQuestion,
  SpiralQuestionBank,
  SpiralQuestionVisual,
  SupportGroup,
  TOOL_LABELS,
  TOOL_STRAND_MAP,
  WEEKDAY_FULL_LABELS,
  Weekday,
  WeeklyArchiveEntry,
  WeeklySchedule,
  YEAR_GROUP_META,
  YearGroup,
} from "../types";
import { isPositiveEvaluationChip } from "./evaluationChips";

export type RagStatus = "Secure" | "Developing" | "Priority Gap";

export const CCEA_PRIORITY_STRANDS = [
  "Number — Place Value",
  "Number — Mental Calculation",
  "Number — Addition & Subtraction",
  "Number — Multiplication & Division",
  "Number — Fractions & Decimals",
  "Number — Money (£/p)",
  "Measures — Metric Units (cm/m/g/kg/ml/l)",
  "Measures — Time & Clocks",
  "Shape & Space",
  "Handling Data",
  "Processes — Fluency",
  "Processes — Mathematical Reasoning",
] as const;

export const GL_PTM_WINDOWS = [
  "Autumn 2026",
  "Spring 2027",
  "Summer 2026",
  "Autumn 2025",
  "Summer 2025",
] as const;

export function getRagStatus(percent: number): RagStatus {
  if (percent >= 75) return "Secure";
  if (percent >= 50) return "Developing";
  return "Priority Gap";
}

export function getRagColour(status: RagStatus): {
  bar: string;
  text: string;
  bg: string;
  border: string;
} {
  if (status === "Secure") {
    return {
      bar: "#059669",
      text: "text-emerald-800",
      bg: "bg-emerald-50",
      border: "border-emerald-200",
    };
  }
  if (status === "Developing") {
    return {
      bar: "#D97706",
      text: "text-amber-800",
      bg: "bg-amber-50",
      border: "border-amber-200",
    };
  }
  return {
    bar: "#DC2626",
    text: "text-red-800",
    bg: "bg-red-50",
    border: "border-red-200",
  };
}

export function getSasBand(sas: number): {
  label: string;
  text: string;
  bg: string;
  border: string;
  bar: string;
} {
  if (sas >= 112) {
    return {
      label: "Above Average",
      text: "text-emerald-800",
      bg: "bg-emerald-50",
      border: "border-emerald-200",
      bar: "#059669",
    };
  }
  if (sas >= 89) {
    return {
      label: "Average Band (89–111)",
      text: "text-teal-800",
      bg: "bg-teal-50",
      border: "border-teal-200",
      bar: "#0F766E",
    };
  }
  if (sas >= 80) {
    return {
      label: "Below Average (Support)",
      text: "text-amber-800",
      bg: "bg-amber-50",
      border: "border-amber-200",
      bar: "#D97706",
    };
  }
  return {
    label: "Priority Support (<80)",
    text: "text-red-800",
    bg: "bg-red-50",
    border: "border-red-200",
    bar: "#DC2626",
  };
}

export function getStanineBand(stanine: number): string {
  if (stanine >= 7) return "Above Average (7–9)";
  if (stanine >= 4) return "Average (4–6)";
  return "Below Average (1–3)";
}

export function getAssessmentAccuracyPct(record: PTMAssessmentRecord): number {
  if (!record.totalQuestions) return 0;
  return Math.round((record.correctCount / record.totalQuestions) * 100);
}

export function getPupilAssessments(
  pupilId: string,
  assessments: PTMAssessmentRecord[]
): PTMAssessmentRecord[] {
  return assessments
    .filter((a) => a.pupilId === pupilId)
    .sort((a, b) => {
      const byDate = a.date.localeCompare(b.date);
      if (byDate !== 0) return byDate;
      return a.id.localeCompare(b.id);
    });
}

export function inferAssessmentSource(record: PTMAssessmentRecord): AssessmentSource {
  if (record.source) return record.source;
  if (record.id.startsWith("asm-ipad-")) return "iPad Import";
  if (/^asm-p\d+-/.test(record.id)) return "Sample Data";
  return "Teacher Entry";
}

export function getRecordStrandCounts(record: PTMAssessmentRecord): {
  N: number;
  M: number;
  S: number;
  D: number;
} {
  if (record.strandCounts) return record.strandCounts;
  const perStrand = Math.max(1, Math.round((record.totalQuestions || 12) / 4));
  const toCount = (pct: number) =>
    Math.max(0, Math.min(perStrand, Math.round((pct / 100) * perStrand)));
  return {
    N: toCount(record.strandScores.Number),
    M: toCount(record.strandScores.Measures),
    S: toCount(record.strandScores["Shape & Space"]),
    D: toCount(record.strandScores["Handling Data"]),
  };
}

export interface LabeledCheckInRecord {
  record: PTMAssessmentRecord;
  periodLabel: string; // e.g. "Baseline 1 (18 Sept)" or "Monthly (23 Nov)"
  periodName: string; // e.g. "Baseline 1" or "Baseline 2" or "Monthly"
  source: AssessmentSource;
  accuracyPct: number;
  strandCounts: { N: number; M: number; S: number; D: number };
}

/**
 * Produces numbered period labels whenever a pupil has multiple check-ins of the same
 * type (e.g., Baseline 1 (18 Sept), Baseline 2 (18 Dec)), alongside inferred source & counts.
 */
export function labelPupilAssessments(
  records: PTMAssessmentRecord[]
): LabeledCheckInRecord[] {
  const ordered = [...records].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    return a.id.localeCompare(b.id);
  });

  const totalsByType: Record<string, number> = {};
  ordered.forEach((rec) => {
    totalsByType[rec.type] = (totalsByType[rec.type] ?? 0) + 1;
  });

  const seenByType: Record<string, number> = {};
  return ordered.map((record) => {
    seenByType[record.type] = (seenByType[record.type] ?? 0) + 1;
    const countOfType = totalsByType[record.type] ?? 1;
    const seq = seenByType[record.type];
    const periodName = countOfType > 1 ? `${record.type} ${seq}` : record.type;
    const periodLabel = `${periodName} (${formatShortDate(record.date)})`;
    return {
      record,
      periodLabel,
      periodName,
      source: inferAssessmentSource(record),
      accuracyPct: getAssessmentAccuracyPct(record),
      strandCounts: getRecordStrandCounts(record),
    };
  });
}

export function getLessonForDay(group: SupportGroup, day: Weekday): LessonPlan {
  const fromWeek = group.weeklyLessons?.[day];
  if (fromWeek) return fromWeek;
  return { ...group.nextLesson, day };
}

export function getDefaultScheduledDay(schedule: WeeklySchedule): Weekday {
  const days = SCHEDULE_DAYS[schedule];
  const jsDay = new Date().getDay(); // 0=Sun, 1=Mon...5=Fri
  const map: Record<number, Weekday> = {
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thu",
    5: "Fri",
  };
  const today = map[jsDay];
  if (today && days.includes(today)) return today;
  // Next scheduled day in week, or first scheduled day
  if (jsDay >= 1 && jsDay <= 5) {
    const order: Weekday[] = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    const todayIdx = jsDay - 1;
    const upcoming = days.find((d) => order.indexOf(d) >= todayIdx);
    if (upcoming) return upcoming;
  }
  return days[0];
}

export function getWeekdayFromIsoDate(isoDate: string): Weekday | null {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return null;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const map: Record<number, Weekday> = {
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thu",
    5: "Fri",
  };
  return map[d.getDay()] ?? null;
}

/**
 * Returns the remaining upcoming scheduled days in the week after `afterDay`
 * (or derived from `isoDate`). If `afterDay` is the last scheduled day of the week
 * or falls on a weekend, returns all scheduled days for the upcoming week cycle.
 */
export function getRemainingScheduledDays(
  schedule: WeeklySchedule,
  afterDay?: Weekday | null,
  isoDate?: string
): Weekday[] {
  const scheduled = SCHEDULE_DAYS[schedule];
  const order: Weekday[] = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const refDay = afterDay ?? (isoDate ? getWeekdayFromIsoDate(isoDate) : null);
  if (!refDay) return scheduled;

  const refIdx = order.indexOf(refDay);
  const remaining = scheduled.filter((d) => order.indexOf(d) > refIdx);
  return remaining.length > 0 ? remaining : scheduled;
}

export function formatVisualPreviewLabel(
  lesson: Pick<LessonPlan, "recommendedTool" | "visualSummary" | "visualConfig">
): string {
  if (lesson.visualSummary && lesson.visualSummary.trim()) {
    return lesson.visualSummary.trim();
  }
  if (lesson.visualConfig?.caption && lesson.visualConfig.caption.trim()) {
    return lesson.visualConfig.caption.trim();
  }
  const strand = TOOL_STRAND_MAP[lesson.recommendedTool];
  const label = TOOL_LABELS[lesson.recommendedTool];
  return `${strand} visual ready: ${label}`;
}

function inferStrandFromFocus(focus: string, fallbackStrand?: NIStrand): NIStrand {
  if (fallbackStrand) return fallbackStrand;
  const f = focus.toLowerCase();
  if (/(bar chart|pictogram|venn|carroll|tally|frequency|graph|data|handling data)/.test(f)) {
    return "Handling Data";
  }
  if (/(shape|2d|3d|symmetr|mirror|angle|acute|obtuse|coordinate|compass|net|polygon|prism|pyramid)/.test(f)) {
    return "Shape & Space";
  }
  if (/(measure|ruler|cm|mm|metre|jug|ml|litre|scale|mass|weight|gram|kg|clock|time|money|coin|£|pence|perimeter|area)/.test(f)) {
    return "Measures";
  }
  return "Number";
}

function getStarterToolsForStrand(
  strand: NIStrand,
  focus: string
): Array<{ tool: ManipulativeTool; visualSummary: string; visualConfig?: LessonVisualConfig; manipulativeLabel: string }> {
  const f = focus.toLowerCase();
  if (strand === "Measures") {
    if (/(time|clock|hour|minute)/.test(f)) {
      return [
        { tool: "clock", visualSummary: "Analogue & Digital Clock — o'clock & half past", visualConfig: { caption: "Practise reading o'clock and half past", clock: { hours: 3, minutes: 30, stepMode: 5, showDigital: true, showPastTo: true } }, manipulativeLabel: "Interactive Analogue & Digital Clock" },
        { tool: "clock", visualSummary: "Analogue & Digital Clock — quarter past & quarter to", visualConfig: { caption: "Compare quarter past and quarter to", clock: { hours: 7, minutes: 45, stepMode: 5, showDigital: true, showPastTo: true } }, manipulativeLabel: "Interactive Analogue & Digital Clock" },
        { tool: "clock", visualSummary: "Analogue & Digital Clock — 5-minute intervals", visualConfig: { caption: "Count in 5-minute jumps around the clock", clock: { hours: 10, minutes: 20, stepMode: 5, showDigital: false, showPastTo: true } }, manipulativeLabel: "Interactive Analogue & Digital Clock" },
        { tool: "clock", visualSummary: "Analogue & Digital Clock — 1-minute precision & elapsed time", visualConfig: { caption: "Find the time 25 minutes later", clock: { hours: 2, minutes: 18, stepMode: 1, showDigital: false, elapsedPrompt: "What time will it be in 25 minutes?" } }, manipulativeLabel: "Interactive Analogue & Digital Clock" },
      ];
    }
    if (/(money|coin|£|pence|change|shop)/.test(f)) {
      return [
        { tool: "uk-money", visualSummary: "UK Coins & Notes — making exact amounts", visualConfig: { caption: "Build 47p using the fewest UK coins", ukMoney: { targetPence: 47, coins: [20, 20, 5, 2], shopItemLabel: "Pencil case" } }, manipulativeLabel: "UK Coins & Notes tray (£/p)" },
        { tool: "uk-money", visualSummary: "UK Coins & Notes — counting & comparing totals", visualConfig: { caption: "Count mixed silver and copper coins", ukMoney: { targetPence: 85, coins: [50, 20, 10, 5], hideTotal: true } }, manipulativeLabel: "UK Coins & Notes tray (£/p)" },
        { tool: "uk-money", visualSummary: "UK Coins & Notes — finding change from £1 & £2", visualConfig: { caption: "Shop challenge: pay with £2 and check change", ukMoney: { targetPence: 135, paidPence: 200, coins: [100, 20, 10, 5], shopItemLabel: "Storybook" } }, manipulativeLabel: "UK Coins & Notes tray (£/p)" },
        { tool: "uk-money", visualSummary: "UK Coins & Notes — multi-item shopping totals", visualConfig: { caption: "Pay for two items using notes and coins", ukMoney: { targetPence: 365, paidPence: 500, coins: [200, 100, 50, 10, 5], shopItemLabel: "Art set" } }, manipulativeLabel: "UK Coins & Notes tray (£/p)" },
      ];
    }
    if (/(length|ruler|cm|mm|metre)/.test(f)) {
      return [
        { tool: "ruler", visualSummary: "Interactive 30 cm Ruler — measuring whole cm", visualConfig: { caption: "Align at 0 cm and read to the nearest cm", ruler: { objectType: "pencil", lengthCm: 14, startOffsetCm: 0 } }, manipulativeLabel: "30 cm Interactive Ruler" },
        { tool: "ruler", visualSummary: "Interactive 30 cm Ruler — 0.5 cm half-centimetre steps", visualConfig: { caption: "Read half-centimetre ticks accurately", ruler: { objectType: "ribbon", lengthCm: 12.5, startOffsetCm: 0 } }, manipulativeLabel: "30 cm Interactive Ruler" },
        { tool: "ruler", visualSummary: "Interactive 30 cm Ruler — broken ruler challenge", visualConfig: { caption: "Find the true length when starting at 4 cm", ruler: { objectType: "crayon", lengthCm: 9.5, startOffsetCm: 4, hideReading: true } }, manipulativeLabel: "30 cm Interactive Ruler" },
        { tool: "ruler", visualSummary: "Interactive 30 cm Ruler — mm & cm comparison", visualConfig: { caption: "Read length in both cm and mm", ruler: { objectType: "bar", lengthCm: 7.4, startOffsetCm: 2, hideReading: true } }, manipulativeLabel: "30 cm Interactive Ruler" },
      ];
    }
    return [
      { tool: "ruler", visualSummary: "Interactive 30 cm Ruler — reading cm & 0.5 cm scales", visualConfig: { caption: "Measure objects accurately from 0 cm", ruler: { objectType: "pencil", lengthCm: 13.5, startOffsetCm: 0 } }, manipulativeLabel: "30 cm Interactive Ruler" },
      { tool: "jug-scales", visualSummary: "Measuring Jug (1 l) — mystery capacity reading", visualConfig: { caption: "Work out each division on the 1 litre jug", jugScales: { mode: "jug", capacityMax: 1000, value: 650, hideReading: true } }, manipulativeLabel: "Interactive Measuring Jug (ml/l)" },
      { tool: "jug-scales", visualSummary: "Weighing Scales (1 kg) — reading g & kg intervals", visualConfig: { caption: "Read the pointer between labelled 100 g marks", jugScales: { mode: "scales", capacityMax: 1000, value: 450, hideReading: true } }, manipulativeLabel: "Interactive Weighing Scales (g/kg)" },
      { tool: "uk-money", visualSummary: "UK Coins & Notes — applied Measures & Money problems", visualConfig: { caption: "Calculate total cost and change in £ and p", ukMoney: { targetPence: 175, paidPence: 200, coins: [100, 50, 20, 5] } }, manipulativeLabel: "UK Coins & Notes (£/p)" },
    ];
  }

  if (strand === "Shape & Space") {
    return [
      { tool: "shape-explorer", visualSummary: "2D & 3D Shape Explorer — properties, right angles & nets", visualConfig: { caption: "Inspect sides, vertices, and right angles on 2D shapes", shapeExplorer: { dimension: "2D", shapeId: "pentagon", showLabels: true, showRightAngles: true } }, manipulativeLabel: "2D & 3D Shape Explorer" },
      { tool: "symmetry-grid", visualSummary: "Interactive Symmetry Mirror Grid — reflection challenge", visualConfig: { caption: "Reflect each coloured square across the vertical mirror line", symmetry: { gridSize: 8, axis: "vertical", challengeMode: true } }, manipulativeLabel: "Symmetry Mirror Grid" },
      { tool: "angle-comparer", visualSummary: "Angle Comparer — acute, right & obtuse tester", visualConfig: { caption: "Use the 90° right-angle corner tester to classify angles", angleComparer: { angleDeg: 125, showRightAngleTester: true, hideReading: true } }, manipulativeLabel: "Interactive Angle Comparer" },
      { tool: "coord-compass", visualSummary: "1st-Quadrant Coordinates & 8-Point Compass Turns", visualConfig: { caption: "Plot vertices and describe quarter/half turns", coordCompass: { mode: "coordinates", gridMax: 6, points: [{ x: 1, y: 1, label: "A" }, { x: 5, y: 1, label: "B" }, { x: 3, y: 5, label: "C" }], connectPolygon: true } }, manipulativeLabel: "Coordinate & Compass Grid" },
    ];
  }

  if (strand === "Handling Data") {
    return [
      { tool: "data-visualizer", visualSummary: "Tally & Frequency Table — collecting & totalling class data", visualConfig: { caption: "Count in fives using tally gates and compare frequencies", dataVisualizer: { chartType: "tally", title: "Favourite Breaktime Fruit", categories: [{ label: "Apples", value: 14 }, { label: "Bananas", value: 9 }, { label: "Grapes", value: 16 }, { label: "Oranges", value: 7 }] } }, manipulativeLabel: "Tally & Frequency Visualizer" },
      { tool: "data-visualizer", visualSummary: "Scaled Bar Chart (step 2) with draggable ruler guide", visualConfig: { caption: "Slide the horizontal ruler guide to read values between axis labels", dataVisualizer: { chartType: "bar", title: "How Primary 4 Travels to School", axisStep: 2, guideValue: 11, categories: [{ label: "Walk", value: 15 }, { label: "Car", value: 11 }, { label: "Bus", value: 8 }, { label: "Bike", value: 6 }] } }, manipulativeLabel: "Scaled Bar Chart Visualizer" },
      { tool: "data-visualizer", visualSummary: "Pictogram (Key: 1 symbol = 2) with half-symbols", visualConfig: { caption: "Decode whole and half symbols using the key", dataVisualizer: { chartType: "pictogram", title: "Books Read This Week", pictogramKey: 2, pictogramSymbol: "book", categories: [{ label: "Mon", value: 9 }, { label: "Tue", value: 12 }, { label: "Wed", value: 7 }, { label: "Thu", value: 10 }] } }, manipulativeLabel: "Interactive Pictogram" },
      { tool: "data-visualizer", visualSummary: "Venn & Carroll Sorting Diagram — sorting number rules", visualConfig: { caption: "Sort each number tile into the correct Venn region", dataVisualizer: { chartType: "venn", title: "Even Numbers & Multiples of 5", vennLeftLabel: "Even Numbers", vennRightLabel: "Multiples of 5" } }, manipulativeLabel: "Venn & Carroll Diagram" },
    ];
  }

  // Number strand
  if (/(fraction|half|quarter|third|fifth|eighth|equivalent|decimal)/.test(f)) {
    return [
      { tool: "fraction-visual", visualSummary: "Fraction Bars — comparing unit fractions", visualConfig: { caption: "Compare shaded fraction strips side by side", fractions: { mode: "bars", numeratorA: 1, denominatorA: 2, numeratorB: 2, denominatorB: 4, compareMode: true } }, manipulativeLabel: "Interactive Fraction Bars" },
      { tool: "fraction-visual", visualSummary: "Fraction Circles — visualising non-unit fractions", visualConfig: { caption: "Explore quarters and eighths on fraction circles", fractions: { mode: "circles", numeratorA: 3, denominatorA: 4, numeratorB: 6, denominatorB: 8, compareMode: true } }, manipulativeLabel: "Interactive Fraction Circles" },
      { tool: "part-whole-number-line", visualSummary: "Bar Model & Number Line — fractions of amounts", visualConfig: { caption: "Split the bar into equal parts to find a fraction of an amount", partWhole: { viewMode: "bar-model", whole: 24, partA: 18, partB: 6, startVal: 0, jump1: 12, jump2: 6, maxRange: 50 } }, manipulativeLabel: "Bar Model & Number Line" },
      { tool: "fraction-visual", visualSummary: "Fraction Bars — equivalence & ordering challenge", visualConfig: { caption: "Decide which fraction is larger and explain why", fractions: { mode: "bars", numeratorA: 2, denominatorA: 3, numeratorB: 5, denominatorB: 8, compareMode: true } }, manipulativeLabel: "Interactive Fraction Bars" },
    ];
  }

  return [
    { tool: "ten-frames", visualSummary: "Double Ten-Frames — concrete number bonds & bridging 10", visualConfig: { caption: "Model bridging through 10 with red and yellow counters", tenFrames: { frameCount: 2, redCount: 8, yellowCount: 5 } }, manipulativeLabel: "Double Ten-Frames & counters" },
    { tool: "base-10", visualSummary: "Base-10 H|T|O Mat — place value & regrouping", visualConfig: { caption: "Build and regroup Hundreds, Tens and Ones", base10: { hundreds: 1, tens: 4, ones: 6 } }, manipulativeLabel: "Base-10 Dienes blocks & H|T|O mat" },
    { tool: "hundred-square", visualSummary: "Interactive 100-Square — +10/-10 jumps & patterns", visualConfig: { caption: "Highlight +10 / -10 vertical jumps on the 100-square", hundredSquare: { highlighted: [24, 34, 44, 54], skipStep: 10 } }, manipulativeLabel: "100-Square Grid & whiteboard" },
    { tool: "part-whole-number-line", visualSummary: "Part-Whole Bar Model & Number Line — applied reasoning", visualConfig: { caption: "Use the bar model and number line jumps to justify your answer", partWhole: { viewMode: "bar-model", whole: 42, partA: 28, partB: 14, startVal: 28, jump1: 10, jump2: 4, maxRange: 50 } }, manipulativeLabel: "Part-Whole Bar Model & Number Line" },
  ];
}

export function buildStarterWeeklyLessons(
  group: Pick<SupportGroup, "name" | "schedule" | "currentFocus" | "pupils">,
  baseLesson?: LessonPlan
): Partial<Record<Weekday, LessonPlan>> {
  const days = SCHEDULE_DAYS[group.schedule];
  const focus = group.currentFocus.trim() || "Core Number & Place Value";
  const inferredStrand = inferStrandFromFocus(focus, baseLesson?.targetStrand);
  const strandToolSequence = getStarterToolsForStrand(inferredStrand, focus);
  const pupilNames = group.pupils.map((p) => p.name);
  const namesList =
    pupilNames.length > 0 ? pupilNames.join(", ") : "all pupils in the group";

  const stageTemplates: Array<{
    phase: string;
    status: LessonPlan["status"];
    warmUpPrefix: string;
    handsOnPrefix: string;
    showMePrefix: string;
  }> = [
    {
      phase: "Concrete Foundations",
      status: "Consolidate",
      warmUpPrefix: "5-min Concrete Flash Retrieval",
      handsOnPrefix: "15-min Guided Concrete Modelling",
      showMePrefix: "5-min Guided Whiteboard Show-Me",
    },
    {
      phase: "Structured Practice & Visual Bridging",
      status: "Consolidate",
      warmUpPrefix: "5-min Quick Partner Recall",
      handsOnPrefix: "15-min Visual-to-Jotting Bridge",
      showMePrefix: "5-min Step-by-Step Whiteboard Check",
    },
    {
      phase: "Independent Representation",
      status: "Consolidate",
      warmUpPrefix: "5-min Pattern & Fluency Warm-Up",
      handsOnPrefix: "15-min Independent Practice with Check-Ins",
      showMePrefix: "5-min Spot-the-Mistake Whiteboard Check",
    },
    {
      phase: "Applied Reasoning & Word Problems",
      status: "Advance",
      warmUpPrefix: "5-min Rapid Mental Fluency",
      handsOnPrefix: "15-min Northern Ireland Real-World Reasoning",
      showMePrefix: "5-min Explain-Your-Working Show-Me",
    },
    {
      phase: "Weekly Review & Mastery Transfer",
      status: "Advance",
      warmUpPrefix: "5-min Cumulative Weekly Retrieval",
      handsOnPrefix: "15-min Mixed Challenge Carousel",
      showMePrefix: "5-min End-of-Week Mastery Check",
    },
  ];

  const weekly: Partial<Record<Weekday, LessonPlan>> = {};
  const nowIso = new Date().toISOString();

  days.forEach((day, idx) => {
    const tpl = stageTemplates[Math.min(idx, stageTemplates.length - 1)];
    const visualSpec = strandToolSequence[idx % strandToolSequence.length];
    const diff: PupilDifferentiationItem[] = group.pupils.map((p, pIdx) => {
      const weak = p.glPtmBaseline?.weakStrands[0] ?? focus;
      const sasInfo = p.glPtmBaseline ? `SAS ${p.glPtmBaseline.sas}` : YEAR_GROUP_META[p.yearGroup].ptmLevel;
      return {
        pupilName: p.name,
        scaffold:
          pIdx % 2 === 0
            ? `Model concrete steps aloud targeting ${weak} (${sasInfo}).`
            : `Encourage verbal explanation before abstract jotting (${sasInfo}).`,
        targetNumbers:
          idx === 0
            ? "Core anchor values within year-group band"
            : idx >= days.length - 1
            ? "Extended two-step challenge values (£/p or metric units)"
            : "Progressive bridging values with scaffolded prompts",
        manipulative: visualSpec.manipulativeLabel,
      };
    });

    if (idx === 0 && baseLesson) {
      const hydratedBase: LessonPlan = {
        ...baseLesson,
        day,
        visualSummary: baseLesson.visualSummary ?? visualSpec.visualSummary,
        visualConfig: baseLesson.visualConfig ?? visualSpec.visualConfig,
        pupilDifferentiation:
          baseLesson.pupilDifferentiation && baseLesson.pupilDifferentiation.length > 0
            ? baseLesson.pupilDifferentiation
            : diff,
      };
      weekly[day] = {
        ...hydratedBase,
        questionBank:
          baseLesson.questionBank ??
          buildStarterQuestionBank(group, hydratedBase, [], idx),
      };
      return;
    }

    const builtLesson: LessonPlan = {
      day,
      title: `${WEEKDAY_FULL_LABELS[day]}: ${focus.slice(0, 36)} — ${tpl.phase}`,
      status: tpl.status,
      statusReason: `Session ${idx + 1} of ${days.length} on the ${group.schedule}/week sequence, progressing from concrete modelling to independent application.`,
      niObjective: `CCEA NI Curriculum Mathematics & Numeracy (${inferredStrand}): Build progressive fluency and reasoning in ${focus}.`,
      targetStrand: inferredStrand,
      recommendedTool: visualSpec.tool,
      visualSummary: visualSpec.visualSummary,
      visualConfig: visualSpec.visualConfig,
      focusReminder: `Session ${idx + 1} (${WEEKDAY_FULL_LABELS[day]}) for ${namesList}: tailor prompts to each pupil's PTM baseline and whiteboard confidence.`,
      warmUp: `${tpl.warmUpPrefix}: Rapid retrieval on ${focus} involving ${namesList} using mini whiteboards and the ${TOOL_LABELS[visualSpec.tool]}.`,
      handsOnActivity: `${tpl.handsOnPrefix}: Structured small-group practice on ${focus} (${tpl.phase}) using ${visualSpec.manipulativeLabel} with individual prompts for ${namesList}.`,
      showMeCheck: `${tpl.showMePrefix}: Every pupil (${namesList}) holds up working on 3-2-1 to check readiness for the next session.`,
      pupilDifferentiation: diff,
      resourcesNeeded: [
        "Mini whiteboards & dry-wipe pens",
        visualSpec.manipulativeLabel,
        "Interactive classroom projector visual",
      ],
      updatedAt: nowIso,
      updatedByAI: false,
    };
    builtLesson.questionBank = buildStarterQuestionBank(group, builtLesson, [], idx);
    weekly[day] = builtLesson;
  });

  return weekly;
}

function getPrimaryYearBand(pupils: Pupil[]): "lower" | "middle" | "upper" {
  const yg: YearGroup = pupils[0]?.yearGroup ?? "P4";
  if (yg === "P2" || yg === "P3") return "lower";
  if (yg === "P4") return "middle";
  return "upper";
}

type StarterQuestionSpec = {
  prompt: string;
  answer: string;
  topicTag: string;
  modality?: QuestionModality;
  visual?: SpiralQuestionVisual;
};

/**
 * Builds a complete 23-question NI-localised spiral question bank:
 * - 9 varied Prior Topics retrieval questions across earlier strands (no clustering)
 * - 9 Core Lesson Focus questions tailored to all 4 CCEA strands
 * - 5 Stretch & Reasoning application / spot-the-mistake problems
 * Every question carries an exact content-matched topicTag and genuine multi-modal variety
 * (Image/Diagram, Words/Numbers only, and Hybrid).
 */
export function buildStarterQuestionBank(
  group: Pick<SupportGroup, "name" | "currentFocus" | "pupils">,
  lesson: Pick<LessonPlan, "title" | "targetStrand" | "day">,
  _sessionLogs: SessionLogEntry[] = [],
  dayOffset = 0
): SpiralQuestionBank {
  const band = getPrimaryYearBand(group.pupils);
  const strand = lesson.targetStrand;
  const shift = dayOffset % 3;
  const uid = (sec: string, i: number) =>
    `sq-${lesson.day ?? "d"}-${sec}-${i}-${shift}`;

  let warmupSpecs: StarterQuestionSpec[] = [];
  let coreSpecs: StarterQuestionSpec[] = [];
  let stretchSpecs: StarterQuestionSpec[] = [];

  if (band === "lower") {
    // Varied Prior Topics across Place Value, Bonds, Mental Calc, Doubles, Money, Time, Shapes, Measures, Data
    warmupSpecs = [
      {
        prompt: `What number makes 10 with ${3 + shift}?`,
        answer: `${7 - shift}`,
        topicTag: "Number Bonds to 10",
        modality: "hybrid",
        visual: { type: "ten-frame", red: 3 + shift, yellow: 0, frames: 1 },
      },
      {
        prompt: `What is 10 more than ${24 + shift * 2}?`,
        answer: `${34 + shift * 2}`,
        topicTag: "Place Value",
        modality: "text",
      },
      {
        prompt: `Double ${4 + shift} = ?`,
        answer: `${(4 + shift) * 2}`,
        topicTag: "Doubles & Halves",
        modality: "text",
      },
      {
        prompt: `How much money is shown altogether?`,
        answer: `17p`,
        topicTag: "UK Money (£/p)",
        modality: "visual",
        visual: { type: "uk-coins", coins: ["10p", "5p", "2p"] },
      },
      {
        prompt: `What time does this clock show?`,
        answer: `Half past ${3 + shift}`,
        topicTag: "Time & Clocks",
        modality: "visual",
        visual: { type: "clock", hour: 3 + shift, minute: 30 },
      },
      {
        prompt: `Fill the missing number: ${18 + shift}, __, ${20 + shift}`,
        answer: `${19 + shift}`,
        topicTag: "Number Sequence",
        modality: "text",
      },
      {
        prompt: `How many straight sides does this 2D shape have?`,
        answer: `5 sides (pentagon)`,
        topicTag: "2D Shapes",
        modality: "visual",
        visual: { type: "shape", shape: "pentagon" },
      },
      {
        prompt: `Half of ${12 + shift * 2} = ?`,
        answer: `${6 + shift}`,
        topicTag: "Doubles & Halves",
        modality: "text",
      },
      {
        prompt: `Which number is 1 less than ${30 + shift * 10}?`,
        answer: `${29 + shift * 10}`,
        topicTag: "Place Value",
        modality: "text",
      },
    ];

    if (strand === "Measures") {
      coreSpecs = [
        {
          prompt: `Read the ruler: how long is this crayon?`,
          answer: `${7 + shift} cm`,
          topicTag: "Length (cm)",
          modality: "visual",
          visual: { type: "measure", kind: "ruler", value: 7 + shift, max: 10, unit: "cm", label: "Crayon", hideReading: true },
        },
        {
          prompt: `A pencil is ${12 + shift} cm long. A rubber is 5 cm shorter. How long is the rubber?`,
          answer: `${7 + shift} cm`,
          topicTag: "Length (cm)",
          modality: "text",
        },
        {
          prompt: `How much money is shown in these UK coins?`,
          answer: `35p`,
          topicTag: "UK Money (£/p)",
          modality: "visual",
          visual: { type: "uk-coins", coins: ["20p", "10p", "5p"] },
        },
        {
          prompt: `What time does the clock show?`,
          answer: `${4 + shift} o'clock`,
          topicTag: "Time & Clocks",
          modality: "visual",
          visual: { type: "clock", hour: 4 + shift, minute: 0 },
        },
        {
          prompt: `Which is heavier: a 1 kg bag of flour or a 100 g apple?`,
          answer: `1 kg bag of flour`,
          topicTag: "Mass (g / kg)",
          modality: "text",
        },
        {
          prompt: `Two ribbons measure ${8 + shift} cm and 7 cm. What is their total length?`,
          answer: `${15 + shift} cm`,
          topicTag: "Length (cm)",
          modality: "hybrid",
          visual: { type: "bar-model", whole: "?", parts: [8 + shift, 7], label: "Total ribbon length (cm)" },
        },
        {
          prompt: `What change do you get from 20p if an apple costs ${13 + shift}p?`,
          answer: `${7 - shift}p`,
          topicTag: "UK Money (£/p)",
          modality: "text",
        },
        {
          prompt: `How much water is in the measuring jug?`,
          answer: `${400 + shift * 200} ml`,
          topicTag: "Capacity (ml)",
          modality: "visual",
          visual: { type: "measure", kind: "jug", value: 400 + shift * 200, max: 1000, unit: "ml", hideReading: true },
        },
        {
          prompt: `How many 10p coins make 60p?`,
          answer: `6 coins`,
          topicTag: "UK Money (£/p)",
          modality: "text",
        },
      ];
    } else if (strand === "Shape & Space") {
      coreSpecs = [
        {
          prompt: `Name this 2D shape and count its straight sides.`,
          answer: `Hexagon — 6 sides`,
          topicTag: "2D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "hexagon" },
        },
        {
          prompt: `How many vertices (corners) does a triangle have?`,
          answer: `3 vertices`,
          topicTag: "2D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "triangle" },
        },
        {
          prompt: `Name this 3D shape. Can it roll?`,
          answer: `Cylinder — yes, it has a curved surface`,
          topicTag: "3D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "cylinder" },
        },
        {
          prompt: `How many flat square faces does a cube have?`,
          answer: `6 square faces`,
          topicTag: "3D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "cube" },
        },
        {
          prompt: `Does the red dashed line show a true line of symmetry?`,
          answer: `Yes — both sides match when folded`,
          topicTag: "Symmetry",
          modality: "visual",
          visual: { type: "shape", shape: "symmetry-butterfly" },
        },
        {
          prompt: `What special name do we give to a square corner angle?`,
          answer: `A right angle`,
          topicTag: "Angles",
          modality: "visual",
          visual: { type: "shape", shape: "right-angle" },
        },
        {
          prompt: `How many sides do 2 squares have altogether?`,
          answer: `8 sides`,
          topicTag: "2D Shapes",
          modality: "text",
        },
        {
          prompt: `Which 3D shape is shaped like a cereal box: a cylinder, a cuboid, or a sphere?`,
          answer: `Cuboid`,
          topicTag: "3D Shapes",
          modality: "text",
        },
        {
          prompt: `Name a 2D shape that has 4 equal sides and 4 right angles.`,
          answer: `Square`,
          topicTag: "2D Shapes",
          modality: "text",
        },
      ];
    } else if (strand === "Handling Data") {
      coreSpecs = [
        {
          prompt: `Use the pictogram key: how many apples did P3 choose?`,
          answer: `6 apples`,
          topicTag: "Pictograms",
          modality: "visual",
          visual: {
            type: "pictogram",
            title: "Favourite Fruit",
            keyVal: 2,
            symbol: "apple",
            rows: [
              { label: "Apples", value: 6 },
              { label: "Bananas", value: 4 },
              { label: "Grapes", value: 8 },
            ],
          },
        },
        {
          prompt: `Look at the bar chart: which pet is the most popular?`,
          answer: `Dog (8 pupils)`,
          topicTag: "Bar Charts",
          modality: "visual",
          visual: {
            type: "bar-chart",
            title: "Class Pets",
            unit: "pupils",
            bars: [
              { label: "Dog", value: 8 },
              { label: "Cat", value: 6 },
              { label: "Fish", value: 4 },
            ],
            hideValues: true,
          },
        },
        {
          prompt: `In a pictogram where 1 star = 2 points, how many points do 4 stars show?`,
          answer: `8 points`,
          topicTag: "Pictograms",
          modality: "text",
        },
        {
          prompt: `How many pupils voted altogether in this tally: 5 + 5 + 3?`,
          answer: `13 pupils`,
          topicTag: "Tally & Frequency",
          modality: "text",
        },
        {
          prompt: `If 1 book symbol = 2 books, what does HALF a book symbol represent?`,
          answer: `1 book`,
          topicTag: "Pictograms",
          modality: "text",
        },
        {
          prompt: `Look at the pictogram: how many MORE stars does Red team have than Blue team?`,
          answer: `4 stars (10 − 6)`,
          topicTag: "Pictograms",
          modality: "hybrid",
          visual: {
            type: "pictogram",
            title: "House Stars",
            keyVal: 2,
            symbol: "star",
            rows: [
              { label: "Red", value: 10 },
              { label: "Blue", value: 6 },
              { label: "Green", value: 8 },
            ],
          },
        },
        {
          prompt: `A class tally shows 7 Walk, 9 Car, and 4 Bus. Which way of travelling has the fewest pupils?`,
          answer: `Bus (4 pupils)`,
          topicTag: "Tally & Frequency",
          modality: "text",
        },
        {
          prompt: `Which number belongs in BOTH circles: "Even numbers" and "Less than 10" — 6 or 12?`,
          answer: `6`,
          topicTag: "Sorting Diagrams",
          modality: "text",
        },
        {
          prompt: `How many full tally gates of 5 make 20?`,
          answer: `4 tally gates`,
          topicTag: "Tally & Frequency",
          modality: "text",
        },
      ];
    } else {
      coreSpecs = [
        {
          prompt: `Use the ten-frames to bridge through 10: ${8 + shift} + 5 = ?`,
          answer: `${13 + shift}`,
          topicTag: "Bridging 10",
          modality: "hybrid",
          visual: { type: "ten-frame", red: 8 + shift, yellow: 5, frames: 2 },
        },
        {
          prompt: `Bridge through 10: ${7 + shift} + 6 = ?`,
          answer: `${13 + shift}`,
          topicTag: "Bridging 10",
          modality: "text",
        },
        {
          prompt: `Use the number line jump to find the missing answer.`,
          answer: `${13 + shift}`,
          topicTag: "Number Line Jumps",
          modality: "visual",
          visual: { type: "number-line", min: 0, max: 20, step: 2, start: 9, jump: 4 + shift, mystery: true },
        },
        {
          prompt: `Subtract through 10: ${14 + shift} − 6 = ?`,
          answer: `${8 + shift}`,
          topicTag: "Bridging Back",
          modality: "text",
        },
        {
          prompt: `Partition 7 to solve: 8 + 7 = 8 + 2 + __ = ?`,
          answer: `5, answer 15`,
          topicTag: "Make 10 Strategy",
          modality: "text",
        },
        {
          prompt: `Find the missing part on the bar model.`,
          answer: `${7 + shift}`,
          topicTag: "Part-Whole",
          modality: "visual",
          visual: { type: "bar-model", whole: 15 + shift, parts: [8, "?"], label: "Find the missing part" },
        },
        {
          prompt: `What number is shown by these Base-10 blocks?`,
          answer: `${23 + shift}`,
          topicTag: "Place Value",
          modality: "visual",
          visual: { type: "base-10", hundreds: 0, tens: 2, ones: 3 + shift },
        },
        {
          prompt: `Find the missing number: ${12 + shift} = 10 + __`,
          answer: `${2 + shift}`,
          topicTag: "Place Value",
          modality: "text",
        },
        {
          prompt: `Calculate: ${16 + shift} + 4 = ?`,
          answer: `${20 + shift}`,
          topicTag: "Number Bonds to 20",
          modality: "text",
        },
      ];
    }

    stretchSpecs = [
      {
        prompt: `Caoimhe has ${8 + shift}p in her purse and finds a 5p coin. How much does she have altogether?`,
        answer: `${13 + shift}p`,
        topicTag: "UK Money (£/p)",
        modality: "text",
      },
      {
        prompt: `There are ${15 + shift} counters on two ten-frames. 7 are red. How many are blue?`,
        answer: `${8 + shift} blue counters`,
        topicTag: "Part-Whole",
        modality: "hybrid",
        visual: { type: "bar-model", whole: 15 + shift, parts: [7, "?"] },
      },
      {
        prompt: `A ruler is 30 cm long. Oisín puts a ${12 + shift} cm strip and a 9 cm strip end-to-end. Do both fit along the ruler?`,
        answer: `Yes (${21 + shift} cm is less than 30 cm)`,
        topicTag: "Length (cm)",
        modality: "text",
      },
      {
        prompt: `Spot the mistake: Niamh says 8 + 6 = 13 because 8 + 2 = 10 and 10 + 3 = 13. Explain and fix it.`,
        answer: `6 splits into 2 and 4 (not 3), so 10 + 4 = 14`,
        topicTag: "Bridging 10",
        modality: "text",
      },
      {
        prompt: `Make 15p using exactly 3 identical UK coins. Which coin will you use?`,
        answer: `Three 5p coins (5p + 5p + 5p)`,
        topicTag: "UK Money (£/p)",
        modality: "text",
      },
    ];
  } else if (band === "middle") {
    // Varied Prior Topics across Place Value, Mental Calc, Times Tables, Money, Time, Fractions, Shapes, Measures, Rounding
    warmupSpecs = [
      {
        prompt: `What is 100 more than ${245 + shift * 10}?`,
        answer: `${345 + shift * 10}`,
        topicTag: "Place Value",
        modality: "text",
      },
      {
        prompt: `What time does this clock show?`,
        answer: `Quarter past ${7 + shift}`,
        topicTag: "Time & Clocks",
        modality: "visual",
        visual: { type: "clock", hour: 7 + shift, minute: 15 },
      },
      {
        prompt: `Calculate ${48 + shift} + 20 mentally.`,
        answer: `${68 + shift}`,
        topicTag: "Mental Addition",
        modality: "text",
      },
      {
        prompt: `What is ${3 + shift} × 5?`,
        answer: `${(3 + shift) * 5}`,
        topicTag: "Times Tables",
        modality: "text",
      },
      {
        prompt: `What fraction of this bar is shaded?`,
        answer: `3/4`,
        topicTag: "Fractions",
        modality: "visual",
        visual: { type: "fraction-bar", totalParts: 4, shadedParts: 3 },
      },
      {
        prompt: `How much money is shown altogether?`,
        answer: `£1.35`,
        topicTag: "UK Money (£/p)",
        modality: "visual",
        visual: { type: "uk-coins", coins: ["£1", "20p", "10p", "5p"] },
      },
      {
        prompt: `Round ${67 + shift * 10} to the nearest 10.`,
        answer: `${70 + shift * 10}`,
        topicTag: "Rounding",
        modality: "text",
      },
      {
        prompt: `Name this 2D shape and state how many sides it has.`,
        answer: `Hexagon (6 sides)`,
        topicTag: "2D Shapes",
        modality: "visual",
        visual: { type: "shape", shape: "hexagon" },
      },
      {
        prompt: `Double ${24 + shift} = ?`,
        answer: `${48 + shift * 2}`,
        topicTag: "Doubles & Halves",
        modality: "text",
      },
    ];

    if (strand === "Measures") {
      const moneySumPence = 140 + shift * 10 + 55;
      coreSpecs = [
        {
          prompt: `What time does this clock show? Write it in words and digital form.`,
          answer: `Quarter to ${4 + shift} (${3 + shift}:45)`,
          topicTag: "Time & Clocks",
          modality: "visual",
          visual: { type: "clock", hour: 3 + shift, minute: 45 },
        },
        {
          prompt: `Convert ${120 + shift * 10} cm into metres and centimetres.`,
          answer: `1 m ${20 + shift * 10} cm`,
          topicTag: "Length (cm / m)",
          modality: "text",
        },
        {
          prompt: `Read the measuring jug: how many millilitres of water are shown?`,
          answer: `${600 + shift * 100} ml`,
          topicTag: "Capacity (ml / l)",
          modality: "visual",
          visual: { type: "measure", kind: "jug", value: 600 + shift * 100, max: 1000, unit: "ml", hideReading: true },
        },
        {
          prompt: `A cartoon starts at 4:15 pm and lasts 30 minutes. What time does it finish?`,
          answer: `4:45 pm`,
          topicTag: "Time & Clocks",
          modality: "text",
        },
        {
          prompt: `Add £1.${40 + shift * 10} and 55p.`,
          answer: `£${(moneySumPence / 100).toFixed(2)}`,
          topicTag: "UK Money (£/p)",
          modality: "text",
        },
        {
          prompt: `Find the perimeter of this rectangle.`,
          answer: `${20 + shift * 2} cm`,
          topicTag: "Area & Perimeter",
          modality: "visual",
          visual: { type: "shape", shape: "rectangle", dimensionLabels: ["6 cm", `${4 + shift} cm`] },
        },
        {
          prompt: `Read the weighing scales: how heavy is the parcel?`,
          answer: `${250 + shift * 250} g`,
          topicTag: "Mass (g / kg)",
          modality: "visual",
          visual: { type: "measure", kind: "scale", value: 250 + shift * 250, max: 1000, unit: "g", label: "Parcel", hideReading: true },
        },
        {
          prompt: `What change do you get from £2.00 after spending £1.${35 + shift * 5}?`,
          answer: `${65 - shift * 5}p`,
          topicTag: "UK Money (£/p)",
          modality: "text",
        },
        {
          prompt: `How many 20p coins make £1.40?`,
          answer: `7 coins`,
          topicTag: "UK Money (£/p)",
          modality: "text",
        },
      ];
    } else if (strand === "Shape & Space") {
      coreSpecs = [
        {
          prompt: `How many right angles does this rectangle have?`,
          answer: `4 right angles`,
          topicTag: "Angles",
          modality: "visual",
          visual: { type: "shape", shape: "rectangle" },
        },
        {
          prompt: `Name this 3D shape and count its faces.`,
          answer: `Square-based pyramid (5 faces)`,
          topicTag: "3D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "square-pyramid" },
        },
        {
          prompt: `How many lines of symmetry does a square have?`,
          answer: `4 lines of symmetry`,
          topicTag: "Symmetry",
          modality: "visual",
          visual: { type: "shape", shape: "square" },
        },
        {
          prompt: `Is an angle smaller than a right angle called acute or obtuse?`,
          answer: `Acute angle`,
          topicTag: "Angles",
          modality: "text",
        },
        {
          prompt: `You are facing North and make a quarter turn clockwise. Which direction are you facing now?`,
          answer: `East`,
          topicTag: "Coordinates & Turns",
          modality: "text",
        },
        {
          prompt: `How many edges does a cuboid have?`,
          answer: `12 edges`,
          topicTag: "3D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "cuboid" },
        },
        {
          prompt: `Which 2D shape has 8 straight sides?`,
          answer: `Octagon`,
          topicTag: "2D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "octagon" },
        },
        {
          prompt: `A rectangle has 2 pairs of parallel sides. True or false?`,
          answer: `True`,
          topicTag: "2D Shapes",
          modality: "text",
        },
        {
          prompt: `How many quarter turns make a full 360° turn?`,
          answer: `4 quarter turns`,
          topicTag: "Coordinates & Turns",
          modality: "text",
        },
      ];
    } else if (strand === "Handling Data") {
      coreSpecs = [
        {
          prompt: `Look at the bar chart: how many pupils travel by Walk and Bus altogether?`,
          answer: `24 pupils (16 + 8)`,
          topicTag: "Bar Charts",
          modality: "visual",
          visual: {
            type: "bar-chart",
            title: "How P4 Travels to School",
            unit: "pupils",
            bars: [
              { label: "Walk", value: 16 },
              { label: "Car", value: 10 },
              { label: "Bus", value: 8 },
              { label: "Bike", value: 6 },
            ],
            hideValues: true,
          },
        },
        {
          prompt: `Use the pictogram key: how many books were read on Monday?`,
          answer: `9 books (4 full + 1 half symbol)`,
          topicTag: "Pictograms",
          modality: "visual",
          visual: {
            type: "pictogram",
            title: "Books Read This Week",
            keyVal: 2,
            symbol: "book",
            rows: [
              { label: "Mon", value: 9 },
              { label: "Tue", value: 12 },
              { label: "Wed", value: 7 },
            ],
          },
        },
        {
          prompt: `In a pictogram where 1 star = 5 house points, how many stars represent 35 points?`,
          answer: `7 stars`,
          topicTag: "Pictograms",
          modality: "text",
        },
        {
          prompt: `Where would the number 15 go in a Venn diagram for "Even Numbers" and "Multiples of 5"?`,
          answer: `In "Multiples of 5" only (not even)`,
          topicTag: "Sorting Diagrams",
          modality: "text",
        },
        {
          prompt: `Where would the number 20 go in a Venn diagram for "Even Numbers" and "Multiples of 5"?`,
          answer: `In the middle overlap (both Even and a Multiple of 5)`,
          topicTag: "Sorting Diagrams",
          modality: "text",
        },
        {
          prompt: `On a bar chart with an axis going up in 2s, what value sits halfway between 12 and 14?`,
          answer: `13`,
          topicTag: "Bar Charts",
          modality: "text",
        },
        {
          prompt: `Look at the pictogram: how many books were read on Monday and Wednesday combined?`,
          answer: `16 books (9 + 7)`,
          topicTag: "Pictograms",
          modality: "hybrid",
          visual: {
            type: "pictogram",
            title: "Books Read This Week",
            keyVal: 2,
            symbol: "book",
            rows: [
              { label: "Mon", value: 9 },
              { label: "Tue", value: 12 },
              { label: "Wed", value: 7 },
            ],
          },
        },
        {
          prompt: `A tally table shows Apples: 14, Grapes: 19, Oranges: 11. What is the difference between the most and least popular?`,
          answer: `8 pupils (19 − 11)`,
          topicTag: "Tally & Frequency",
          modality: "text",
        },
        {
          prompt: `Where would the number 13 go in a Venn diagram for "Even Numbers" and "Multiples of 5"?`,
          answer: `Outside both circles`,
          topicTag: "Sorting Diagrams",
          modality: "text",
        },
      ];
    } else {
      coreSpecs = [
        {
          prompt: `What 3-digit number is shown by these Base-10 blocks?`,
          answer: `${240 + shift * 10 + 6}`,
          topicTag: "Place Value",
          modality: "visual",
          visual: { type: "base-10", hundreds: 2, tens: 4 + shift, ones: 6 },
        },
        {
          prompt: `Calculate with exchange: ${146 + shift * 10} + 38 = ?`,
          answer: `${184 + shift * 10}`,
          topicTag: "Column Addition",
          modality: "text",
        },
        {
          prompt: `Find the missing part on this bar model.`,
          answer: `${125 + shift * 10}`,
          topicTag: "Part-Whole",
          modality: "visual",
          visual: { type: "bar-model", whole: 252 + shift * 10, parts: [127, "?"] },
        },
        {
          prompt: `Partition ${348 + shift} into Hundreds, Tens and Ones.`,
          answer: `300 + 40 + ${8 + shift}`,
          topicTag: "Place Value",
          modality: "text",
        },
        {
          prompt: `Calculate: ${175 + shift * 10} + 65 = ?`,
          answer: `${240 + shift * 10}`,
          topicTag: "Bridging 100",
          modality: "text",
        },
        {
          prompt: `Subtract across a zero: ${304 + shift} − 18 = ?`,
          answer: `${286 + shift}`,
          topicTag: "Column Subtraction",
          modality: "text",
        },
        {
          prompt: `Use the number line jump: what number do you land on?`,
          answer: `${420 + shift * 10}`,
          topicTag: "Number Line Jumps",
          modality: "visual",
          visual: { type: "number-line", min: 380, max: 460, step: 20, start: 385, jump: 35 + shift * 10, mystery: true },
        },
        {
          prompt: `Fill in the missing digit: 2_6 + 130 = 386`,
          answer: `5 (256 + 130 = 386)`,
          topicTag: "Place Value",
          modality: "text",
        },
        {
          prompt: `Calculate: ${510 + shift * 10} − 235 = ?`,
          answer: `${275 + shift * 10}`,
          topicTag: "Column Subtraction",
          modality: "text",
        },
      ];
    }

    stretchSpecs = [
      {
        prompt: `A Primary 4 class collects £${2 + shift}.45 on Monday and £1.75 on Tuesday for charity. How much altogether?`,
        answer: `£${(4.2 + shift).toFixed(2)}`,
        topicTag: "UK Money (£/p)",
        modality: "hybrid",
        visual: { type: "bar-model", whole: "?", parts: [245 + shift * 100, 175], label: "Total raised (pence)" },
      },
      {
        prompt: `A wooden plank is 2 m long. Seán saws off ${65 + shift * 10} cm. How many cm of plank remain?`,
        answer: `${135 - shift * 10} cm`,
        topicTag: "Length (cm / m)",
        modality: "text",
      },
      {
        prompt: `Spot the mistake: Eoin worked out 302 − 147 and wrote 245. Explain his mistake and find the true answer.`,
        answer: `He did not exchange from the hundreds across the 0 tens; true answer is 155`,
        topicTag: "Column Subtraction",
        modality: "text",
      },
      {
        prompt: `Three parcels weigh 450 g, 350 g and ${250 + shift * 50} g. Is their total more or less than 1 kg? By how much?`,
        answer: `More than 1 kg by ${50 + shift * 50} g (total ${1050 + shift * 50} g)`,
        topicTag: "Mass (g / kg)",
        modality: "text",
      },
      {
        prompt: `Use the digits 2, 5 and 8 once each to make the largest even 3-digit number, then subtract 199.`,
        answer: `852 − 199 = 653`,
        topicTag: "Place Value",
        modality: "text",
      },
    ];
  } else {
    // Upper KS2 (P5-P7) — Varied Prior Topics across Multiplication, Place Value, Fractions, Measures, Money, Time, Shapes, Rounding, Decimals
    warmupSpecs = [
      {
        prompt: `Calculate: ${7 + shift} × 8 = ?`,
        answer: `${(7 + shift) * 8}`,
        topicTag: "Times Tables",
        modality: "text",
      },
      {
        prompt: `What is 1,000 more than ${3460 + shift * 100}?`,
        answer: `${4460 + shift * 100}`,
        topicTag: "Place Value",
        modality: "text",
      },
      {
        prompt: `Look at the fraction bars: what fraction in eighths is equivalent to 3/4?`,
        answer: `6/8`,
        topicTag: "Fractions",
        modality: "visual",
        visual: {
          type: "fraction-bar",
          totalParts: 4,
          shadedParts: 3,
          label: "3/4",
          secondBar: { totalParts: 8, shadedParts: 6, label: "? / 8" },
        },
      },
      {
        prompt: `Convert ${(2.4 + shift * 0.2).toFixed(1)} kg into grams.`,
        answer: `${Math.round((2.4 + shift * 0.2) * 1000)} g`,
        topicTag: "Mass (g / kg)",
        modality: "text",
      },
      {
        prompt: `Calculate: £5.00 − £2.${65 + shift * 5} = ?`,
        answer: `£${(2.35 - shift * 0.05).toFixed(2)}`,
        topicTag: "UK Money (£/p)",
        modality: "text",
      },
      {
        prompt: `What time is shown on this clock? Write it in 12-hour digital format.`,
        answer: `${10 + (shift % 2)}:20`,
        topicTag: "Time & Clocks",
        modality: "visual",
        visual: { type: "clock", hour: 10 + (shift % 2), minute: 20 },
      },
      {
        prompt: `Divide ${54 + shift * 9} by 9.`,
        answer: `${6 + shift}`,
        topicTag: "Division Facts",
        modality: "text",
      },
      {
        prompt: `How many vertices does a cuboid have?`,
        answer: `8 vertices`,
        topicTag: "3D Shapes",
        modality: "visual",
        visual: { type: "shape", shape: "cuboid" },
      },
      {
        prompt: `Round ${4682 + shift * 100} to the nearest 100.`,
        answer: `${4700 + shift * 100}`,
        topicTag: "Rounding",
        modality: "text",
      },
    ];

    if (strand === "Measures") {
      coreSpecs = [
        {
          prompt: `Find BOTH the area and the perimeter of this rectangle.`,
          answer: `Area ${(9 + shift) * 6} cm², Perimeter ${30 + shift * 2} cm`,
          topicTag: "Area & Perimeter",
          modality: "visual",
          visual: { type: "shape", shape: "rectangle", dimensionLabels: [`${9 + shift} cm`, "6 cm"] },
        },
        {
          prompt: `Read the measuring jug: how much more water is needed to reach 1 litre (1000 ml)?`,
          answer: `${350 - shift * 50} ml`,
          topicTag: "Capacity (ml / l)",
          modality: "hybrid",
          visual: { type: "measure", kind: "jug", value: 650 + shift * 50, max: 1000, unit: "ml", hideReading: true },
        },
        {
          prompt: `A bus leaves Belfast at 09:35 and arrives at 10:20. How long is the journey?`,
          answer: `45 minutes`,
          topicTag: "Time & Clocks",
          modality: "text",
        },
        {
          prompt: `How many centimetres are in ${(3.4 + shift * 0.5).toFixed(1)} m?`,
          answer: `${Math.round((3.4 + shift * 0.5) * 100)} cm`,
          topicTag: "Length (cm / m)",
          modality: "text",
        },
        {
          prompt: `Read the weighing scales: express this mass in kilograms (decimal).`,
          answer: `${((500 + shift * 250) / 1000).toFixed(2)} kg`,
          topicTag: "Mass (g / kg)",
          modality: "visual",
          visual: { type: "measure", kind: "scale", value: 500 + shift * 250, max: 1000, unit: "g", label: "Flour Bag", hideReading: true },
        },
        {
          prompt: `A rectangle has an area of 48 cm² and a width of 6 cm. What is its length?`,
          answer: `8 cm`,
          topicTag: "Area & Perimeter",
          modality: "text",
        },
        {
          prompt: `Three identical books cost £13.50 in total. What does one book cost?`,
          answer: `£4.50`,
          topicTag: "UK Money (£/p)",
          modality: "text",
        },
        {
          prompt: `Order from smallest to largest: 0.7 m, 65 cm, 1.2 m, 850 mm.`,
          answer: `65 cm, 0.7 m, 850 mm, 1.2 m`,
          topicTag: "Length (cm / m)",
          modality: "text",
        },
        {
          prompt: `A square has a perimeter of ${32 + shift * 4} cm. What is its area?`,
          answer: `${(8 + shift) * (8 + shift)} cm²`,
          topicTag: "Area & Perimeter",
          modality: "text",
        },
      ];
    } else if (strand === "Shape & Space") {
      coreSpecs = [
        {
          prompt: `How many faces, edges and vertices does a cube have?`,
          answer: `6 faces, 12 edges, 8 vertices`,
          topicTag: "3D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "cube" },
        },
        {
          prompt: `An angle measures 125°. Is it acute, right, obtuse, or reflex?`,
          answer: `Obtuse (between 90° and 180°)`,
          topicTag: "Angles",
          modality: "text",
        },
        {
          prompt: `Two angles on a straight line add up to 180°. One angle is ${65 + shift * 10}°. Find the other.`,
          answer: `${115 - shift * 10}°`,
          topicTag: "Angles",
          modality: "hybrid",
          visual: { type: "bar-model", whole: 180, parts: [65 + shift * 10, "?"], label: "Angles on a straight line (°)" },
        },
        {
          prompt: `A point sits at (2, 3) and moves 3 squares right and 2 squares up. What are its new coordinates?`,
          answer: `(5, 5)`,
          topicTag: "Coordinates & Turns",
          modality: "text",
        },
        {
          prompt: `How many lines of symmetry does a regular hexagon have?`,
          answer: `6 lines of symmetry`,
          topicTag: "Symmetry",
          modality: "visual",
          visual: { type: "shape", shape: "hexagon" },
        },
        {
          prompt: `You face North-East and turn 90° clockwise. Which compass direction are you facing now?`,
          answer: `South-East`,
          topicTag: "Coordinates & Turns",
          modality: "text",
        },
        {
          prompt: `Angles in any triangle add up to 180°. Two angles are 60° and ${50 + shift * 5}°. Find the third angle.`,
          answer: `${70 - shift * 5}°`,
          topicTag: "Angles",
          modality: "text",
        },
        {
          prompt: `What shapes make up the net of a square-based pyramid?`,
          answer: `1 square and 4 triangles`,
          topicTag: "3D Shapes",
          modality: "visual",
          visual: { type: "shape", shape: "square-pyramid" },
        },
        {
          prompt: `How many degrees are in three-quarters of a full turn?`,
          answer: `270°`,
          topicTag: "Angles",
          modality: "text",
        },
      ];
    } else if (strand === "Handling Data") {
      coreSpecs = [
        {
          prompt: `Look at the bar chart: how many more kg did P5 recycle than P3?`,
          answer: `30 kg (65 − 35)`,
          topicTag: "Bar Charts",
          modality: "visual",
          visual: {
            type: "bar-chart",
            title: "Eco-Club Recycling",
            unit: "kg",
            bars: [
              { label: "P3", value: 35 },
              { label: "P4", value: 50 },
              { label: "P5", value: 65 },
              { label: "P6", value: 55 },
            ],
            hideValues: true,
          },
        },
        {
          prompt: `Use the pictogram key: how many house stars did Oak House earn?`,
          answer: `25 stars (2 full + 1 half symbol)`,
          topicTag: "Pictograms",
          modality: "visual",
          visual: {
            type: "pictogram",
            title: "Term House Stars",
            keyVal: 10,
            symbol: "star",
            rows: [
              { label: "Oak", value: 25 },
              { label: "Ash", value: 30 },
              { label: "Birch", value: 15 },
            ],
          },
        },
        {
          prompt: `Find the mean (average) of these 4 quiz scores: 8, 10, 12, 10.`,
          answer: `10 (40 ÷ 4)`,
          topicTag: "Handling Data",
          modality: "text",
        },
        {
          prompt: `Find the range of these temperatures: 4°C, 11°C, 7°C, 15°C, 9°C.`,
          answer: `11°C (15 − 4)`,
          topicTag: "Handling Data",
          modality: "text",
        },
        {
          prompt: `A Carroll diagram sorts numbers by "Multiple of 3" and "Even". Which box does 18 belong in?`,
          answer: `Multiple of 3 AND Even`,
          topicTag: "Sorting Diagrams",
          modality: "text",
        },
        {
          prompt: `In a pictogram where 1 symbol = 10 pupils, how many pupils are shown by 3 full symbols and 1 half symbol?`,
          answer: `35 pupils`,
          topicTag: "Pictograms",
          modality: "text",
        },
        {
          prompt: `Look at the bar chart: what is the total mass recycled by P4 and P6 together?`,
          answer: `105 kg (50 + 55)`,
          topicTag: "Bar Charts",
          modality: "hybrid",
          visual: {
            type: "bar-chart",
            title: "Eco-Club Recycling",
            unit: "kg",
            bars: [
              { label: "P3", value: 35 },
              { label: "P4", value: 50 },
              { label: "P5", value: 65 },
              { label: "P6", value: 55 },
            ],
            hideValues: true,
          },
        },
        {
          prompt: `A class of 28 pupils votes: 12 Football, 9 Gaelic, and the rest Swimming. How many chose Swimming?`,
          answer: `7 pupils`,
          topicTag: "Handling Data",
          modality: "hybrid",
          visual: { type: "bar-model", whole: 28, parts: [12, 9, "?"], label: "Class Votes" },
        },
        {
          prompt: `On a bar chart with an axis step of 20, where does a value of 50 sit?`,
          answer: `Halfway between 40 and 60`,
          topicTag: "Bar Charts",
          modality: "text",
        },
      ];
    } else {
      coreSpecs = [
        {
          prompt: `Use the fraction bar to help find 3/4 of £${24 + shift * 4}.`,
          answer: `£${((24 + shift * 4) * 3) / 4}`,
          topicTag: "Fractions",
          modality: "hybrid",
          visual: { type: "fraction-bar", totalParts: 4, shadedParts: 3, label: `Whole bar = £${24 + shift * 4}` },
        },
        {
          prompt: `Write two fractions equivalent to 2/3.`,
          answer: `4/6 and 6/9 (or 8/12)`,
          topicTag: "Fractions",
          modality: "text",
        },
        {
          prompt: `Calculate: ${234 + shift * 10} × 4 = ?`,
          answer: `${(234 + shift * 10) * 4}`,
          topicTag: "Multiplication",
          modality: "text",
        },
        {
          prompt: `Calculate: ${426 + shift * 3} ÷ 3 = ?`,
          answer: `${142 + shift}`,
          topicTag: "Division",
          modality: "text",
        },
        {
          prompt: `Add the fractions: 3/8 + 4/8 = ?`,
          answer: `7/8`,
          topicTag: "Fractions",
          modality: "visual",
          visual: { type: "fraction-bar", totalParts: 8, shadedParts: 7, label: "3/8 + 4/8" },
        },
        {
          prompt: `Write 0.75 as a simplified fraction.`,
          answer: `3/4`,
          topicTag: "Fractions & Decimals",
          modality: "text",
        },
        {
          prompt: `Calculate: ${(14.6 + shift).toFixed(1)} − 6.85 = ?`,
          answer: `${(7.75 + shift).toFixed(2)}`,
          topicTag: "Decimals",
          modality: "text",
        },
        {
          prompt: `Find 2/5 of ${45 + shift * 5}.`,
          answer: `${((45 + shift * 5) * 2) / 5}`,
          topicTag: "Fractions",
          modality: "hybrid",
          visual: { type: "fraction-bar", totalParts: 5, shadedParts: 2, label: `Whole bar = ${45 + shift * 5}` },
        },
        {
          prompt: `What is ${3600 + shift * 100} ÷ 100?`,
          answer: `${36 + shift}`,
          topicTag: "Place Value",
          modality: "text",
        },
      ];
    }

    stretchSpecs = [
      {
        prompt: `A sports day track is 400 m long. Aoife runs 3.5 laps. How many kilometres has she run?`,
        answer: `1.4 km (1,400 m)`,
        topicTag: "Length (cm / m)",
        modality: "text",
      },
      {
        prompt: `A school shop sells notebooks at £1.35 and pens at 65p. Ciarán buys 3 notebooks and 2 pens with a £10 note. What is his change?`,
        answer: `£4.65 (spent £4.05 + £1.30 = £5.35)`,
        topicTag: "UK Money (£/p)",
        modality: "text",
      },
      {
        prompt: `Which is larger: 3/5 of 45 or 2/3 of 39? Show both calculations.`,
        answer: `3/5 of 45 = 27 is larger than 2/3 of 39 = 26 (by 1)`,
        topicTag: "Fractions",
        modality: "text",
      },
      {
        prompt: `A rectangular garden measures 12 m by 7 m. Grass seed costs £4 per 10 m² (whole bags only). What is the total cost?`,
        answer: `Area = 84 m², needs 9 bags × £4 = £36`,
        topicTag: "Area & Perimeter",
        modality: "hybrid",
        visual: { type: "shape", shape: "rectangle", dimensionLabels: ["12 m", "7 m"] },
      },
      {
        prompt: `Spot the mistake: Maeve thinks 0.45 is bigger than 0.6 because 45 > 6. Explain using tenths and hundredths.`,
        answer: `0.6 = 6 tenths (60 hundredths), whereas 0.45 = 4 tenths and 5 hundredths (45 hundredths)`,
        topicTag: "Decimals",
        modality: "text",
      },
    ];
  }

  const toQuestions = (
    specs: StarterQuestionSpec[],
    section: SpiralQuestion["section"]
  ): SpiralQuestion[] =>
    specs.map((spec, idx) => ({
      id: uid(section, idx + 1),
      prompt: spec.prompt,
      answer: spec.answer,
      topicTag: spec.topicTag,
      section,
      modality: spec.modality ?? (spec.visual ? "hybrid" : "text"),
      ...(spec.visual ? { visual: spec.visual } : {}),
    }));

  return {
    warmupRetrieval: toQuestions(warmupSpecs, "warmupRetrieval"),
    coreFocus: toQuestions(coreSpecs, "coreFocus"),
    stretchReasoning: toQuestions(stretchSpecs, "stretchReasoning"),
    updatedAt: new Date().toISOString(),
    generatedByAI: false,
  };
}

export interface PupilAnalytics {
  pupil: Pupil;
  group: SupportGroup;
  assessments: PTMAssessmentRecord[];
  baseline: PTMAssessmentRecord | null;
  latest: PTMAssessmentRecord | null;
  scoreGain: number | null;
  accuracyGain: number | null;
  sessionsTotal: number;
  sessionsAttended: number; // Present or Late
  attendanceRate: number; // 0-100
  avgEffort: number | null;
  avgUnderstanding: number | null;
  earlyEffort: number | null;
  recentEffort: number | null;
  earlyUnderstanding: number | null;
  recentUnderstanding: number | null;
  topStrengths: string[];
  topChallenges: string[];
  priorityGapStrand: { strand: NIStrand; score: number } | null;
  strongestStrand: { strand: NIStrand; score: number } | null;
  savedNotes: Array<{ date: string; note: string }>;
  trendPoints: Array<{
    date: string;
    effort: number | null;
    understanding: number | null;
    attendance: string;
  }>;
}

export function computePupilAnalytics(
  pupil: Pupil,
  group: SupportGroup,
  assessments: PTMAssessmentRecord[],
  sessionLogs: SessionLogEntry[]
): PupilAnalytics {
  const pupilAssessments = getPupilAssessments(pupil.id, assessments);
  const baseline =
    pupilAssessments.find((a) => a.type === "Baseline") ?? pupilAssessments[0] ?? null;
  const latest = pupilAssessments[pupilAssessments.length - 1] ?? null;
  const scoreGain =
    baseline && latest && baseline.id !== latest.id
      ? latest.scaledScore - baseline.scaledScore
      : null;
  const accuracyGain =
    baseline && latest && baseline.id !== latest.id
      ? getAssessmentAccuracyPct(latest) - getAssessmentAccuracyPct(baseline)
      : null;

  const groupLogs = sessionLogs
    .filter((l) => l.groupId === group.id)
    .sort((a, b) => a.date.localeCompare(b.date));

  let sessionsTotal = 0;
  let sessionsAttended = 0;
  const efforts: number[] = [];
  const understandings: number[] = [];
  const positiveChipCounts: Record<string, number> = {};
  const challengeChipCounts: Record<string, number> = {};
  const savedNotes: Array<{ date: string; note: string }> = [];
  const trendPoints: PupilAnalytics["trendPoints"] = [];

  for (const log of groupLogs) {
    const entry = log.pupilLogs.find((p) => p.pupilId === pupil.id);
    if (!entry) continue;
    sessionsTotal += 1;
    if (entry.attendance === "Present" || entry.attendance === "Late") {
      sessionsAttended += 1;
      if (entry.effort !== null) efforts.push(entry.effort);
      if (entry.understanding !== null) understandings.push(entry.understanding);
      for (const chip of entry.chips) {
        if (isPositiveEvaluationChip(chip, group)) {
          positiveChipCounts[chip] = (positiveChipCounts[chip] ?? 0) + 1;
        } else {
          challengeChipCounts[chip] = (challengeChipCounts[chip] ?? 0) + 1;
        }
      }
      if (entry.note.trim()) {
        savedNotes.push({ date: log.date, note: entry.note.trim() });
      }
    }
    trendPoints.push({
      date: log.date,
      effort: entry.effort,
      understanding: entry.understanding,
      attendance: entry.attendance,
    });
  }

  const attendanceRate =
    sessionsTotal > 0 ? Math.round((sessionsAttended / sessionsTotal) * 100) : 100;

  const avg = (arr: number[]) =>
    arr.length > 0 ? Number((arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(1)) : null;

  const half = Math.max(1, Math.floor(efforts.length / 2));
  const earlyEffort = efforts.length >= 2 ? avg(efforts.slice(0, half)) : avg(efforts);
  const recentEffort = efforts.length >= 2 ? avg(efforts.slice(half)) : avg(efforts);
  const earlyUnderstanding =
    understandings.length >= 2 ? avg(understandings.slice(0, half)) : avg(understandings);
  const recentUnderstanding =
    understandings.length >= 2 ? avg(understandings.slice(half)) : avg(understandings);

  const topStrengths = Object.entries(positiveChipCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([chip]) => chip);

  const topChallenges = Object.entries(challengeChipCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([chip]) => chip);

  let priorityGapStrand: { strand: NIStrand; score: number } | null = null;
  let strongestStrand: { strand: NIStrand; score: number } | null = null;
  if (latest) {
    const entries = Object.entries(latest.strandScores) as Array<[NIStrand, number]>;
    entries.sort((a, b) => a[1] - b[1]);
    priorityGapStrand = { strand: entries[0][0], score: entries[0][1] };
    strongestStrand = {
      strand: entries[entries.length - 1][0],
      score: entries[entries.length - 1][1],
    };
  }

  return {
    pupil,
    group,
    assessments: pupilAssessments,
    baseline,
    latest,
    scoreGain,
    accuracyGain,
    sessionsTotal,
    sessionsAttended,
    attendanceRate,
    avgEffort: avg(efforts),
    avgUnderstanding: avg(understandings),
    earlyEffort,
    recentEffort,
    earlyUnderstanding,
    recentUnderstanding,
    topStrengths,
    topChallenges,
    priorityGapStrand,
    strongestStrand,
    savedNotes,
    trendPoints,
  };
}

export function buildFallbackPupilSnapshot(analytics: PupilAnalytics): PupilSnapshot {
  const { pupil, latest, baseline, priorityGapStrand, strongestStrand, topStrengths, topChallenges, savedNotes } =
    analytics;
  const gl = pupil.glPtmBaseline;
  const yearMeta = YEAR_GROUP_META[pupil.yearGroup];

  const glSentence = gl
    ? `On the formal ${gl.assessmentWindow} GL Assessment ${yearMeta.ptmLevel}, ${pupil.name} achieved SAS ${gl.sas} (Stanine ${gl.stanine}) with priority gaps in ${gl.weakStrands.slice(0, 2).join(" and ") || "core numeracy"}.`
    : `${pupil.name} (${yearMeta.label} · ${yearMeta.ptmLevel}) does not yet have a formal GL Assessment PTM baseline logged.`;

  const checkInSentence = latest
    ? `Recent 12-question adaptive check-ins sit at ${getAssessmentAccuracyPct(latest)}% accuracy (${latest.correctCount}/${latest.totalQuestions})${
        baseline && baseline.id !== latest.id
          ? `, moving from ${getAssessmentAccuracyPct(baseline)}% at baseline`
          : ""
      }, with strongest performance in ${strongestStrand?.strand ?? "Number"} (${strongestStrand?.score ?? 0}%).`
    : `No 12-question adaptive check-in has been completed yet.`;

  const latestNote = savedNotes[savedNotes.length - 1]?.note;
  const logSentence = latestNote
    ? `Recent teacher observations note: "${latestNote}" (mean Understanding ${analytics.avgUnderstanding ?? "—"}/3 across ${analytics.sessionsAttended}/${analytics.sessionsTotal} sessions).`
    : `Classroom engagement sits at ${analytics.attendanceRate}% attendance with mean Effort ${analytics.avgEffort ?? "—"}/3 and Understanding ${analytics.avgUnderstanding ?? "—"}/3.`;

  const currentStrength =
    topStrengths[0] ??
    (strongestStrand
      ? `${strongestStrand.strand} (${strongestStrand.score}% on latest check-in)`
      : "Engages positively with small-group numeracy routines");

  const keyStickingPoint =
    topChallenges[0] ??
    gl?.weakStrands[0] ??
    (priorityGapStrand
      ? `${priorityGapStrand.strand} (${priorityGapStrand.score}% — ${getRagStatus(priorityGapStrand.score)})`
      : "Consolidating core mental calculation fluency");

  const nextSessionFocus = gl?.notes
    ? `Scaffold ${gl.weakStrands[0] ?? priorityGapStrand?.strand ?? "core number"} using concrete manipulatives; ${gl.notes}`
    : `Provide hands-on concrete modelling for ${priorityGapStrand?.strand ?? "Number"} before mini-whiteboard independent checks.`;

  const labeledList = labelPupilAssessments(analytics.assessments);
  const latestLabeled = labeledList[labeledList.length - 1] ?? null;

  return {
    narrative: `${glSentence} ${checkInSentence} ${logSentence}`,
    currentStrength,
    keyStickingPoint,
    nextSessionFocus,
    updatedAt: new Date().toISOString(),
    generatedByAI: false,
    syncedCheckInDate: latest?.date,
    syncedCheckInLabel: latestLabeled?.periodLabel,
  };
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function formatUKDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Returns the Monday ISO date (YYYY-MM-DD) for a given ISO date (or today if omitted).
 */
export function getMondayOfWeekIso(isoDate?: string): string {
  let d: Date;
  if (isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const [y, m, day] = isoDate.split("-").map(Number);
    d = new Date(y, m - 1, day);
  } else {
    d = new Date();
  }
  const dayOfWeek = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  d.setDate(d.getDate() + diffToMonday);
  return toIsoDate(d);
}

/**
 * Returns the Monday..Sunday ISO range for a given Monday ISO date.
 */
export function getWeekCommencingRange(mondayIso: string): {
  startIso: string;
  endIso: string;
} {
  const normalizedMonday = getMondayOfWeekIso(mondayIso);
  const [y, m, day] = normalizedMonday.split("-").map(Number);
  const end = new Date(y, m - 1, day + 6);
  return {
    startIso: normalizedMonday,
    endIso: toIsoDate(end),
  };
}

/**
 * Filters all session logs for a given group that fall inside the week commencing Monday ISO date.
 */
export function getLogsForWeek(
  groupId: string,
  mondayIso: string,
  allLogs: SessionLogEntry[]
): SessionLogEntry[] {
  const { startIso, endIso } = getWeekCommencingRange(mondayIso);
  return allLogs
    .filter((l) => l.groupId === groupId && l.date >= startIso && l.date <= endIso)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}

/**
 * Matches the Post-Lesson Teacher Log recorded for a specific scheduled weekday within a week's logs.
 */
export function matchSessionLogForDay(
  day: Weekday,
  lessonTitle: string,
  weekLogs: SessionLogEntry[]
): SessionLogEntry | null {
  if (weekLogs.length === 0) return null;
  const byDay = weekLogs.filter(
    (l) => l.sessionDay === day || getWeekdayFromIsoDate(l.date) === day
  );
  if (byDay.length > 0) {
    return byDay[byDay.length - 1];
  }
  const cleanTitle = lessonTitle.trim().toLowerCase();
  if (cleanTitle) {
    const byTitle = weekLogs.find(
      (l) => l.lessonTitle.trim().toLowerCase() === cleanTitle
    );
    if (byTitle) return byTitle;
  }
  return null;
}

/**
 * Creates a deep, immutable WeeklyArchiveEntry snapshot of a group's current week
 * including all scheduled sessions (S1/S2/S3...), CCEA objectives, pupil differentiation,
 * and full Post-Lesson Teacher Logs recorded for that week.
 */
export function createWeeklyArchiveSnapshot(
  group: SupportGroup,
  allLogs: SessionLogEntry[],
  trigger: "auto" | "manual",
  weekCommencingOverride?: string
): WeeklyArchiveEntry {
  const mondayIso = getMondayOfWeekIso(
    weekCommencingOverride ?? group.activeWeekCommencing
  );
  const schedDays = SCHEDULE_DAYS[group.schedule];
  const clonedLessons: Partial<Record<Weekday, LessonPlan>> = {};
  schedDays.forEach((day) => {
    const lesson = getLessonForDay(group, day);
    clonedLessons[day] = JSON.parse(JSON.stringify(lesson)) as LessonPlan;
  });

  // Collect all logs recorded during this week; if none match the exact calendar week yet,
  // also check logs whose lesson titles match any session in this active week.
  let weekLogs = getLogsForWeek(group.id, mondayIso, allLogs);
  if (weekLogs.length === 0) {
    const lessonTitles = new Set(
      Object.values(clonedLessons)
        .filter((l): l is LessonPlan => Boolean(l))
        .map((l) => l.title.trim().toLowerCase())
    );
    const titleMatched = allLogs
      .filter(
        (l) =>
          l.groupId === group.id &&
          lessonTitles.has(l.lessonTitle.trim().toLowerCase())
      )
      .sort((a, b) => a.date.localeCompare(b.date));
    if (titleMatched.length > 0) {
      weekLogs = titleMatched;
    }
  }

  return {
    id: `wk-${group.id}-${mondayIso}-${Date.now()}`,
    weekCommencing: mondayIso,
    weekLabel: formatUKDate(mondayIso),
    archivedAt: new Date().toISOString(),
    archiveTrigger: trigger,
    currentFocus: group.currentFocus,
    schedule: group.schedule,
    timeSlot: group.timeSlot,
    pupilsSnapshot: group.pupils.map((p) => ({
      id: p.id,
      name: p.name,
      yearGroup: p.yearGroup,
    })),
    weeklyLessons: clonedLessons,
    sessionLogs: JSON.parse(JSON.stringify(weekLogs)) as SessionLogEntry[],
  };
}

/**
 * Inserts a newly archived week into group.weeklyArchives (newest first).
 * If an archive for the exact same weekCommencing already exists with identical lesson titles,
 * updates that week's snapshot in place so repeated refreshes do not create clutter; otherwise appends cleanly.
 */
export function upsertWeeklyArchive(
  existing: WeeklyArchiveEntry[] | undefined,
  entry: WeeklyArchiveEntry
): WeeklyArchiveEntry[] {
  const list = Array.isArray(existing) ? [...existing] : [];
  const sameWeekIdx = list.findIndex(
    (a) => a.weekCommencing === entry.weekCommencing
  );

  if (sameWeekIdx >= 0) {
    const prev = list[sameWeekIdx];
    const prevTitles = Object.values(prev.weeklyLessons)
      .map((l) => l?.title ?? "")
      .join("|");
    const nextTitles = Object.values(entry.weeklyLessons)
      .map((l) => l?.title ?? "")
      .join("|");
    if (prevTitles === nextTitles) {
      // Same week & same lesson plan — refresh logs & metadata in place
      list[sameWeekIdx] = { ...entry, id: prev.id };
      return list.sort(
        (a, b) =>
          b.weekCommencing.localeCompare(a.weekCommencing) ||
          b.archivedAt.localeCompare(a.archivedAt)
      );
    }
  }

  return [entry, ...list].sort(
    (a, b) =>
      b.weekCommencing.localeCompare(a.weekCommencing) ||
      b.archivedAt.localeCompare(a.archivedAt)
  );
}

