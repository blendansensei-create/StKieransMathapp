import { GoogleGenAI, Type } from "@google/genai";
import {
  LessonEvaluationChips,
  LessonPlan,
  LessonStatus,
  LessonVisualConfig,
  ManipulativeTool,
  NIStrand,
  PTMAssessmentRecord,
  Pupil,
  PupilDifferentiationItem,
  PupilSnapshot,
  SCHEDULE_DAYS,
  SCHEDULE_LABELS,
  SessionLogEntry,
  SpiralQuestion,
  SpiralQuestionBank,
  SpiralQuestionSection,
  StructuredHandsOnPlan,
  StructuredShowMePlan,
  StructuredWarmUpPlan,
  SupportGroup,
  WEEKDAY_FULL_LABELS,
  WarmUpItem,
  Weekday,
  YEAR_GROUP_META,
} from "../types";
import { getAssessmentAccuracyPct, getPupilAssessments } from "./analytics";
import {
  containsTeacherBoardLeak,
  isTeacherInstructionAnswer,
} from "./lessonSessionFlow";
import { PrivacyContext, createPrivacyContext } from "./privacyLayer";
import {
  ensureVisualForPrompt,
  parseSpiralVisualJson,
  splitLeadInStrategyHint,
  verifyTopicTag,
} from "./questionEnhancer";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_KEY_STORAGE = "ni_numeracy_hub_gemini_key";

export function getSavedGeminiKey(): string {
  try {
    const stored = window.localStorage.getItem(GEMINI_KEY_STORAGE)?.trim();
    if (stored) return stored;
  } catch {
    // ignore storage errors
  }
  const envKey = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_GEMINI_API_KEY;
  return envKey?.trim() ?? "";
}

