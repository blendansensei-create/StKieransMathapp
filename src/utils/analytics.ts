import {
  AssessmentSource,
  LessonPlan,
  LessonVisualConfig,
  ManipulativeTool,
  NIStrand,
  POSITIVE_PROCESS_CHIPS,
  PTMAssessmentRecord,
  Pupil,
  PupilDifferentiationItem,
  PupilSnapshot,
  SCHEDULE_DAYS,
  SessionLogEntry,
  SpiralQuestion,
  SpiralQuestionBank,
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

/**
 * Builds a complete 23-question NI-localised spiral question bank (9 Warm-Up/Prior Retrieval,
 * 9 Core Lesson Focus, 5 Stretch & Reasoning) calibrated to year band, CCEA strand, and prior logs.
 */
export function buildStarterQuestionBank(
  group: Pick<SupportGroup, "name" | "currentFocus" | "pupils">,
  lesson: Pick<LessonPlan, "title" | "targetStrand" | "day">,
  sessionLogs: SessionLogEntry[] = [],
  dayOffset = 0
): SpiralQuestionBank {
  const band = getPrimaryYearBand(group.pupils);
  const priorTopic =
    sessionLogs[sessionLogs.length - 1]?.lessonTitle ??
    (band === "lower"
      ? "Number Bonds to 10 & Counting"
      : band === "middle"
      ? "Place Value (H, T, O) & 10 More/Less"
      : "Times Tables, Fractions & Metric Measures");
  const strand = lesson.targetStrand;
  const focusShort = group.currentFocus.split(",")[0]?.trim() || lesson.title;
  const shift = dayOffset % 3;
  const uid = (sec: string, i: number) =>
    `sq-${lesson.day ?? "d"}-${sec}-${i}-${shift}`;

  let warmupPairs: Array<[string, string, string]> = [];
  let corePairs: Array<[string, string, string]> = [];
  let stretchPairs: Array<[string, string, string]> = [];

  if (band === "lower") {
    warmupPairs = [
      [`What number makes 10 with ${3 + shift}?`, `${7 - shift}`, priorTopic],
      [`Count on 3 from ${14 + shift}.`, `${17 + shift}`, "Counting On"],
      [`What is 10 more than ${24 + shift * 2}?`, `${34 + shift * 2}`, "100-Square Jump"],
      [`Double ${4 + shift} = ?`, `${(4 + shift) * 2}`, "Doubles"],
      [`Half of ${12 + shift * 2} = ?`, `${6 + shift}`, "Halving"],
      [`What coin is worth 10p + 5p + 2p?`, `17p`, "UK Coins (£/p)"],
      [`Which number is 1 less than ${30 + shift * 10}?`, `${29 + shift * 10}`, "1 More / 1 Less"],
      [`Fill the missing number: ${18 + shift}, __, ${20 + shift}`, `${19 + shift}`, "Number Sequence"],
      [`How many tens are in ${40 + shift * 10}?`, `${4 + shift} tens`, "Tens & Ones"],
    ];

    corePairs =
      strand === "Measures"
        ? [
            [`A pencil is ${12 + shift} cm long. A crayon is 5 cm shorter. How long is the crayon?`, `${7 + shift} cm`, "Length (cm)"],
            [`How many pence are in 20p + 10p + 5p?`, `35p`, "Money (£/p)"],
            [`Show half past ${3 + shift} on your clock. Where does the minute hand point?`, `To the 6`, "Time"],
            [`Which is heavier: a 1 kg bag of flour or a 100 g apple?`, `1 kg bag of flour`, "Mass (g/kg)"],
            [`Two ribbons measure ${8 + shift} cm and 7 cm. What is their total length?`, `${15 + shift} cm`, "Length (cm)"],
            [`What change do you get from 20p if an apple costs ${13 + shift}p?`, `${7 - shift}p`, "Change from 20p"],
            [`Put these in order from shortest to longest: 18 cm, 9 cm, 25 cm.`, `9 cm, 18 cm, 25 cm`, "Ordering Length"],
            [`A jug holds 500 ml of water. You pour out 200 ml. How much is left?`, `300 ml`, "Capacity (ml)"],
            [`How many 10p coins make 60p?`, `6 coins`, "UK Coins"],
          ]
        : [
            [`Use a ten-frame to bridge through 10: ${8 + shift} + 5 = ?`, `${13 + shift}`, focusShort],
            [`Bridge through 10: ${7 + shift} + 6 = ?`, `${13 + shift}`, focusShort],
            [`Calculate ${9} + ${4 + shift} = ?`, `${13 + shift}`, focusShort],
            [`Subtract through 10: ${14 + shift} - 6 = ?`, `${8 + shift}`, "Bridging Back"],
            [`Partition 7 to solve ${8} + 7 = 8 + 2 + __ = ?`, `5, answer 15`, "Make 10 Strategy"],
            [`What is ${15 + shift} - 8?`, `${7 + shift}`, "Bridging Back"],
            [`Add a ten and ones: ${23 + shift} + 10 = ?`, `${33 + shift}`, "Place Value"],
            [`Find the missing part: ${12 + shift} = 10 + __`, `${2 + shift}`, "Part-Whole"],
            [`Calculate ${16 + shift} + 4 = ?`, `${20 + shift}`, "Bonds to 20"],
          ];

    stretchPairs = [
      [
        `Caoimhe has ${8 + shift}p in her purse and finds a 5p coin. How much does she have altogether? Show your bridging step.`,
        `${13 + shift}p`,
        "Money Word Problem",
      ],
      [
        `There are ${15 + shift} red and blue counters on two ten-frames. 7 are red. How many are blue?`,
        `${8 + shift} blue counters`,
        "Part-Whole Reasoning",
      ],
      [
        `A ruler is 30 cm long. Oisín cuts a paper strip of ${12 + shift} cm and another of 9 cm. Will both strips fit end-to-end along the ruler?`,
        `Yes (${21 + shift} cm is less than 30 cm)`,
        "Measures Reasoning",
      ],
      [
        `Niamh says 8 + 6 = 13 because 8 + 2 = 10 and 10 + 3 = 13. Spot and fix her mistake.`,
        `6 splits into 2 and 4 (not 3), so 10 + 4 = 14`,
        "Spot the Mistake",
      ],
      [
        `Make 15p using exactly 3 UK coins. Write one possible combination.`,
        `5p + 5p + 5p`,
        "UK Coin Reasoning",
      ],
    ];
  } else if (band === "middle") {
    warmupPairs = [
      [`What is 100 more than ${245 + shift * 10}?`, `${345 + shift * 10}`, priorTopic],
      [`Write the value of the digit 6 in ${638 + shift}.`, `600 (6 hundreds)`, "3-Digit Place Value"],
      [`Calculate ${48 + shift} + 20 mentally.`, `${68 + shift}`, "Mental Addition"],
      [`What is ${3 + shift} × 5?`, `${(3 + shift) * 5}`, "5x Table"],
      [`How many pence are in £1.${25 + shift * 5}?`, `${125 + shift * 5}p`, "Pounds & Pence"],
      [`Round ${67 + shift * 10} to the nearest 10.`, `${70 + shift * 10}`, "Rounding"],
      [`Subtract 10 from ${405 + shift}.`, `${395 + shift}`, "Crossing Hundreds"],
      [`How many minutes are in half an hour?`, `30 minutes`, "Time Retrieval"],
      [`Double ${24 + shift} = ?`, `${48 + shift * 2}`, "Mental Doubles"],
    ];

    corePairs =
      strand === "Measures"
        ? [
            [`Convert ${120 + shift * 10} cm into metres and centimetres.`, `1 m ${20 + shift * 10} cm`, "Metric Length"],
            [`How many grams are in ${1 + shift} kg?`, `${(1 + shift) * 1000} g`, "Mass (g/kg)"],
            [`A bottle holds 1 litre of juice. You pour 350 ml. How many ml remain?`, `650 ml`, "Capacity (ml/l)"],
            [`A cartoon starts at 4:15 pm and lasts 30 minutes. What time does it finish?`, `4:45 pm`, "Elapsed Time"],
            [`Add £1.${40 + shift * 10} and 55p.`, `£1.${95 + shift * 10 > 99 ? `05 (actually £${((140 + shift * 10 + 55) / 100).toFixed(2)})` : `${95}`}`.replace(/£1\.\d+ \(actually ([^)]+)\)/, "$1"), "Money Addition"],
            [`What is the perimeter of a rectangle measuring 6 cm by ${4 + shift} cm?`, `${20 + shift * 2} cm`, "Perimeter"],
            [`Read the scale: halfway between 200 g and 300 g is __ g.`, `250 g`, "Reading Scales"],
            [`Change from £2.00 after spending £1.${35 + shift * 5}?`, `${65 - shift * 5}p`, "UK Change"],
            [`How many 20p coins make £1.40?`, `7 coins`, "UK Coins"],
          ]
        : [
            [`Use Base-10 exchange: ${146 + shift * 10} + 38 = ?`, `${184 + shift * 10}`, focusShort],
            [`Subtract with exchange: ${252 + shift * 10} - 127 = ?`, `${125 + shift * 10}`, focusShort],
            [`Partition ${348 + shift} into Hundreds, Tens and Ones.`, `300 + 40 + ${8 + shift}`, "Place Value"],
            [`Calculate ${175 + shift * 10} + 65 = ?`, `${240 + shift * 10}`, "Bridging 100"],
            [`Subtract across a zero: ${304 + shift} - 18 = ?`, `${286 + shift}`, "Zero Place Holder"],
            [`What is ${264 + shift} + 148?`, `${412 + shift}`, "Column Addition"],
            [`Find the difference between ${420 + shift * 10} and 385.`, `${35 + shift * 10}`, "Number Line Jump"],
            [`Fill the missing digit: 2_6 + 130 = 386`, `5 (256 + 130 = 386)`, "Inverse Check"],
            [`Calculate ${510 + shift * 10} - 235 = ?`, `${275 + shift * 10}`, "Column Subtraction"],
          ];

    stretchPairs = [
      [
        `A Primary 4 class collects £${2 + shift}.45 on Monday and £1.75 on Tuesday for charity. How much have they raised altogether?`,
        `£${(4.2 + shift).toFixed(2)}`,
        "Money Word Problem",
      ],
      [
        `A wooden plank is 2 m long. Seán saws off a piece measuring ${65 + shift * 10} cm. How many cm of plank are left?`,
        `${135 - shift * 10} cm`,
        "Metric Conversion Reasoning",
      ],
      [
        `Eoin worked out 302 - 147 and wrote 245. Explain where his exchange went wrong and find the true answer.`,
        `He forgot to exchange from the hundreds across the 0 tens; true answer is 155`,
        "Spot the Mistake",
      ],
      [
        `Three parcels weigh 450 g, 350 g and ${250 + shift * 50} g. Is their total mass more or less than 1 kg? By how many grams?`,
        `More than 1 kg by ${50 + shift * 50} g (total ${1050 + shift * 50} g)`,
        "Mass Multi-Step",
      ],
      [
        `Use the digits 2, 5 and 8 once each to make the largest even 3-digit number, then subtract 199 from it.`,
        `852 - 199 = 653`,
        "Place Value Reasoning",
      ],
    ];
  } else {
    warmupPairs = [
      [`Calculate ${7 + shift} × 8 = ?`, `${(7 + shift) * 8}`, priorTopic],
      [`What is 1000 more than ${3460 + shift * 100}?`, `${4460 + shift * 100}`, "4-Digit Place Value"],
      [`Divide ${54 + shift * 9} by 9.`, `${6 + shift}`, "Division Facts"],
      [`Find 1/4 of ${48 + shift * 4}.`, `${12 + shift}`, "Unit Fractions"],
      [`Convert ${2.4 + shift * 0.2} kg into grams.`, `${Math.round((2.4 + shift * 0.2) * 1000)} g`, "Metric Conversion"],
      [`What is 0.${6 + shift} as a fraction in tenths?`, `${6 + shift}/10`, "Decimals & Fractions"],
      [`Calculate £5.00 - £2.${65 + shift * 5}.`, `£${(2.35 - shift * 0.05).toFixed(2)}`, "UK Money"],
      [`How many minutes are between 10:40 am and 11:25 am?`, `45 minutes`, "Time Intervals"],
      [`Round ${4682 + shift * 100} to the nearest 100.`, `${4700 + shift * 100}`, "Rounding"],
    ];

    corePairs =
      strand === "Measures"
        ? [
            [`A rectangle is ${9 + shift} cm long and 6 cm wide. Find its area AND perimeter.`, `Area ${(9 + shift) * 6} cm², Perimeter ${30 + shift * 2} cm`, focusShort],
            [`Convert ${1850 + shift * 100} ml into litres and millilitres.`, `1 l ${850 + shift * 100} ml`, "Capacity (ml/l)"],
            [`A bus leaves Belfast at 09:35 and arrives at 10:20. How long is the journey?`, `45 minutes`, "24-Hour Time"],
            [`How many cm are in ${3.4 + shift * 0.5} m?`, `${Math.round((3.4 + shift * 0.5) * 100)} cm`, "Metric Length"],
            [`A 2.5 kg sack of potatoes has 750 g used for dinner. How much remains in kg?`, `1.75 kg (1750 g)`, "Mass (kg/g)"],
            [`Find the missing side of a rectangle with area 48 cm² and width 6 cm.`, `8 cm`, "Area Inverse"],
            [`Three identical books cost £13.50 in total. What does one book cost?`, `£4.50`, "Money Division"],
            [`Order from smallest to largest: 0.7 m, 65 cm, 1.2 m, 850 mm.`, `65 cm, 0.7 m, 850 mm, 1.2 m`, "Comparing Units"],
            [`A square has a perimeter of ${32 + shift * 4} cm. What is its area?`, `${(8 + shift) * (8 + shift)} cm²`, "Perimeter to Area"],
          ]
        : [
            [`Find 3/4 of £${24 + shift * 4}.`, `£${((24 + shift * 4) * 3) / 4}`, focusShort],
            [`Write two fractions equivalent to 2/3.`, `4/6, 6/9 (or 8/12)`, "Equivalent Fractions"],
            [`Calculate ${234 + shift * 10} × 4.`, `${(234 + shift * 10) * 4}`, "Short Multiplication"],
            [`Calculate ${426 + shift * 3} ÷ 3.`, `${142 + shift}`, "Short Division"],
            [`Add the fractions: 3/8 + 4/8 = ?`, `7/8`, "Fraction Addition"],
            [`Write 0.75 as a simplified fraction.`, `3/4`, "Fractions & Decimals"],
            [`Calculate ${14.6 + shift} - 6.85.`, `${(7.75 + shift).toFixed(2)}`, "Decimal Subtraction"],
            [`Find 2/5 of ${45 + shift * 5}.`, `${((45 + shift * 5) * 2) / 5}`, "Fractions of Amounts"],
            [`What is ${3600 + shift * 100} ÷ 100?`, `${36 + shift}`, "Place Value Scaling"],
          ];

    stretchPairs = [
      [
        `A school sports day track is 400 m long. Aoife runs 3.5 laps. How many kilometres has she run?`,
        `1.4 km (1400 m)`,
        "Measures Multi-Step",
      ],
      [
        `A P5 shop sells notebooks at £1.35 each and pens at 65p each. Ciarán buys 3 notebooks and 2 pens with a £10 note. How much change does he get?`,
        `£4.65 (spent £4.05 + £1.30 = £5.35)`,
        "UK Money Multi-Step",
      ],
      [
        `Which is larger: 3/5 of 45 or 2/3 of 39? Show both calculations to prove your answer.`,
        `3/5 of 45 = 27 is larger than 2/3 of 39 = 26 (by 1)`,
        "Fraction Comparison",
      ],
      [
        `A rectangular garden measures 12 m by 7 m. Grass seed costs £4 per 10 m² (rounded up to whole bags). How much will it cost to seed the whole garden?`,
        `Area = 84 m², needs 9 bags × £4 = £36`,
        "Area & Reasoning",
      ],
      [
        `Maeve thinks 0.45 is bigger than 0.6 because 45 is bigger than 6. Explain using tenths and hundredths why she is incorrect.`,
        `0.6 = 6 tenths (60 hundredths), whereas 0.45 = 4 tenths and 5 hundredths (45 hundredths)`,
        "Decimal Reasoning",
      ],
    ];
  }

  const toQuestions = (
    pairs: Array<[string, string, string]>,
    section: SpiralQuestion["section"]
  ): SpiralQuestion[] =>
    pairs.map(([prompt, answer, topicTag], idx) => ({
      id: uid(section, idx + 1),
      prompt,
      answer,
      topicTag,
      section,
    }));

  return {
    warmupRetrieval: toQuestions(warmupPairs, "warmupRetrieval"),
    coreFocus: toQuestions(corePairs, "coreFocus"),
    stretchReasoning: toQuestions(stretchPairs, "stretchReasoning"),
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
        if (POSITIVE_PROCESS_CHIPS.has(chip)) {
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

