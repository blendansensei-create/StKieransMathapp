import {
  LessonPlan,
  ManipulativeTool,
  NIStrand,
  POSITIVE_PROCESS_CHIPS,
  PTMAssessmentRecord,
  Pupil,
  PupilDifferentiationItem,
  PupilSnapshot,
  SCHEDULE_DAYS,
  SessionLogEntry,
  SupportGroup,
  WEEKDAY_FULL_LABELS,
  Weekday,
  WeeklySchedule,
  YEAR_GROUP_META,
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
    .sort((a, b) => a.date.localeCompare(b.date));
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

export function buildStarterWeeklyLessons(
  group: Pick<SupportGroup, "name" | "schedule" | "currentFocus" | "pupils">,
  baseLesson?: LessonPlan
): Partial<Record<Weekday, LessonPlan>> {
  const days = SCHEDULE_DAYS[group.schedule];
  const focus = group.currentFocus.trim() || "Core Number & Place Value";
  const pupilNames = group.pupils.map((p) => p.name);
  const namesList =
    pupilNames.length > 0 ? pupilNames.join(", ") : "all pupils in the group";

  const stageTemplates: Array<{
    phase: string;
    status: LessonPlan["status"];
    tool: ManipulativeTool;
    warmUpPrefix: string;
    handsOnPrefix: string;
    showMePrefix: string;
  }> = [
    {
      phase: "Concrete Foundations",
      status: "Consolidate",
      tool: "ten-frames",
      warmUpPrefix: "5-min Concrete Flash Retrieval",
      handsOnPrefix: "15-min Guided Concrete Modelling",
      showMePrefix: "5-min Guided Whiteboard Show-Me",
    },
    {
      phase: "Structured Practice & Visual Bridging",
      status: "Consolidate",
      tool: "base-10",
      warmUpPrefix: "5-min Quick Partner Recall",
      handsOnPrefix: "15-min Manipulative-to-Jotting Bridge",
      showMePrefix: "5-min Step-by-Step Whiteboard Check",
    },
    {
      phase: "Independent Representation",
      status: "Consolidate",
      tool: "hundred-square",
      warmUpPrefix: "5-min Pattern & Jump Warm-Up",
      handsOnPrefix: "15-min Independent Practice with Check-Ins",
      showMePrefix: "5-min Spot-the-Mistake Whiteboard Check",
    },
    {
      phase: "Applied Reasoning & Word Problems",
      status: "Advance",
      tool: "part-whole-number-line",
      warmUpPrefix: "5-min Rapid Mental Fluency",
      handsOnPrefix: "15-min Northern Ireland Real-World Reasoning",
      showMePrefix: "5-min Explain-Your-Working Show-Me",
    },
    {
      phase: "Weekly Review & Mastery Transfer",
      status: "Advance",
      tool: "part-whole-number-line",
      warmUpPrefix: "5-min Cumulative Weekly Retrieval",
      handsOnPrefix: "15-min Mixed Challenge Carousel",
      showMePrefix: "5-min End-of-Week Mastery Check",
    },
  ];

  const weekly: Partial<Record<Weekday, LessonPlan>> = {};
  const nowIso = new Date().toISOString();

  days.forEach((day, idx) => {
    const tpl = stageTemplates[Math.min(idx, stageTemplates.length - 1)];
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
            ? "Core anchor numbers within year-group band"
            : idx >= days.length - 1
            ? "Extended two-step challenge values (£/p or metric units)"
            : "Progressive bridging values with scaffolded prompts",
        manipulative:
          tpl.tool === "ten-frames"
            ? "Double ten-frames & counters"
            : tpl.tool === "base-10"
            ? "Base-10 Dienes blocks & H|T|O mat"
            : tpl.tool === "hundred-square"
            ? "100-square grid & whiteboard"
            : "Part-whole cherry model & number line",
      };
    });

    if (idx === 0 && baseLesson) {
      weekly[day] = {
        ...baseLesson,
        day,
        pupilDifferentiation:
          baseLesson.pupilDifferentiation && baseLesson.pupilDifferentiation.length > 0
            ? baseLesson.pupilDifferentiation
            : diff,
      };
      return;
    }

    weekly[day] = {
      day,
      title: `${WEEKDAY_FULL_LABELS[day]}: ${focus.slice(0, 36)} — ${tpl.phase}`,
      status: tpl.status,
      statusReason: `Session ${idx + 1} of ${days.length} on the ${group.schedule}/week sequence, progressing from concrete modelling to independent application.`,
      niObjective: `CCEA NI Curriculum Mathematics & Numeracy: Build progressive fluency and reasoning in ${focus}.`,
      targetStrand: baseLesson?.targetStrand ?? "Number",
      recommendedTool: tpl.tool,
      focusReminder: `Session ${idx + 1} (${WEEKDAY_FULL_LABELS[day]}) for ${namesList}: tailor concrete prompts to each pupil's PTM baseline and whiteboard confidence.`,
      warmUp: `${tpl.warmUpPrefix}: Rapid retrieval on ${focus} involving ${namesList} using mini whiteboards and concrete cues.`,
      handsOnActivity: `${tpl.handsOnPrefix}: Structured small-group practice on ${focus} (${tpl.phase}) with individual target prompts for ${namesList}.`,
      showMeCheck: `${tpl.showMePrefix}: Every pupil (${namesList}) holds up working on 3-2-1 to check readiness for the next session.`,
      pupilDifferentiation: diff,
      resourcesNeeded: [
        "Mini whiteboards & dry-wipe pens",
        "Double-sided counters & ten-frames",
        "Base-10 blocks",
      ],
      updatedAt: nowIso,
      updatedByAI: false,
    };
  });

  return weekly;
}

export interface PupilAnalytics {
  pupil: Pupil;
  group: SupportGroup;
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

  return {
    narrative: `${glSentence} ${checkInSentence} ${logSentence}`,
    currentStrength,
    keyStickingPoint,
    nextSessionFocus,
    updatedAt: new Date().toISOString(),
    generatedByAI: false,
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