export function saveGeminiKey(key: string): void {
  try {
    const clean = key.trim();
    if (clean) {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    } else {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

function resolveApiKey(explicitKey?: string): string {
  const key = (explicitKey ?? getSavedGeminiKey()).trim();
  if (!key) {
    throw new Error(
      'No Gemini API key set. Click "Set Gemini Key" in the top bar to enable AI lesson planning and pupil snapshots.'
    );
  }
  return key;
}

const VALID_STATUSES: LessonStatus[] = [
  "Consolidate",
  "Repeat with Scaffolding",
  "Advance",
];
const VALID_STRANDS: NIStrand[] = [
  "Number",
  "Measures",
  "Shape & Space",
  "Handling Data",
];
const VALID_TOOLS: ManipulativeTool[] = [
  "hundred-square",
  "ten-frames",
  "base-10",
  "part-whole-number-line",
  "fraction-visual",
  "ruler",
  "jug-scales",
  "clock",
  "uk-money",
  "shape-explorer",
  "symmetry-grid",
  "angle-comparer",
  "coord-compass",
  "data-visualizer",
];

function sanitizeStatus(value: unknown): LessonStatus {
  return VALID_STATUSES.includes(value as LessonStatus)
    ? (value as LessonStatus)
    : "Consolidate";
}

function sanitizeStrand(value: unknown): NIStrand {
  return VALID_STRANDS.includes(value as NIStrand) ? (value as NIStrand) : "Number";
}

/**
 * Ensures the chosen manipulative ALWAYS belongs to a valid tool AND never defaults
 * non-Number strands to a 100-Square Grid!
 */
function sanitizeToolForStrand(
  value: unknown,
  strand: NIStrand,
  lessonHint: string
): ManipulativeTool {
  const hint = lessonHint.toLowerCase();
  if (VALID_TOOLS.includes(value as ManipulativeTool)) {
    const candidate = value as ManipulativeTool;
    // Block 100-square from ever being assigned to non-Number strands
    if (strand !== "Number" && candidate === "hundred-square") {
      // Fall through to strand-matched selection below
    } else {
      return candidate;
    }
  }

  if (strand === "Handling Data") return "data-visualizer";
  if (strand === "Measures") {
    if (
      hint.includes("clock") ||
      hint.includes("time") ||
      hint.includes("quarter") ||
      hint.includes("minute")
    ) {
      return "clock";
    }
    if (
      hint.includes("coin") ||
      hint.includes("money") ||
      hint.includes("£") ||
      hint.includes("pence") ||
      hint.includes("change")
    ) {
      return "uk-money";
    }
    if (
      hint.includes("ruler") ||
      hint.includes("cm") ||
      hint.includes("mm") ||
      hint.includes("length") ||
      hint.includes("perimeter")
    ) {
      return "ruler";
    }
    return "jug-scales";
  }
  if (strand === "Shape & Space") {
    if (hint.includes("symmetr") || hint.includes("mirror") || hint.includes("reflect")) {
      return "symmetry-grid";
    }
    if (
      hint.includes("angle") ||
      hint.includes("acute") ||
      hint.includes("obtuse") ||
      hint.includes("right angle")
    ) {
      return "angle-comparer";
    }
    if (
      hint.includes("coord") ||
      hint.includes("compass") ||
      hint.includes("turn") ||
      hint.includes("clockwise")
    ) {
      return "coord-compass";
    }
    return "shape-explorer";
  }
  if (
    hint.includes("fraction") ||
    hint.includes("half") ||
    hint.includes("quarter") ||
    hint.includes("third")
  ) {
    return "fraction-visual";
  }
  if (
    hint.includes("base-10") ||
    hint.includes("place value") ||
    hint.includes("exchange") ||
    hint.includes("3-digit")
  ) {
    return "base-10";
  }
  if (
    hint.includes("bar model") ||
    hint.includes("number line") ||
    hint.includes("part-whole")
  ) {
    return "part-whole-number-line";
  }
  return "ten-frames";
}

/**
 * Identifies visual maths topics where generated Warm-Up and Show-Me / Questions
 * items MUST carry a structured inline SVG `visualJson` payload rather than text-only placeholders.
 */
function isVisualMathsTopic(
  strand: NIStrand,
  tool: ManipulativeTool | undefined,
  title: string,
  objective: string
): boolean {
  if (strand === "Handling Data") return true;
  if (
    tool === "data-visualizer" ||
    tool === "base-10" ||
    tool === "fraction-visual" ||
    tool === "part-whole-number-line"
  ) {
    return true;
  }
  const text = `${title} ${objective}`.toLowerCase();
  return /pictogram|bar chart|bar graph|venn|carroll|tally|scaled data|scaled axis|place value|base-10|dienes|partition|3-digit|fraction|number line|bar model/.test(
    text
  );
}

const VISUAL_JSON_SCHEMA_GUIDE = `Supported "visualJson" JSON object schemas:
     * pictogram (supports symbol: "star"|"apple"|"book"|"circle"|"square"|"smiley", half-symbols via odd values when keyVal=2 or multiples of keyVal/2, and clear keyUnit):
       {"type":"pictogram","title":"House Points","keyVal":2,"keyUnit":"points","symbol":"star","rows":[{"label":"Red","value":11},{"label":"Blue","value":8}]}
     * bar-chart (supports orientation: "vertical"|"horizontal" and explicit axisStep: 2|5|10|20 with halfway reference lines):
       {"type":"bar-chart","title":"Class Pets","unit":"pupils","axisStep":2,"orientation":"vertical","bars":[{"label":"Dog","value":13},{"label":"Cat","value":8}],"hideValues":true}
     * venn (two overlapping circles inside a "Neither" outer box; optional targetItem + targetRegion "left"|"right"|"both"|"neither" revealed ONLY when teacher clicks Reveal Answer):
       {"type":"venn","title":"Number Sorting","leftLabel":"Even Numbers","rightLabel":"Multiples of 5","leftItems":["6","14"],"bothItems":["10"],"rightItems":["15"],"neitherItems":["7"],"targetItem":"20","targetRegion":"both","neitherLabel":"Neither"}
     * tally-chart (5-gate tally marks):
       {"type":"tally-chart","title":"Favourite Fruit","rows":[{"label":"Apples","count":14},{"label":"Pears","count":9}],"hideTotals":true}
     * base-10: {"type":"base-10","hundreds":2,"tens":4,"ones":6}
     * ten-frame: {"type":"ten-frame","red":8,"yellow":5,"frames":2}
     * bar-model: {"type":"bar-model","whole":42,"parts":[18,"?"],"label":"Find the missing part"}
     * number-line: {"type":"number-line","min":0,"max":50,"step":10,"start":18,"jump":14,"mystery":true}
     * fraction-bar: {"type":"fraction-bar","totalParts":4,"shadedParts":3,"label":"Whole = 24"}
     * clock: {"type":"clock","hour":7,"minute":45}
     * uk-coins: {"type":"uk-coins","coins":["50p","20p","10p","5p"]}
     * shape: {"type":"shape","shape":"rectangle","dimensionLabels":["8 cm","5 cm"]} (triangle|square|rectangle|pentagon|hexagon|octagon|cube|cuboid|cylinder|square-pyramid|symmetry-butterfly|right-angle)
     * measure: {"type":"measure","kind":"jug","value":650,"max":1000,"unit":"ml","hideReading":true} (kind: ruler|jug|scale)`;

function parseVisualConfigJson(
  rawJson: unknown,
  tool: ManipulativeTool,
  summary: string,
  privacy: PrivacyContext
): LessonVisualConfig | undefined {
  if (typeof rawJson !== "string" || !rawJson.trim()) return undefined;
  try {
    const cleaned = rawJson
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return undefined;

    const restoredParsed = privacy.deanonymizeValue(parsed);

    const cfg: LessonVisualConfig = {
      caption:
        typeof restoredParsed.caption === "string"
          ? restoredParsed.caption
          : summary,
    };

    // Accept either nested section keys (e.g. parsed.dataVisualizer) OR flat keys matching the tool
    const sectionMap: Record<ManipulativeTool, keyof LessonVisualConfig> = {
      "hundred-square": "hundredSquare",
      "ten-frames": "tenFrames",
      "base-10": "base10",
      "part-whole-number-line": "partWhole",
      "fraction-visual": "fractions",
      ruler: "ruler",
      "jug-scales": "jugScales",
      clock: "clock",
      "uk-money": "ukMoney",
      "shape-explorer": "shapeExplorer",
      "symmetry-grid": "symmetry",
      "angle-comparer": "angleComparer",
      "coord-compass": "coordCompass",
      "data-visualizer": "dataVisualizer",
    };

    const key = sectionMap[tool];
    const nested = restoredParsed[key];
    if (nested && typeof nested === "object") {
      (cfg as Record<string, unknown>)[key] = nested;
    } else {
      // Flat payload from Gemini: wrap into the matching tool section
      const rest = { ...restoredParsed };
      delete rest.caption;
      if (Object.keys(rest).length > 0) {
        (cfg as Record<string, unknown>)[key] = rest;
      }
    }
    return cfg;
  } catch {
    return undefined;
  }
}

/**
 * Builds a strictly minimised, anonymised dossier for a single pupil.
 * Sends ONLY:
 *  - anonymous label ("Pupil A", "Pupil B", ...)
 *  - year group (e.g. P4–P7) & curriculum PTM level
 *  - GL PTM SAS / Stanine, weak CCEA strands & scrubbed diagnostic notes
 *  - check-in accuracy / strand breakdown & scrubbed check-in / observation notes
 * Never includes real pupil names, pupil IDs, school/teacher names, or attendance dates.
 */
function buildAnonymizedPupilDossier(
  pupil: Pupil,
  group: SupportGroup,
  assessments: PTMAssessmentRecord[],
  sessionLogs: SessionLogEntry[],
  privacy: PrivacyContext
) {
  const history = getPupilAssessments(pupil.id, assessments);
  const baseline = history.find((a) => a.type === "Baseline") ?? history[0] ?? null;
  const latest = history[history.length - 1] ?? null;

  const recentCheckInNotes = sessionLogs
    .filter((l) => l.groupId === group.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3)
    .map((l) => {
      const pl = l.pupilLogs.find((x) => x.pupilId === pupil.id);
      if (!pl) return null;
      return {
        date: l.date,
        sessionDay: l.sessionDay ?? null,
        lessonFocus: privacy.anonymizeText(l.lessonTitle),
        attendance: pl.attendance,
        effortOutOf3: pl.effort,
        understandingOutOf3: pl.understanding,
        observationTags: pl.chips.map((c) => privacy.anonymizeText(c)),
        note: pl.note ? privacy.anonymizeText(pl.note) : "",
        sessionTeacherNotes: l.teacherNotes ? privacy.anonymizeText(l.teacherNotes) : "",
      };
    })
    .filter(Boolean);

  return {
    pupilLabel: privacy.getLabelForPupilId(pupil.id),
    yearGroup: pupil.yearGroup,
    ptmLevel: YEAR_GROUP_META[pupil.yearGroup].ptmLevel,
    glPtmBaseline: pupil.glPtmBaseline
      ? {
          sas: pupil.glPtmBaseline.sas,
          stanine: pupil.glPtmBaseline.stanine,
          weakCceaStrands: pupil.glPtmBaseline.weakStrands,
          notes: pupil.glPtmBaseline.notes
            ? privacy.anonymizeText(pupil.glPtmBaseline.notes)
            : "",
        }
      : null,
    checkInProgress: {
      baselineAccuracyPct: baseline ? getAssessmentAccuracyPct(baseline) : null,
      latestAccuracyPct: latest ? getAssessmentAccuracyPct(latest) : null,
      latestCorrectOutOf12: latest
        ? `${latest.correctCount}/${latest.totalQuestions}`
        : null,
      latestStrandScoresPct: latest?.strandScores ?? null,
      latestProcessScoresPct: latest?.processScores ?? null,
      recentErrorPatterns: history
        .slice(-2)
        .flatMap((h) => h.missedTopics ?? [])
        .map((t) => privacy.anonymizeText(t)),
    },
    checkInNotes: recentCheckInNotes,
    teacherNotes: pupil.profileNote ? privacy.anonymizeText(pupil.profileNote) : null,
  };
}

export interface RequestWeeklyLessonsArgs {
  apiKey?: string;
  group: SupportGroup;
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
  targetDays: Weekday[];
  latestLog?: SessionLogEntry | null;
  latestAssessment?: PTMAssessmentRecord | null;
  allPupils?: Pupil[];
  triggerSource:
    | "New Group Creation"
    | "Generate / Refresh Week's Lessons"
    | "Post-Lesson Teacher Log"
    | "PTM-Style Adaptive Check-in";
}

export async function requestWeeklyLessonsAI({
  apiKey,
  group,
  assessments,
  sessionLogs,
  targetDays,
  latestLog,
  latestAssessment,
  allPupils = [],
  triggerSource,
}: RequestWeeklyLessonsArgs): Promise<Partial<Record<Weekday, LessonPlan>>> {
  const key = resolveApiKey(apiKey);
  const ai = new GoogleGenAI({ apiKey: key });

  // Privacy Layer: map every pupil to "Pupil A", "Pupil B", ... before touching Gemini
  const privacy = createPrivacyContext(group.pupils, allPupils);

  const allScheduledDays = SCHEDULE_DAYS[group.schedule];
  const daysToGenerate: Weekday[] =
    targetDays.length > 0 ? targetDays : allScheduledDays;

  const pupilsDossier = group.pupils.map((p) =>
    buildAnonymizedPupilDossier(p, group, assessments, sessionLogs, privacy)
  );

  const earlierDaysContext = allScheduledDays
    .filter((d) => !daysToGenerate.includes(d))
    .map((d) => {
      const existing = group.weeklyLessons?.[d];
      return existing
        ? {
            day: d,
            title: privacy.anonymizeText(existing.title),
            targetStrand: existing.targetStrand,
            status: existing.status,
          }
        : null;
    })
    .filter(Boolean);

  // Explicitly collect the latest 3 Post-Lesson Teacher Logs for this group (newest first),
  // ensuring any just-submitted latestLog is included without duplication.
  const combinedGroupLogs = [...sessionLogs.filter((l) => l.groupId === group.id)];
  if (latestLog && !combinedGroupLogs.some((l) => l.id === latestLog.id)) {
    combinedGroupLogs.push(latestLog);
  }
  const latestThreeGroupLogs = combinedGroupLogs
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
    )
    .slice(0, 3);

  const serializeTeacherLog = (log: SessionLogEntry) => {
    const presentCount = log.pupilLogs.filter((pl) => pl.attendance === "Present").length;
    const lateCount = log.pupilLogs.filter((pl) => pl.attendance === "Late").length;
    const absentCount = log.pupilLogs.filter((pl) => pl.attendance === "Absent").length;
    const efforts = log.pupilLogs
      .map((pl) => pl.effort)
      .filter((v): v is 1 | 2 | 3 => v !== null);
    const understandings = log.pupilLogs
      .map((pl) => pl.understanding)
      .filter((v): v is 1 | 2 | 3 => v !== null);
    const mean = (arr: number[]) =>
      arr.length > 0
        ? Number((arr.reduce((s, n) => s + n, 0) / arr.length).toFixed(2))
        : null;

    return {
      date: log.date,
      sessionDay: log.sessionDay ?? null,
      lessonTaught: privacy.anonymizeText(log.lessonTitle),
      attendanceSummary: {
        present: presentCount,
        late: lateCount,
        absent: absentCount,
        total: log.pupilLogs.length,
      },
      averageEffortOutOf3: mean(efforts),
      averageUnderstandingOutOf3: mean(understandings),
      teacherNotes: log.teacherNotes ? privacy.anonymizeText(log.teacherNotes) : "",
      pupilEntries: log.pupilLogs.map((pl) => ({
        pupilLabel: privacy.getLabelForPupilId(pl.pupilId),
        attendance: pl.attendance,
        effortOutOf3: pl.effort,
        understandingOutOf3: pl.understanding,
        observationTags: pl.chips.map((c) => privacy.anonymizeText(c)),
        writtenTeacherNote: pl.note ? privacy.anonymizeText(pl.note) : "",
      })),
    };
  };

  const latestThreeTeacherLogsContext = latestThreeGroupLogs.map(serializeTeacherLog);
  const latestLogContext = latestLog ? serializeTeacherLog(latestLog) : latestThreeTeacherLogsContext[0] ?? null;

  const latestAssessmentContext = latestAssessment
    ? {
        pupilLabel: privacy.getLabelForPupilId(latestAssessment.pupilId),
        type: latestAssessment.type,
        accuracyPct: getAssessmentAccuracyPct(latestAssessment),
        correctCount: `${latestAssessment.correctCount}/${latestAssessment.totalQuestions}`,
        strandScores: latestAssessment.strandScores,
        processScores: latestAssessment.processScores,
        missedTopics: (latestAssessment.missedTopics ?? []).map((t) =>
          privacy.anonymizeText(t)
        ),
      }
    : null;

  const anonymousLabels = group.pupils.map((p) => privacy.getLabelForPupilId(p.id));
  const pupilNamesExact = group.pupils.map((p) => p.name);

  const rawPrompt = `You are an expert Northern Ireland primary school numeracy support specialist, aligned with the CCEA Northern Ireland Curriculum (Mathematics & Numeracy, Primary 2–Primary 7) and GL Assessment Progress Test in Maths (PTM 6–11).

TASK:
Generate a DISTINCT, PROGRESSIVELY SEQUENCED set of 25-minute 3-part practical maths support lessons — ONE separate lesson for EACH requested weekday below:
Requested days to generate (in exact chronological order): ${daysToGenerate
    .map((d) => `${d} (${WEEKDAY_FULL_LABELS[d]})`)
    .join(", ")}

CRITICAL REQUIREMENTS:
1. ADAPT DIRECTLY FROM THE LATEST 3 POST-LESSON TEACHER LOGS (CONSOLIDATE / RETEACH vs. ADVANCE):
   - Carefully inspect "latestThreeTeacherLogs" (Effort ratings /3, Understanding ratings /3, Attendance, general "teacherNotes", and every pupil's "writtenTeacherNote" & "observationTags").
   - For EACH generated session, explicitly decide whether to:
     * CONSOLIDATE / RETEACH (set status to "Repeat with Scaffolding" or "Consolidate"): whenever Understanding is low (<= 2.0/3 or any pupil scored 1/3), a pupil was Absent and needs a brief catch-up bridge, or a sticking point / misconception is noted in teacherNotes / writtenTeacherNote.
     * ADVANCE (set status to "Advance"): when recent Understanding is strong (>= 2.5/3) and teacher notes confirm readiness to move to the next CCEA step.
   - MANDATORY IN "focusReminder" (Focus Reminder box): Explicitly reference the specific teacher note, rating, or sticking point from "latestThreeTeacherLogs" (using exact anonymous labels such as ${anonymousLabels.join(", ")}), stating clearly whether this session is Consolidating/Reteaching or Advancing and why!
   - Also explain that Teacher Log evidence clearly inside "statusReason".
2. DISTINCT WEEKLY PROGRESSION (NO REPEATED STATIC PLANS):
   - Every requested day MUST have a unique title, distinct progression step, and purposeful sequence building across the week, respecting the group's ${SCHEDULE_LABELS[group.schedule]} rhythm (${allScheduledDays.join(", ")}).
   - If triggered by a Teacher Log or PTM Check-in, explicitly adapt these upcoming days to what just happened in the classroom.
3. INDIVIDUAL PUPIL DIFFERENTIATION ON EVERY SINGLE DAY (USING ANONYMOUS LABELS):
   - Every pupil in this group (${anonymousLabels.join(", ")}) MUST be explicitly referenced by their exact anonymous label (${anonymousLabels.join(", ")}) inside EACH day's lesson plan AND included in that day's "pupilDifferentiation" array using that exact label in "pupilName".
   - Tailor each pupil's scaffold, targetNumbers, and manipulative directly to their GL Assessment PTM SAS/Stanine, weak CCEA strands, 12-question adaptive check-in error patterns, and latest Teacher Log Effort/Understanding/attendance/written notes.
4. STRAND-MATCHED INTERACTIVE PROJECTOR VISUAL + PRE-LOADED DATA PAYLOAD (CRITICAL):
   - NEVER assign "hundred-square" to a Measures, Shape & Space, or Handling Data lesson!
   - Choose manipulativeType strictly from these 14 CCEA-aligned tools:
     * Number: "hundred-square", "ten-frames", "base-10", "part-whole-number-line", "fraction-visual"
     * Measures: "ruler", "jug-scales", "clock", "uk-money"
     * Shape & Space: "shape-explorer", "symmetry-grid", "angle-comparer", "coord-compass"
     * Handling Data: "data-visualizer"
   - Provide a concise "visualSummary" describing the pre-loaded board diagram (e.g., "Scaled Bar Chart (step 10) · Eco-Club Recycling kg", "Measuring Jug · 650 ml mystery reading", "UK Coins · Pay 65p & change from £1", "3D Shape Explorer · Cube & Net").
   - Provide "visualConfigJson": a compact valid JSON string matching the exact chosen manipulativeType so the Classroom Projector pre-loads this lesson's exact numbers/shapes/chart data:
     * ten-frames: {"caption":"...","frameCount":2,"redCount":8,"yellowCount":5}
     * hundred-square: {"caption":"...","highlighted":[14,24,34],"skipStep":10,"hiddenMystery":[25,35]}
     * base-10: {"caption":"...","hundreds":1,"tens":4,"ones":3}
     * part-whole-number-line: {"caption":"...","viewMode":"bar-model","whole":13,"partA":8,"partB":5,"startVal":8,"jump1":2,"jump2":3,"maxRange":20}
     * fraction-visual: {"caption":"...","mode":"both","numeratorA":3,"denominatorA":4,"numeratorB":6,"denominatorB":8,"compareMode":true}
     * ruler: {"caption":"...","objectType":"pencil","lengthCm":14.5,"startOffsetCm":0,"hideReading":false}
     * jug-scales: {"caption":"...","mode":"jug","capacityMax":1000,"value":650,"step":50,"hideReading":true} (or mode "scales" for g/kg)
     * clock: {"caption":"...","hours":10,"minutes":45,"stepMode":5,"showDigital":true,"showPastTo":true,"elapsedPrompt":"Break lasts 15 mins — when does it end?"}
     * uk-money: {"caption":"...","coins":[20,20,10,10,5],"targetPence":65,"paidPence":100,"shopItemLabel":"Tuck Shop Snack"}
     * shape-explorer: {"caption":"...","dimension":"3D","shapeId":"cube","showLabels":true,"showRightAngles":true,"showNet":false} (2D ids: square,rectangle,equilateral-triangle,right-triangle,pentagon,hexagon,octagon,circle; 3D ids: cube,cuboid,square-pyramid,triangular-prism,cylinder,cone,sphere)
     * symmetry-grid: {"caption":"...","gridSize":8,"axis":"vertical","challengeMode":true}
     * angle-comparer: {"caption":"...","angleDeg":125,"showRightAngleTester":true,"hideReading":true}
     * coord-compass: {"caption":"...","mode":"coordinates","gridMax":6,"points":[{"x":1,"y":1,"label":"A"},{"x":5,"y":1,"label":"B"},{"x":5,"y":4,"label":"C"}],"connectPolygon":true} (or mode "compass", startFacing "N", targetInstruction "Turn 1/4 clockwise")
     * data-visualizer: {"caption":"...","chartType":"bar","title":"Eco-Club Recycling","yAxisLabel":"kg","axisStep":10,"guideValue":50,"categories":[{"label":"P3","value":35},{"label":"P4","value":48},{"label":"P5","value":65},{"label":"P6","value":55}]} (chartType can be "bar","pictogram","venn","carroll","tally")
5. LESSON-SPECIFIC EVALUATION CHIPS (AGE- & TOPIC-MATCHED FOR EACH DAY):
   - Provide "evaluationChips" with three arrays specifically tailored to THAT day's lesson topic and the group's year level (P2–P7):
     * "canDo": 2–3 concise quick-tap strengths (3–7 words each, e.g., "Plotted (x, y) accurately", "Found 10%/50% benchmark accurately", "Read scaled axis accurately").
     * "needsSupport": 2–3 concise quick-tap support needs (3–7 words each, e.g., "Needed support with compass turns", "Couldn't connect % to fraction/decimal", "Needed help finding range").
     * "commonMistakes": 2–3 typical mathematical misconceptions for that exact topic (3–8 words each, e.g., "Swapped x and y axes", "Added instead of multiplying when scaling", "Confused mean and range").
   - CRITICAL AGE DISCIPLINE: NEVER put early-number / KS1 chips (e.g., 1:1 counters, 10-frames, 100-square, reversing digits) on P5/P6/P7 or non-early-number lessons.
6. STRICT SEPARATION — TEACHER NOTES VS. PUPIL-FACING PROMETHEAN BOARD (CRITICAL):
   - Teacher-only fields ("warmUp", "handsOnActivity", "showMeCheck", "focusReminder", "pupilDifferentiation") live ONLY inside the Lesson Notes drawer and may include anonymous labels (${anonymousLabels.join(", ")}) and classroom directions.
   - Pupil-facing board fields ("warmUpItems", "showMeStructured", "todayQuestions", "priorQuestions") are projected directly to pupils on the classroom whiteboard:
     * NEVER include pupil names, "Pupil A/B" labels, differentiation groupings, or teacher classroom directions (NEVER write "Projector shows...", "Hold up mini whiteboards", "on 3-2-1", "Teacher calls...", "Pupils stamp/write/chant...", or "Discuss together").
     * EVERY "answer" field MUST be the actual mathematical answer ONLY (e.g. "206 (200 + 0 + 6)", "204 · 10 more is 214", "12", "£54.40") — NEVER a classroom instruction!
     * MANDATORY VISUAL CONTRACT: For visual maths topics (Handling Data, Place Value / Base-10, Fractions, Number Line), "visualJson" is REQUIRED (NOT optional!) for Warm-Up, Show-Me, and todayQuestions items. Whenever ANY question refers to a pictogram, bar chart, Venn diagram, tally chart, Base-10 blocks, fraction bar, number line, clock, coins, shape, or measure, ALWAYS populate "visualJson" with a matching valid JSON diagram object!
     * KEEP PROMPTS CONCISE & HIDE STRATEGY HINTS: Never put strategy lead-ins like "Use the key (1 apple = 2 pupils)." inside "prompt". Put short strategy reminders inside "hint" (hidden behind a tap toggle) so pupils see only the crisp question under the diagram.
     * VARIETY & TOPIC SCOPING: Keep todayQuestions tightly scoped to THAT day's exact chart/representation (do not jump randomly from Pictograms to unrelated Venn or Tally charts unless that day's lesson explicitly blends them). Never repeat the exact same scenario, dataset, or Venn category pair on consecutive questions!
   - "warmUpItems": Array of 3–4 varied, concise, 100% pupil-facing warm-up items per day (each with "prompt", mathematical "answer", matching "visualJson" — REQUIRED for visual topics — and optional brief "hint" revealed only on tap).
   - "handsOnStructured": Step 02 board guidance (instructions matching the pre-loaded visual, 2–3 teacher keyPrompts to ask aloud, and a crisp preloadCaption).
   - "showMeStructured": Step 03 exact pupil-facing Whiteboard Show-Me Check exit question ("question", exact mathematical "answer", accurate 2–4 word "topicTag", matching "visualJson" — REQUIRED for visual topics — and "workingMethodHint").
   - "todayQuestions": 8–10 fresh pupil-facing questions STRICTLY scoped to THAT specific day's lesson title & objective (mix tier: 6 "core" + 3 "stretch"; include "hint" for strategy reminders). NEVER copy Monday's topic onto Wednesday or Friday!
   - "priorQuestions": 6–7 varied pupil-facing spiral retrieval questions drawn from DIFFERENT earlier CCEA topics/strands (max 2 on any single prior topic; include "hint" where helpful).
   - ${VISUAL_JSON_SCHEMA_GUIDE}
   - Double-check all arithmetic answers so every calculation matches its visualJson!
7. LOCALISATION & CLASSROOM REALISM:
   - Use British English spelling and Northern Ireland / UK units ONLY: Primary 2–7, £ and p, cm, m, g, kg, ml, l, analogue/digital clocks.
   - Choose status strictly from: "Consolidate", "Repeat with Scaffolding", "Advance".
   - Choose targetStrand strictly from: "Number", "Measures", "Shape & Space", "Handling Data".

ANONYMISED GROUP & PUPIL DATA:
${JSON.stringify(
  {
    triggerSource,
    weeklySchedule: group.schedule,
    allScheduledDays,
    currentNumeracyFocus: privacy.anonymizeText(group.currentFocus),
    earlierWeekLessonsAlreadyScheduled: earlierDaysContext,
    latestThreeTeacherLogs: latestThreeTeacherLogsContext,
    mostRecentTeacherLog: latestLogContext,
    latestAdaptiveCheckInCompleted: latestAssessmentContext,
    pupils: pupilsDossier,
  },
  null,
  2
)}`;

  // Pre-flight safety scrub guarantees zero real pupil names leave the browser
  const safePrompt = privacy.scrubFinalPrompt(rawPrompt);

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: safePrompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sessions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: {
                  type: Type.STRING,
                  description: "Exact 3-letter weekday: Mon, Tue, Wed, Thu, or Fri",
                },
                title: { type: Type.STRING },
                status: {
                  type: Type.STRING,
                  description: "Consolidate, Repeat with Scaffolding, or Advance",
                },
                statusReason: { type: Type.STRING },
                niObjective: { type: Type.STRING },
                targetStrand: {
                  type: Type.STRING,
                  description: "Number, Measures, Shape & Space, or Handling Data",
                },
                manipulativeType: {
                  type: Type.STRING,
                  description:
                    "One of: hundred-square, ten-frames, base-10, part-whole-number-line, fraction-visual, ruler, jug-scales, clock, uk-money, shape-explorer, symmetry-grid, angle-comparer, coord-compass, data-visualizer",
                },
                visualSummary: {
                  type: Type.STRING,
                  description:
                    "Concise 5-10 word preview label describing the pre-loaded classroom visual",
                },
                visualConfigJson: {
                  type: Type.STRING,
                  description:
                    "Compact valid JSON string containing the exact pre-loaded parameters for manipulativeType",
                },
                focusReminder: { type: Type.STRING },
                warmUp: { type: Type.STRING },
                handsOnActivity: { type: Type.STRING },
                showMeCheck: { type: Type.STRING },
                pupilDifferentiation: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      pupilName: { type: Type.STRING },
                      scaffold: { type: Type.STRING },
                      targetNumbers: { type: Type.STRING },
                      manipulative: { type: Type.STRING },
                    },
                    required: [
                      "pupilName",
                      "scaffold",
                      "targetNumbers",
                      "manipulative",
                    ],
                  },
                },
                resourcesNeeded: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                evaluationChips: {
                  type: Type.OBJECT,
                  properties: {
                    canDo: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    needsSupport: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    commonMistakes: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["canDo", "needsSupport", "commonMistakes"],
                },
                warmUpItems: {
                  type: Type.ARRAY,
                  description:
                    "3 to 4 varied, strictly pupil-facing warm-up items with mathematical answers and required matching visualJson for visual topics (Handling Data, Base-10, Fractions, Number Line)",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      prompt: { type: Type.STRING },
                      answer: { type: Type.STRING },
                      visualJson: {
                        type: Type.STRING,
                        description:
                          "REQUIRED non-empty JSON diagram string for visual topics or any prompt referencing a chart, pictogram, Venn, tally, or blocks; empty string only for pure text arithmetic",
                      },
                      hint: { type: Type.STRING },
                    },
                    required: ["prompt", "answer", "visualJson", "hint"],
                  },
                },
                handsOnStructured: {
                  type: Type.OBJECT,
                  properties: {
                    instructions: { type: Type.STRING },
                    keyPrompts: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    preloadCaption: { type: Type.STRING },
                  },
                  required: ["instructions", "keyPrompts", "preloadCaption"],
                },
                showMeStructured: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    answer: { type: Type.STRING },
                    topicTag: { type: Type.STRING },
                    visualJson: {
                      type: Type.STRING,
                      description:
                        "REQUIRED non-empty JSON diagram string for visual topics or any question referencing a diagram",
                    },
                    workingMethodHint: { type: Type.STRING },
                  },
                  required: [
                    "question",
                    "answer",
                    "topicTag",
                    "visualJson",
                    "workingMethodHint",
                  ],
                },
                todayQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      prompt: { type: Type.STRING },
                      answer: { type: Type.STRING },
                      topicTag: { type: Type.STRING },
                      modality: { type: Type.STRING },
                      visualJson: { type: Type.STRING },
                      tier: { type: Type.STRING },
                      hint: { type: Type.STRING },
                    },
                    required: [
                      "prompt",
                      "answer",
                      "topicTag",
                      "modality",
                      "visualJson",
                      "tier",
                      "hint",
                    ],
                  },
                },
                priorQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      prompt: { type: Type.STRING },
                      answer: { type: Type.STRING },
                      topicTag: { type: Type.STRING },
                      modality: { type: Type.STRING },
                      visualJson: { type: Type.STRING },
                      hint: { type: Type.STRING },
                    },
                    required: [
                      "prompt",
                      "answer",
                      "topicTag",
                      "modality",
                      "visualJson",
                      "hint",
                    ],
                  },
                },
              },
              required: [
                "day",
                "title",
                "status",
                "statusReason",
                "niObjective",
                "targetStrand",
                "manipulativeType",
                "visualSummary",
                "visualConfigJson",
                "focusReminder",
                "warmUp",
                "handsOnActivity",
                "showMeCheck",
                "pupilDifferentiation",
                "resourcesNeeded",
                "evaluationChips",
                "warmUpItems",
                "handsOnStructured",
                "showMeStructured",
                "todayQuestions",
                "priorQuestions",
              ],
            },
          },
        },
        required: ["sessions"],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty response. Please try again.");
  }

  let parsed: { sessions?: Array<Record<string, unknown>> };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("Could not parse Gemini JSON response for weekly lessons.");
  }

  const rawSessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
  if (rawSessions.length === 0) {
    throw new Error("Gemini did not return any scheduled lesson sessions.");
  }

  const nowIso = new Date().toISOString();
  const result: Partial<Record<Weekday, LessonPlan>> = {};

  daysToGenerate.forEach((day, idx) => {
    const matched =
      rawSessions.find(
        (s) =>
          typeof s.day === "string" &&
          s.day.slice(0, 3).toLowerCase() === day.toLowerCase()
      ) ?? rawSessions[idx];

    if (!matched) return;

    const rawDiff = Array.isArray(matched.pupilDifferentiation)
      ? matched.pupilDifferentiation
      : [];

    // Restore each anonymous label ("Pupil A", "Pupil B", ...) back to the real pupil name
    const normalizedDiff: PupilDifferentiationItem[] = group.pupils.map((p, pIdx) => {
      const expectedLabel = privacy.getLabelForPupilId(p.id);
      const found =
        (rawDiff.find((item: Record<string, unknown>) => {
          if (typeof item?.pupilName !== "string") return false;
          const resolved = privacy.getRealNameForLabel(item.pupilName);
          if (resolved && resolved.toLowerCase() === p.name.toLowerCase()) return true;
          return item.pupilName.trim().toLowerCase() === expectedLabel.toLowerCase();
        }) as Record<string, unknown> | undefined) ??
        (rawDiff[pIdx] as Record<string, unknown> | undefined);

      return {
        pupilName: p.name,
        scaffold:
          typeof found?.scaffold === "string" && found.scaffold.trim()
            ? privacy.deanonymizeText(found.scaffold.trim())
            : `Targeted concrete prompt for ${p.name} aligned to ${p.glPtmBaseline?.weakStrands[0] ?? group.currentFocus}.`,
        targetNumbers:
          typeof found?.targetNumbers === "string" && found.targetNumbers.trim()
            ? privacy.deanonymizeText(found.targetNumbers.trim())
            : "Year-group target range",
        manipulative:
          typeof found?.manipulative === "string" && found.manipulative.trim()
            ? privacy.deanonymizeText(found.manipulative.trim())
            : "Desk manipulative & mini whiteboard",
      };
    });

    const resources = Array.isArray(matched.resourcesNeeded)
      ? matched.resourcesNeeded
          .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
          .map((r) => privacy.deanonymizeText(r.trim()))
          .slice(0, 6)
      : ["Mini whiteboards & pens", "Strand manipulative set"];

    const cleanTitle =
      typeof matched.title === "string" && matched.title.trim()
        ? privacy.deanonymizeText(matched.title.trim())
        : `${WEEKDAY_FULL_LABELS[day]}: ${group.currentFocus}`;
    const cleanStrand = sanitizeStrand(matched.targetStrand);
    const cleanTool = sanitizeToolForStrand(
      matched.manipulativeType ?? matched.recommendedTool,
      cleanStrand,
      `${cleanTitle} ${String(matched.niObjective ?? "")}`
    );
    const cleanSummary =
      typeof matched.visualSummary === "string" && matched.visualSummary.trim()
        ? privacy.deanonymizeText(matched.visualSummary.trim())
        : "";
    const parsedVisualConfig = parseVisualConfigJson(
      matched.visualConfigJson,
      cleanTool,
      cleanSummary || cleanTitle,
      privacy
    );

    const rawEvalChips = matched.evaluationChips as
      | Record<string, unknown>
      | undefined;
    const sanitizeChipList = (list: unknown): string[] => {
      if (!Array.isArray(list)) return [];
      const seen = new Set<string>();
      const out: string[] = [];
      for (const item of list) {
        if (typeof item !== "string") continue;
        const clean = privacy.deanonymizeText(item.trim());
        if (!clean || clean.length > 72) continue;
        const key = clean.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(clean);
        if (out.length >= 3) break;
      }
      return out;
    };
    const parsedEvalChips: LessonEvaluationChips | undefined = rawEvalChips
      ? (() => {
          const canDo = sanitizeChipList(rawEvalChips.canDo);
          const needsSupport = sanitizeChipList(rawEvalChips.needsSupport);
          const commonMistakes = sanitizeChipList(rawEvalChips.commonMistakes);
          if (canDo.length >= 2 && needsSupport.length >= 2 && commonMistakes.length >= 2) {
            return { canDo, needsSupport, commonMistakes };
          }
          return undefined;
        })()
      : undefined;

    // Parse strictly pupil-facing warmUpItems (3-4 per day)
    const rawWarmUpList = Array.isArray(matched.warmUpItems)
      ? matched.warmUpItems
      : [];
    const parsedWarmUpItems: WarmUpItem[] = [];
    const seenWarmUpPrompts = new Set<string>();
    rawWarmUpList.forEach((rawItem, wIdx) => {
      if (!rawItem || typeof rawItem !== "object") return;
      const rec = rawItem as Record<string, unknown>;
      const wPrompt =
        typeof rec.prompt === "string"
          ? privacy.deanonymizeText(rec.prompt.trim())
          : "";
      const wAnswer =
        typeof rec.answer === "string"
          ? privacy.deanonymizeText(rec.answer.trim())
          : "";
      if (!wPrompt || !wAnswer) return;
      if (
        containsTeacherBoardLeak(wPrompt, pupilNamesExact) ||
        isTeacherInstructionAnswer(wAnswer) ||
        containsTeacherBoardLeak(wAnswer, pupilNamesExact)
      ) {
        return;
      }
      const normKey = wPrompt.toLowerCase();
      if (seenWarmUpPrompts.has(normKey)) return;
      seenWarmUpPrompts.add(normKey);

      const rawVisual = parseSpiralVisualJson(
        typeof rec.visualJson === "string"
          ? privacy.deanonymizeText(rec.visualJson)
          : ""
      );
      const { visual, missingRequiredVisual } = ensureVisualForPrompt(
        wPrompt,
        wAnswer,
        rawVisual
      );
      if (missingRequiredVisual) return;

      const rawHint =
        typeof rec.hint === "string"
          ? privacy.deanonymizeText(rec.hint.trim())
          : "";
      const safeRawHint =
        rawHint && !containsTeacherBoardLeak(rawHint, pupilNamesExact)
          ? rawHint
          : undefined;
      const splitPrompt = splitLeadInStrategyHint(wPrompt, safeRawHint);

      parsedWarmUpItems.push({
        id: `wu-ai-${day.toLowerCase()}-${Date.now()}-${wIdx}`,
        prompt: splitPrompt.prompt,
        answer: wAnswer,
        ...(visual ? { visual } : {}),
        ...(splitPrompt.hint ? { hint: splitPrompt.hint } : {}),
      });
    });

    const parsedStructuredWarmUp: StructuredWarmUpPlan | undefined =
      parsedWarmUpItems.length > 0
        ? {
            prompt: parsedWarmUpItems[0].prompt,
            answer: parsedWarmUpItems[0].answer,
            ...(parsedWarmUpItems[0].visual
              ? { visual: parsedWarmUpItems[0].visual }
              : {}),
          }
        : undefined;

    const rawHandsOn = matched.handsOnStructured as Record<string, unknown> | undefined;
    const parsedStructuredHandsOn: StructuredHandsOnPlan | undefined =
      rawHandsOn &&
      typeof rawHandsOn.instructions === "string" &&
      rawHandsOn.instructions.trim().length > 0
        ? {
            instructions: privacy.deanonymizeText(rawHandsOn.instructions.trim()),
            keyPrompts: Array.isArray(rawHandsOn.keyPrompts)
              ? rawHandsOn.keyPrompts
                  .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
                  .map((p) => privacy.deanonymizeText(p.trim()))
                  .slice(0, 4)
              : [],
            preloadCaption:
              typeof rawHandsOn.preloadCaption === "string" &&
              rawHandsOn.preloadCaption.trim()
                ? privacy.deanonymizeText(rawHandsOn.preloadCaption.trim())
                : cleanSummary || cleanTitle,
          }
        : undefined;

    const rawShowMe = matched.showMeStructured as Record<string, unknown> | undefined;
    const parsedStructuredShowMe: StructuredShowMePlan | undefined =
      rawShowMe &&
      typeof rawShowMe.question === "string" &&
      rawShowMe.question.trim().length > 0 &&
      typeof rawShowMe.answer === "string" &&
      rawShowMe.answer.trim().length > 0
        ? (() => {
            const qText = privacy.deanonymizeText(rawShowMe.question.trim());
            const aText = privacy.deanonymizeText(rawShowMe.answer.trim());
            if (
              containsTeacherBoardLeak(qText, pupilNamesExact) ||
              isTeacherInstructionAnswer(aText) ||
              containsTeacherBoardLeak(aText, pupilNamesExact)
            ) {
              return undefined;
            }
            const rawVisual = parseSpiralVisualJson(
              typeof rawShowMe.visualJson === "string"
                ? privacy.deanonymizeText(rawShowMe.visualJson)
                : ""
            );
            const { visual, missingRequiredVisual } = ensureVisualForPrompt(
              qText,
              aText,
              rawVisual
            );
            if (missingRequiredVisual) {
              return undefined;
            }
            const rawMethodHint =
              typeof rawShowMe.workingMethodHint === "string" &&
              rawShowMe.workingMethodHint.trim()
                ? privacy.deanonymizeText(rawShowMe.workingMethodHint.trim())
                : undefined;
            const splitShowMe = splitLeadInStrategyHint(qText, rawMethodHint);
            return {
              question: splitShowMe.prompt,
              answer: aText,
              topicTag: verifyTopicTag(
                qText,
                typeof rawShowMe.topicTag === "string"
                  ? privacy.deanonymizeText(rawShowMe.topicTag.trim())
                  : cleanStrand
              ),
              ...(visual ? { visual } : {}),
              ...(splitShowMe.hint ? { workingMethodHint: splitShowMe.hint } : {}),
            };
          })()
        : undefined;

    const mapDayQuestionList = (
      rawList: unknown,
      defaultSection: SpiralQuestionSection,
      idPrefix: string
    ): SpiralQuestion[] => {
      if (!Array.isArray(rawList)) return [];
      const out: SpiralQuestion[] = [];
      const seenPrompts = new Set<string>();
      rawList.forEach((rawItem, qIdx) => {
        if (!rawItem || typeof rawItem !== "object") return;
        const item = rawItem as Record<string, unknown>;
        const promptText =
          typeof item.prompt === "string"
            ? privacy.deanonymizeText(item.prompt.trim())
            : "";
        const answerText =
          typeof item.answer === "string"
            ? privacy.deanonymizeText(item.answer.trim())
            : "";
        if (!promptText || !answerText) return;
        const normKey = promptText.toLowerCase();
        if (seenPrompts.has(normKey)) return;
        seenPrompts.add(normKey);

        const rawVisual = parseSpiralVisualJson(
          typeof item.visualJson === "string"
            ? privacy.deanonymizeText(item.visualJson)
            : ""
        );
        const { visual, missingRequiredVisual } = ensureVisualForPrompt(
          promptText,
          answerText,
          rawVisual
        );
        if (missingRequiredVisual) return;

        const rawHint =
          typeof item.hint === "string"
            ? privacy.deanonymizeText(item.hint.trim())
            : "";
        const safeRawHint =
          rawHint && !containsTeacherBoardLeak(rawHint, pupilNamesExact)
            ? rawHint
            : undefined;
        const splitPrompt = splitLeadInStrategyHint(promptText, safeRawHint);

        const rawModality =
          typeof item.modality === "string" ? item.modality.trim().toLowerCase() : "";
        const modality: "text" | "visual" | "hybrid" = visual
          ? rawModality === "visual"
            ? "visual"
            : "hybrid"
          : "text";

        const tierStr =
          typeof item.tier === "string" ? item.tier.trim().toLowerCase() : "";
        const section: SpiralQuestionSection =
          defaultSection === "warmupRetrieval"
            ? "warmupRetrieval"
            : tierStr === "stretch"
            ? "stretchReasoning"
            : "coreFocus";

        out.push({
          id: `sq-wk-${day.toLowerCase()}-${idPrefix}-${Date.now()}-${qIdx}`,
          prompt: splitPrompt.prompt,
          answer: answerText,
          topicTag: verifyTopicTag(
            promptText,
            typeof item.topicTag === "string"
              ? privacy.deanonymizeText(item.topicTag.trim())
              : cleanStrand
          ),
          section,
          modality,
          ...(visual ? { visual } : {}),
          ...(splitPrompt.hint ? { hint: splitPrompt.hint } : {}),
        });
      });
      return out;
    };

    const parsedTodayQs = mapDayQuestionList(
      matched.todayQuestions,
      "coreFocus",
      "today"
    );
    const parsedPriorQs = mapDayQuestionList(
      matched.priorQuestions,
      "warmupRetrieval",
      "prior"
    );
    const parsedCoreQs = parsedTodayQs.filter((q) => q.section === "coreFocus");
    const parsedStretchQs = parsedTodayQs.filter(
      (q) => q.section === "stretchReasoning"
    );
    const parsedQuestionBank: SpiralQuestionBank | undefined =
      parsedTodayQs.length >= 4 && parsedPriorQs.length >= 3
        ? {
            warmupRetrieval: parsedPriorQs,
            coreFocus: parsedCoreQs.length > 0 ? parsedCoreQs : parsedTodayQs.slice(0, 4),
            stretchReasoning:
              parsedStretchQs.length > 0
                ? parsedStretchQs
                : parsedTodayQs.slice(4),
            updatedAt: nowIso,
            generatedByAI: true,
          }
        : undefined;

    result[day] = {
      day,
      title: cleanTitle,
      status: sanitizeStatus(matched.status),
      statusReason:
        typeof matched.statusReason === "string" && matched.statusReason.trim()
          ? privacy.deanonymizeText(matched.statusReason.trim())
          : `Adapted for ${WEEKDAY_FULL_LABELS[day]} via ${triggerSource}.`,
      niObjective:
        typeof matched.niObjective === "string" && matched.niObjective.trim()
          ? privacy.deanonymizeText(matched.niObjective.trim())
          : `CCEA NI Curriculum Mathematics & Numeracy: ${group.currentFocus}`,
      targetStrand: cleanStrand,
      recommendedTool: cleanTool,
      ...(cleanSummary ? { visualSummary: cleanSummary } : {}),
      ...(parsedVisualConfig ? { visualConfig: parsedVisualConfig } : {}),
      focusReminder:
        typeof matched.focusReminder === "string" && matched.focusReminder.trim()
          ? privacy.deanonymizeText(matched.focusReminder.trim())
          : `Focus on differentiated prompts for ${pupilNamesExact.join(", ")}.`,
      warmUp:
        typeof matched.warmUp === "string" && matched.warmUp.trim()
          ? privacy.deanonymizeText(matched.warmUp.trim())
          : "5-min rapid retrieval warm-up on mini whiteboards.",
      handsOnActivity:
        typeof matched.handsOnActivity === "string" && matched.handsOnActivity.trim()
          ? privacy.deanonymizeText(matched.handsOnActivity.trim())
          : "15-min concrete manipulative modelling with partner talk.",
      showMeCheck:
        typeof matched.showMeCheck === "string" && matched.showMeCheck.trim()
          ? privacy.deanonymizeText(matched.showMeCheck.trim())
          : "5-min Whiteboard Show-Me check on 3-2-1.",
      ...(parsedWarmUpItems.length > 0 ? { warmUpItems: parsedWarmUpItems } : {}),
      ...(parsedStructuredWarmUp ? { structuredWarmUp: parsedStructuredWarmUp } : {}),
      ...(parsedStructuredHandsOn ? { structuredHandsOn: parsedStructuredHandsOn } : {}),
      ...(parsedStructuredShowMe ? { structuredShowMe: parsedStructuredShowMe } : {}),
      pupilDifferentiation: normalizedDiff,
      resourcesNeeded: resources,
      ...(parsedQuestionBank ? { questionBank: parsedQuestionBank } : {}),
      ...(parsedEvalChips ? { evaluationChips: parsedEvalChips } : {}),
      updatedAt: nowIso,
      updatedByAI: true,
    };
  });

  return result;
}

export interface RequestPupilSnapshotArgs {
  apiKey?: string;
  pupil: Pupil;
  group: SupportGroup;
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
  allPupils?: Pupil[];
}

export async function requestPupilSnapshotAI({
  apiKey,
  pupil,
  group,
  assessments,
  sessionLogs,
  allPupils = [],
}: RequestPupilSnapshotArgs): Promise<PupilSnapshot> {
  const key = resolveApiKey(apiKey);
  const ai = new GoogleGenAI({ apiKey: key });

  // Target pupil is always "Pupil A"; group peers & any other pupils get subsequent labels
  const privacy = createPrivacyContext([pupil, ...group.pupils], allPupils);
  const targetLabel = privacy.getLabelForPupilId(pupil.id);

  const dossier = buildAnonymizedPupilDossier(
    pupil,
    group,
    assessments,
    sessionLogs,
    privacy
  );

  const rawPrompt = `You are a Northern Ireland primary numeracy support specialist.
Synthesize this individual pupil's formal GL Assessment PTM Baseline (SAS/Stanine/weak CCEA strands), 12-question adaptive check-in accuracy & error trends, and check-in observations into a crisp pre-lesson reminder card so their teacher can recall their exact needs in 10 seconds before a lesson.

Refer to the pupil strictly by their anonymous label "${targetLabel}".
Use British English and Northern Ireland curriculum terminology (Primary 2–7, PTM 6–11, CCEA strands, £/p, cm/m/g/kg/ml/l).
Return strict JSON with:
- narrative: 3–4 clear, practical sentences about ${targetLabel} synthesizing PTM baseline, check-in trends, and classroom observations.
- currentStrength: One punchy bullet sentence naming ${targetLabel}'s clearest current strength.
- keyStickingPoint: One punchy bullet sentence naming ${targetLabel}'s exact current sticking point or error pattern.
- nextSessionFocus: One actionable bullet sentence naming the exact concrete scaffold or prompt for ${targetLabel}'s very next session.

ANONYMISED PUPIL DATA:
${JSON.stringify(dossier, null, 2)}`;

  // Pre-flight safety scrub guarantees zero real pupil names leave the browser
  const safePrompt = privacy.scrubFinalPrompt(rawPrompt);

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: safePrompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          narrative: { type: Type.STRING },
          currentStrength: { type: Type.STRING },
          keyStickingPoint: { type: Type.STRING },
          nextSessionFocus: { type: Type.STRING },
        },
        required: [
          "narrative",
          "currentStrength",
          "keyStickingPoint",
          "nextSessionFocus",
        ],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty snapshot response.");
  }

  const parsed = JSON.parse(rawText) as {
    narrative?: string;
    currentStrength?: string;
    keyStickingPoint?: string;
    nextSessionFocus?: string;
  };

  // Automatically restore "Pupil A" (and any peer labels) back to real pupil names before display
  return {
    narrative: parsed.narrative?.trim()
      ? privacy.deanonymizeText(parsed.narrative.trim())
      : `Pupil snapshot generated for ${pupil.name}.`,
    currentStrength: parsed.currentStrength?.trim()
      ? privacy.deanonymizeText(parsed.currentStrength.trim())
      : "Engages well with concrete tools.",
    keyStickingPoint: parsed.keyStickingPoint?.trim()
      ? privacy.deanonymizeText(parsed.keyStickingPoint.trim())
      : "Consolidating core fluency.",
    nextSessionFocus: parsed.nextSessionFocus?.trim()
      ? privacy.deanonymizeText(parsed.nextSessionFocus.trim())
      : "Scaffold concrete-to-abstract bridge.",
    updatedAt: new Date().toISOString(),
    generatedByAI: true,
  };
}

export interface RequestLessonQuestionBankArgs {
  apiKey?: string;
  group: SupportGroup;
  day: Weekday;
  lesson: LessonPlan;
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
  existingBank?: SpiralQuestionBank | null;
  appendMode?: boolean;
  allPupils?: Pupil[];
}

export async function requestLessonQuestionBankAI({
  apiKey,
  group,
  day,
  lesson,
  assessments,
  sessionLogs,
  existingBank,
  appendMode = false,
  allPupils = [],
}: RequestLessonQuestionBankArgs): Promise<SpiralQuestionBank> {
  const key = resolveApiKey(apiKey);
  const ai = new GoogleGenAI({ apiKey: key });

  // Privacy Layer: scrub all real pupil names from lesson plans, logs, and existing prompts
  const privacy = createPrivacyContext(group.pupils, allPupils);

  const priorLogsContext = sessionLogs
    .filter((l) => l.groupId === group.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)
    .map((l) => ({
      lessonTitle: privacy.anonymizeText(l.lessonTitle),
      notes: l.pupilLogs
        .map((pl) => (pl.note ? privacy.anonymizeText(pl.note) : ""))
        .filter((n) => n.trim().length > 0)
        .slice(0, 3),
    }));

  const earlierWeekTopics = SCHEDULE_DAYS[group.schedule]
    .filter((d) => d !== day)
    .map((d) => {
      const l = group.weeklyLessons?.[d];
      return l
        ? `${d}: ${privacy.anonymizeText(l.title)} (${l.targetStrand})`
        : null;
    })
    .filter(Boolean);

  const anonymizedPupilProfiles = group.pupils.map((p) => ({
    pupilLabel: privacy.getLabelForPupilId(p.id),
    yearGroup: p.yearGroup,
    ptmLevel: YEAR_GROUP_META[p.yearGroup].ptmLevel,
    sas: p.glPtmBaseline?.sas ?? null,
    stanine: p.glPtmBaseline?.stanine ?? null,
    weakCceaStrands: p.glPtmBaseline?.weakStrands ?? [],
  }));

  const yearSummary = Array.from(
    new Set(
      group.pupils.map(
        (p) => `${p.yearGroup} (${YEAR_GROUP_META[p.yearGroup].ptmLevel})`
      )
    )
  ).join(", ");

  const weakStrandsSummary = Array.from(
    new Set(group.pupils.flatMap((p) => p.glPtmBaseline?.weakStrands ?? []))
  );

  const recentMissedTopics = assessments
    .filter((a) => group.pupils.some((p) => p.id === a.pupilId))
    .slice(-4)
    .flatMap((a) => a.missedTopics ?? [])
    .map((t) => privacy.anonymizeText(t))
    .slice(0, 6);

  const existingPrompts = existingBank
    ? [
        ...existingBank.warmupRetrieval,
        ...existingBank.coreFocus,
        ...existingBank.stretchReasoning,
      ].map((q) => privacy.anonymizeText(q.prompt))
    : [];

  const countsInstruction = appendMode
    ? `Generate FRESH ADDITIONAL questions to append (DO NOT repeat or closely paraphrase any prompt in existingPrompts):
- warmupRetrieval: exactly 4 fresh PRIOR-TOPIC retrieval questions spanning 4 DIFFERENT earlier topics (e.g., place value, mental calculation, number facts, fractions, time, UK money, measures, or 2D/3D shapes — NEVER cluster more than 1 question on the same prior topic)
- coreFocus: exactly 4 fresh core questions directly practising TODAY'S lesson objective
- stretchReasoning: exactly 3 fresh stretch, word problem, or "spot the mistake" questions for TODAY'S lesson`
    : `Generate a complete 23-question balanced spiral practice bank:
- warmupRetrieval: exactly 9 PRIOR-TOPIC retrieval questions spread evenly across earlier strands (place value, mental calculation, number facts/times tables, fractions, time, UK money, metric measures, 2D/3D shapes). STRICT: NEVER put more than 2 questions on the same prior topic!
- coreFocus: exactly 9 questions directly practising TODAY'S exact lesson objective and hands-on focus
- stretchReasoning: exactly 5 rich word, reasoning, or "spot the mistake" application problems building on TODAY'S lesson`;

  const visualTopicRequired = isVisualMathsTopic(
    lesson.targetStrand,
    lesson.recommendedTool,
    lesson.title,
    lesson.niObjective
  );
  const isDataLesson =
    lesson.targetStrand === "Handling Data" ||
    lesson.recommendedTool === "data-visualizer";
  const pupilNamesExact = group.pupils.map((p) => p.name);

  const rawPrompt = `You are a Northern Ireland primary school numeracy specialist creating classroom Promethean-board practice questions aligned with the CCEA Northern Ireland Curriculum (${yearSummary}).

${countsInstruction}

STRICT RULES:
1. LOCALISATION: Use British English spelling and Northern Ireland / UK units ONLY: pounds and pence (£ / p), cm, m, g, kg, ml, l, analogue/digital clocks, Primary 2–7 context.
2. ACCURATE TOPIC TAGS (CRITICAL): Every question's "topicTag" (2–4 words) MUST accurately match THAT SPECIFIC QUESTION's actual mathematical content (e.g., "Place Value", "Time & Clocks", "UK Money (£/p)", "Fractions", "Pictograms", "Bar Charts", "Sorting Diagrams", "2D Shapes", "Mental Addition", "Times Tables"). NEVER copy an unrelated lesson title or strand onto a different topic.
3. MANDATORY VISUAL PAYLOADS FOR VISUAL TOPICS:
   ${
     visualTopicRequired
       ? `- THIS IS A VISUAL MATHS LESSON (${lesson.targetStrand} · ${privacy.anonymizeText(lesson.title)}). "visualJson" is REQUIRED (NOT optional!) for EVERY "coreFocus" question and for EVERY question that mentions a pictogram, bar chart, Venn diagram, tally chart, Base-10 blocks, fraction bar, or number line!
   - NEVER output a text-only placeholder referring to a chart, pictogram, Venn diagram, tally chart, or Base-10 blocks with an empty visualJson.`
       : `- Mix "text", "visual", and "hybrid" formats (aim for ~45% visual/hybrid). Whenever ANY question refers to a pictogram, bar chart, Venn diagram, tally chart, Base-10 blocks, clock, coins, fraction bar, number line, shape, or measure, "visualJson" is REQUIRED (NEVER leave visualJson empty!).`
   }
4. VARIETY, DEDUPLICATION & TIGHT TOPIC SCOPING:
   - Keep "coreFocus" and "stretchReasoning" tightly scoped to TODAY'S specific chart/representation (e.g., if today's lesson is Pictograms, stay focused on Pictograms rather than jumping randomly to unrelated Venn or Tally charts unless the lesson specifically covers multiple chart types).
   - NEVER repeat the exact same scenario, dataset, or Venn category pair on consecutive questions (e.g., never two "Even Numbers" / "Multiples of 5" Venn questions in a row!).
   - Keep "prompt" short and pupil-facing. Put strategy reminders (such as "Use the key (1 apple = 2 pupils).") into "hint" (hidden behind a tap toggle), NEVER inside "prompt".
5. ${VISUAL_JSON_SCHEMA_GUIDE}
6. ARITHMETIC ACCURACY & PRIVACY: Double-check every calculation so every answer is 100% mathematically correct (and matches any visualJson numbers!). Never include "Pupil A" labels inside question prompts; use everyday classroom context.

ANONYMISED LESSON & GROUP CONTEXT:
${JSON.stringify(
  {
    yearGroups: yearSummary,
    scheduledDay: `${day} (${WEEKDAY_FULL_LABELS[day]})`,
    currentNumeracyFocus: privacy.anonymizeText(group.currentFocus),
    lessonTitle: privacy.anonymizeText(lesson.title),
    targetStrand: lesson.targetStrand,
    niObjective: privacy.anonymizeText(lesson.niObjective),
    warmUpPlan: privacy.anonymizeText(lesson.warmUp),
    handsOnPlan: privacy.anonymizeText(lesson.handsOnActivity),
    anonymizedPupilProfiles,
    priorityWeakStrands: weakStrandsSummary,
    recentCheckInMissedTopics: recentMissedTopics,
    earlierWeekTopics,
    priorCheckInNotes: priorLogsContext,
    existingPromptsToAvoid: appendMode ? existingPrompts.slice(-30) : [],
  },
  null,
  2
)}`;

  // Pre-flight safety scrub guarantees zero real pupil names leave the browser
  const safePrompt = privacy.scrubFinalPrompt(rawPrompt);

  const itemSchema = {
    type: Type.OBJECT,
    properties: {
      prompt: { type: Type.STRING },
      answer: { type: Type.STRING },
      topicTag: { type: Type.STRING },
      modality: {
        type: Type.STRING,
        description: "One of: text, visual, or hybrid",
      },
      visualJson: {
        type: Type.STRING,
        description: visualTopicRequired
          ? "REQUIRED compact valid JSON diagram object for visual-topic items and any prompt referencing a diagram; empty string ONLY for pure text mental-arithmetic prior questions"
          : "Compact valid JSON string matching a supported diagram schema (REQUIRED whenever prompt mentions a diagram), or empty string for text-only questions",
      },
      hint: {
        type: Type.STRING,
        description:
          "Optional brief strategy reminder revealed only when teacher taps Show Hint (empty string if none needed)",
      },
    },
    required: ["prompt", "answer", "topicTag", "modality", "visualJson", "hint"],
  };

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: safePrompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          warmupRetrieval: { type: Type.ARRAY, items: itemSchema },
          coreFocus: { type: Type.ARRAY, items: itemSchema },
          stretchReasoning: { type: Type.ARRAY, items: itemSchema },
        },
        required: ["warmupRetrieval", "coreFocus", "stretchReasoning"],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty question bank response.");
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error("Could not parse Gemini JSON response for the spiral question bank.");
  }

  const stamp = Date.now();
  const rejectedBySection: Record<SpiralQuestionSection, number> = {
    warmupRetrieval: 0,
    coreFocus: 0,
    stretchReasoning: 0,
  };

  const normalizeList = (
    raw: unknown,
    section: SpiralQuestionSection,
    idSuffix = ""
  ): SpiralQuestion[] => {
    if (!Array.isArray(raw)) return [];
    const out: SpiralQuestion[] = [];
    const seen = new Set<string>();
    raw.forEach((item, idx) => {
      const rec = item as Record<string, unknown>;
      const qPrompt =
        typeof rec?.prompt === "string"
          ? privacy.deanonymizeText(rec.prompt.trim())
          : "";
      const qAnswer =
        typeof rec?.answer === "string"
          ? privacy.deanonymizeText(rec.answer.trim())
          : "";
      const rawTag =
        typeof rec?.topicTag === "string"
          ? privacy.deanonymizeText(rec.topicTag.trim())
          : "";
      if (!qPrompt) return;
      if (
        containsTeacherBoardLeak(qPrompt, pupilNamesExact) ||
        (qAnswer && isTeacherInstructionAnswer(qAnswer))
      ) {
        return;
      }

      const rawVisual = parseSpiralVisualJson(
        typeof rec?.visualJson === "string"
          ? privacy.deanonymizeText(rec.visualJson)
          : ""
      );
      const { visual, missingRequiredVisual } = ensureVisualForPrompt(
        qPrompt,
        qAnswer,
        rawVisual
      );
      // Reject text-only placeholders whenever a required diagram is missing
      if (missingRequiredVisual || (isDataLesson && section === "coreFocus" && !visual)) {
        rejectedBySection[section] += 1;
        return;
      }

      const rawHint =
        typeof rec?.hint === "string"
          ? privacy.deanonymizeText(rec.hint.trim())
          : "";
      const safeRawHint =
        rawHint && !containsTeacherBoardLeak(rawHint, pupilNamesExact)
          ? rawHint
          : undefined;
      const splitPrompt = splitLeadInStrategyHint(qPrompt, safeRawHint);
      const normKey = splitPrompt.prompt.toLowerCase();
      if (seen.has(normKey)) return;
      seen.add(normKey);

      const rawModality =
        rec?.modality === "visual" || rec?.modality === "hybrid" || rec?.modality === "text"
          ? rec.modality
          : visual
          ? "hybrid"
          : "text";
      const safeModality = visual
        ? rawModality === "text"
          ? "hybrid"
          : rawModality
        : "text";

      out.push({
        id: `aiq-${day}-${section}-${stamp}${idSuffix}-${idx}`,
        prompt: splitPrompt.prompt,
        answer: qAnswer || "Discuss working on board",
        topicTag: verifyTopicTag(qPrompt, rawTag),
        section,
        modality: safeModality,
        ...(visual ? { visual } : {}),
        ...(splitPrompt.hint ? { hint: splitPrompt.hint } : {}),
      });
    });
    return out;
  };

  let newWarmup = normalizeList(parsed.warmupRetrieval, "warmupRetrieval");
  let newCore = normalizeList(parsed.coreFocus, "coreFocus");
  let newStretch = normalizeList(parsed.stretchReasoning, "stretchReasoning");

  // Automatic single targeted re-request if Gemini omitted required diagrams on any items
  const totalRejected =
    rejectedBySection.warmupRetrieval +
    rejectedBySection.coreFocus +
    rejectedBySection.stretchReasoning;
  if (totalRejected > 0) {
    try {
      const repairPrompt = privacy.scrubFinalPrompt(
        `You previously omitted required "visualJson" diagrams on some questions for "${privacy.anonymizeText(
          lesson.title
        )}" (${lesson.targetStrand}, ${yearSummary}).
Generate ONLY the replacement visual questions below — EVERY SINGLE item MUST include a valid, non-empty "visualJson" JSON object matching the prompt:
- warmupRetrieval: ${rejectedBySection.warmupRetrieval} item(s)
- coreFocus: ${rejectedBySection.coreFocus} item(s)
- stretchReasoning: ${rejectedBySection.stretchReasoning} item(s)

${VISUAL_JSON_SCHEMA_GUIDE}
Keep prompts concise (put strategy hints in "hint", NOT "prompt") and avoid duplicating: ${JSON.stringify(
          [...newCore, ...newStretch, ...newWarmup].map((q) => q.prompt).slice(0, 20)
        )}`
      );

      const repairResp = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: repairPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              warmupRetrieval: { type: Type.ARRAY, items: itemSchema },
              coreFocus: { type: Type.ARRAY, items: itemSchema },
              stretchReasoning: { type: Type.ARRAY, items: itemSchema },
            },
            required: ["warmupRetrieval", "coreFocus", "stretchReasoning"],
          },
        },
      });
      const repairText = repairResp.text?.trim();
      if (repairText) {
        const repairParsed = JSON.parse(repairText) as Record<string, unknown>;
        newWarmup = [
          ...newWarmup,
          ...normalizeList(repairParsed.warmupRetrieval, "warmupRetrieval", "-r"),
        ];
        newCore = [
          ...newCore,
          ...normalizeList(repairParsed.coreFocus, "coreFocus", "-r"),
        ];
        newStretch = [
          ...newStretch,
          ...normalizeList(repairParsed.stretchReasoning, "stretchReasoning", "-r"),
        ];
      }
    } catch {
      // Keep the valid verified items already collected
    }
  }

  if (appendMode && existingBank) {
    return {
      warmupRetrieval: [...existingBank.warmupRetrieval, ...newWarmup],
      coreFocus: [...existingBank.coreFocus, ...newCore],
      stretchReasoning: [...existingBank.stretchReasoning, ...newStretch],
      updatedAt: new Date().toISOString(),
      generatedByAI: true,
    };
  }

  return {
    warmupRetrieval: newWarmup,
    coreFocus: newCore,
    stretchReasoning: newStretch,
    updatedAt: new Date().toISOString(),
    generatedByAI: true,
  };
}

export interface RequestTermReportSummaryArgs {
  apiKey?: string;
  groups: SupportGroup[];
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
  termLabel?: string;
}

/**
 * Privacy-enforced Term Report summary generator:
 * Anonymises all pupils across all groups to "Pupil A", "Pupil B", ... before sending
 * ONLY year group, PTM SAS/Stanine, weak CCEA strands, and check-in notes to Gemini,
 * then automatically swaps anonymous labels back to real pupil names before display.
 */
export async function requestTermReportSummaryAI({
  apiKey,
  groups,
  assessments,
  sessionLogs,
  termLabel,
}: RequestTermReportSummaryArgs): Promise<string> {
  const key = resolveApiKey(apiKey);
  const ai = new GoogleGenAI({ apiKey: key });

  const allPupils = groups.flatMap((g) => g.pupils);
  const privacy = createPrivacyContext(allPupils);

  const anonymizedCohort = groups.map((group, groupIdx) => ({
    groupCode: `Group ${groupIdx + 1}`,
    currentFocus: privacy.anonymizeText(group.currentFocus),
    pupils: group.pupils.map((p) =>
      buildAnonymizedPupilDossier(p, group, assessments, sessionLogs, privacy)
    ),
  }));

  const rawPrompt = `You are a Northern Ireland primary school numeracy support specialist writing a concise End-of-Term Impact Summary for a Principal and Board of Governors, aligned with the CCEA Northern Ireland Curriculum (Primary 2–7) and GL Assessment PTM 6–11.

Write 1 clear, professional paragraph (4–6 sentences) summarising termly numeracy progress across the support groups, highlighting key CCEA strand gains, GL PTM SAS/Stanine context, and next-term priorities.
When referencing individual pupils, use ONLY their exact anonymous labels ("Pupil A", "Pupil B", etc.) from the dataset below.
Use British English spelling.

ANONYMISED TERMLY DATA:
${JSON.stringify(
  {
    termLabel: termLabel ? privacy.anonymizeText(termLabel) : "Current Term",
    groups: anonymizedCohort,
  },
  null,
  2
)}`;

  // Pre-flight safety scrub guarantees zero real pupil names leave the browser
  const safePrompt = privacy.scrubFinalPrompt(rawPrompt);

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: safePrompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
        },
        required: ["summary"],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty term report summary.");
  }

  const parsed = JSON.parse(rawText) as { summary?: string };
  const summaryText = parsed.summary?.trim() ?? "";
  return privacy.deanonymizeText(summaryText);
}

export interface RequestWarmUpItemsArgs {
  apiKey?: string;
  group: SupportGroup;
  day: Weekday;
  lesson: LessonPlan;
  existingItems?: WarmUpItem[];
  includeCleanShowMe?: boolean;
  allPupils?: Pupil[];
}

export interface RequestWarmUpItemsResult {
  warmUpItems: WarmUpItem[];
  structuredShowMe?: StructuredShowMePlan;
}

/**
 * On-demand generator for 3–4 fresh, strictly pupil-facing Warm-Up carousel items
 * (and optionally a clean pupil-facing Show-Me Check for older saved lessons)
 * powered by gemini-3.5-flash-lite.
 */
export async function requestWarmUpItemsAI({
  apiKey,
  group,
  day,
  lesson,
  existingItems = [],
  includeCleanShowMe = false,
  allPupils = [],
}: RequestWarmUpItemsArgs): Promise<RequestWarmUpItemsResult> {
  const key = resolveApiKey(apiKey);
  const ai = new GoogleGenAI({ apiKey: key });

  const privacy = createPrivacyContext(group.pupils, allPupils);
  const pupilNamesExact = group.pupils.map((p) => p.name);

  const yearSummary = Array.from(
    new Set(
      group.pupils.map(
        (p) => `${p.yearGroup} (${YEAR_GROUP_META[p.yearGroup].ptmLevel})`
      )
    )
  ).join(", ");

  const existingPrompts = existingItems.map((it) =>
    privacy.anonymizeText(it.prompt)
  );

  const visualTopicRequired = isVisualMathsTopic(
    lesson.targetStrand,
    lesson.recommendedTool,
    lesson.title,
    lesson.niObjective
  );
  const isDataLesson =
    lesson.targetStrand === "Handling Data" ||
    lesson.recommendedTool === "data-visualizer";

  const rawPrompt = `You are a Northern Ireland primary school numeracy specialist writing strictly PUPIL-FACING Promethean whiteboard warm-up prompts aligned with the CCEA Northern Ireland Curriculum (${yearSummary}).

TASK:
Generate exactly 4 varied, punchy, pupil-facing Warm-Up items for this lesson (DO NOT repeat or paraphrase any prompt in existingPromptsToAvoid, and NEVER repeat the exact same diagram dataset or scenario back to back).
${
  includeCleanShowMe
    ? `Also generate 1 clean, strictly pupil-facing Show-Me exit check ("showMe") aligned to the lesson's Show-Me focus.`
    : ""
}

CRITICAL BOARD-SEPARATION RULES:
1. 100% PUPIL-FACING TEXT ONLY:
   - Write short, direct questions pupils can read straight off the board (e.g., "How many pupils chose Apples?", "What number is shown?", "Calculate mentally: 48 ÷ 4 = ?").
   - NEVER include pupil names, "Pupil A/B" labels, differentiation groupings, or teacher directions (NEVER write "Projector shows...", "Hold up mini whiteboards", "on 3-2-1", "Teacher calls...", "Pupils stamp/write/chant...", or "Discuss together").
2. REAL MATHEMATICAL ANSWERS ONLY:
   - Every "answer" MUST be the exact mathematical answer (e.g. "206 (200 + 0 + 6)", "12", "£12", "Quarter to 3 (2:45)").
   - NEVER put a teacher instruction in the answer field.
3. COLLAPSIBLE STRATEGY HINT ("hint"):
   - Put strategy reminders (e.g., "Use the key: 1 apple = 2 pupils." or "Count the hundreds flats, tens rods, and ones cubes separately.") strictly inside "hint" — NEVER inside "prompt".
4. MANDATORY MATCHING VISUALS ("visualJson"):
   ${
     visualTopicRequired
       ? `- THIS IS A VISUAL MATHS LESSON (${lesson.targetStrand} · ${privacy.anonymizeText(lesson.title)}). "visualJson" is REQUIRED (NOT optional!) on ALL 4 warm-up items (and on "showMe")! NEVER return an empty visualJson for a pictogram, bar chart, Venn diagram, tally chart, Base-10, fraction bar, or number line question.`
       : `- Include a compact valid "visualJson" on 2 of the 4 warm-up items whenever a diagram strengthens understanding, and ALWAYS (REQUIRED) if a prompt refers to blocks, a clock, coins, a fraction bar, a measuring jug/ruler/scale, a pictogram, a bar chart, a Venn diagram, a tally chart, or a shape.`
   }
   - ${VISUAL_JSON_SCHEMA_GUIDE}
   - Only use pictogram / bar-chart / venn / tally-chart visuals for Handling Data lessons!
5. UK / NI LOCALISATION & ACCURACY:
   - Use British English and NI/UK units ONLY (£/p, cm, m, g, kg, ml, l). Double-check every calculation!

ANONYMISED LESSON CONTEXT:
${JSON.stringify(
  {
    yearGroups: yearSummary,
    scheduledDay: `${day} (${WEEKDAY_FULL_LABELS[day]})`,
    lessonTitle: privacy.anonymizeText(lesson.title),
    targetStrand: lesson.targetStrand,
    niObjective: privacy.anonymizeText(lesson.niObjective),
    teacherWarmUpNote: privacy.anonymizeText(lesson.warmUp),
    teacherShowMeNote: includeCleanShowMe
      ? privacy.anonymizeText(lesson.showMeCheck)
      : undefined,
    existingPromptsToAvoid: existingPrompts.slice(-20),
  },
  null,
  2
)}`;

  const safePrompt = privacy.scrubFinalPrompt(rawPrompt);

  const warmUpItemSchema = {
    type: Type.OBJECT,
    properties: {
      prompt: { type: Type.STRING },
      answer: { type: Type.STRING },
      visualJson: {
        type: Type.STRING,
        description: visualTopicRequired
          ? "REQUIRED valid non-empty JSON diagram string matching the prompt"
          : "Valid JSON diagram string (REQUIRED whenever prompt mentions a diagram), or empty string for pure mental arithmetic",
      },
      hint: { type: Type.STRING },
    },
    required: ["prompt", "answer", "visualJson", "hint"],
  };

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: safePrompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          warmUpItems: {
            type: Type.ARRAY,
            items: warmUpItemSchema,
          },
          ...(includeCleanShowMe
            ? {
                showMe: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    answer: { type: Type.STRING },
                    topicTag: { type: Type.STRING },
                    visualJson: { type: Type.STRING },
                    workingMethodHint: { type: Type.STRING },
                  },
                  required: [
                    "question",
                    "answer",
                    "topicTag",
                    "visualJson",
                    "workingMethodHint",
                  ],
                },
              }
            : {}),
        },
        required: includeCleanShowMe
          ? ["warmUpItems", "showMe"]
          : ["warmUpItems"],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty Warm-Up response. Please try again.");
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error("Could not parse Gemini JSON response for Warm-Up items.");
  }

  const seen = new Set(existingItems.map((it) => it.prompt.trim().toLowerCase()));
  const stamp = Date.now();
  const warmUpItems: WarmUpItem[] = [];
  let rejectedForMissingVisual = 0;

  const parseWarmUpBatch = (rawBatch: unknown, suffix = "") => {
    if (!Array.isArray(rawBatch)) return;
    rawBatch.forEach((rawItem, idx) => {
      if (!rawItem || typeof rawItem !== "object") return;
      const rec = rawItem as Record<string, unknown>;
      const promptText =
        typeof rec.prompt === "string"
          ? privacy.deanonymizeText(rec.prompt.trim())
          : "";
      const answerText =
        typeof rec.answer === "string"
          ? privacy.deanonymizeText(rec.answer.trim())
          : "";
      if (!promptText || !answerText) return;
      if (
        containsTeacherBoardLeak(promptText, pupilNamesExact) ||
        isTeacherInstructionAnswer(answerText) ||
        containsTeacherBoardLeak(answerText, pupilNamesExact)
      ) {
        return;
      }

      const rawVisual = parseSpiralVisualJson(
        typeof rec.visualJson === "string"
          ? privacy.deanonymizeText(rec.visualJson)
          : ""
      );
      const { visual: resolvedVisual, missingRequiredVisual } = ensureVisualForPrompt(
        promptText,
        answerText,
        rawVisual
      );
      const isDataDiagramType =
        resolvedVisual?.type === "pictogram" ||
        resolvedVisual?.type === "bar-chart" ||
        resolvedVisual?.type === "venn" ||
        resolvedVisual?.type === "tally-chart";
      const safeVisual =
        resolvedVisual && (isDataLesson || !isDataDiagramType)
          ? resolvedVisual
          : undefined;

      if (missingRequiredVisual || (isDataLesson && !safeVisual)) {
        rejectedForMissingVisual += 1;
        return;
      }

      const rawHint =
        typeof rec.hint === "string"
          ? privacy.deanonymizeText(rec.hint.trim())
          : "";
      const safeRawHint =
        rawHint && !containsTeacherBoardLeak(rawHint, pupilNamesExact)
          ? rawHint
          : undefined;
      const splitPrompt = splitLeadInStrategyHint(promptText, safeRawHint);

      const norm = splitPrompt.prompt.toLowerCase();
      if (seen.has(norm)) return;
      seen.add(norm);

      warmUpItems.push({
        id: `wu-fresh-${day.toLowerCase()}-${stamp}${suffix}-${idx}`,
        prompt: splitPrompt.prompt,
        answer: answerText,
        ...(safeVisual ? { visual: safeVisual } : {}),
        ...(splitPrompt.hint ? { hint: splitPrompt.hint } : {}),
      });
    });
  };

  parseWarmUpBatch(parsed.warmUpItems);

  // Automatic single targeted re-request if items were rejected for missing required diagrams
  if (warmUpItems.length < 3 && rejectedForMissingVisual > 0) {
    try {
      const needed = Math.max(1, 4 - warmUpItems.length);
      const repairPrompt = privacy.scrubFinalPrompt(
        `Generate ${needed} replacement pupil-facing Warm-Up card(s) for "${privacy.anonymizeText(
          lesson.title
        )}" (${lesson.targetStrand}, ${yearSummary}).
CRITICAL: EVERY item MUST include a valid, non-empty "visualJson" JSON object matching the prompt. Put any strategy reminder inside "hint", NOT "prompt".
${VISUAL_JSON_SCHEMA_GUIDE}
Avoid duplicating: ${JSON.stringify(warmUpItems.map((it) => it.prompt))}`
      );
      const repairResp = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: repairPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              warmUpItems: {
                type: Type.ARRAY,
                items: warmUpItemSchema,
              },
            },
            required: ["warmUpItems"],
          },
        },
      });
      const repairText = repairResp.text?.trim();
      if (repairText) {
        const repairParsed = JSON.parse(repairText) as Record<string, unknown>;
        parseWarmUpBatch(repairParsed.warmUpItems, "-r");
      }
    } catch {
      // Keep the valid items already parsed
    }
  }

  if (warmUpItems.length === 0) {
    throw new Error(
      "Could not generate clean pupil-facing Warm-Up items. Please try again."
    );
  }

  let structuredShowMe: StructuredShowMePlan | undefined;
  if (includeCleanShowMe && parsed.showMe && typeof parsed.showMe === "object") {
    const sm = parsed.showMe as Record<string, unknown>;
    const qText =
      typeof sm.question === "string"
        ? privacy.deanonymizeText(sm.question.trim())
        : "";
    const aText =
      typeof sm.answer === "string"
        ? privacy.deanonymizeText(sm.answer.trim())
        : "";
    if (
      qText &&
      aText &&
      !containsTeacherBoardLeak(qText, pupilNamesExact) &&
      !isTeacherInstructionAnswer(aText) &&
      !containsTeacherBoardLeak(aText, pupilNamesExact)
    ) {
      const rawVisual = parseSpiralVisualJson(
        typeof sm.visualJson === "string"
          ? privacy.deanonymizeText(sm.visualJson)
          : ""
      );
      const { visual: resolvedVisual, missingRequiredVisual } =
        ensureVisualForPrompt(qText, aText, rawVisual);
      if (!missingRequiredVisual) {
        const rawMethodHint =
          typeof sm.workingMethodHint === "string" && sm.workingMethodHint.trim()
            ? privacy.deanonymizeText(sm.workingMethodHint.trim())
            : undefined;
        const splitShowMe = splitLeadInStrategyHint(qText, rawMethodHint);
        structuredShowMe = {
          question: splitShowMe.prompt,
          answer: aText,
          topicTag: verifyTopicTag(
            qText,
            typeof sm.topicTag === "string"
              ? privacy.deanonymizeText(sm.topicTag.trim())
              : lesson.targetStrand
          ),
          ...(resolvedVisual ? { visual: resolvedVisual } : {}),
          ...(splitShowMe.hint ? { workingMethodHint: splitShowMe.hint } : {}),
        };
      }
    }
  }

  return {
    warmUpItems,
    ...(structuredShowMe ? { structuredShowMe } : {}),
  };
}
