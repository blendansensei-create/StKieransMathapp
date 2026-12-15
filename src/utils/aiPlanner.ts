import { GoogleGenAI, Type } from "@google/genai";
import {
  LessonPlan,
  LessonStatus,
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
  SupportGroup,
  WEEKDAY_FULL_LABELS,
  Weekday,
  YEAR_GROUP_META,
} from "../types";
import { getAssessmentAccuracyPct, getPupilAssessments } from "./analytics";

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
];

function sanitizeStatus(value: unknown): LessonStatus {
  return VALID_STATUSES.includes(value as LessonStatus)
    ? (value as LessonStatus)
    : "Consolidate";
}

function sanitizeStrand(value: unknown): NIStrand {
  return VALID_STRANDS.includes(value as NIStrand) ? (value as NIStrand) : "Number";
}

function sanitizeTool(value: unknown): ManipulativeTool {
  return VALID_TOOLS.includes(value as ManipulativeTool)
    ? (value as ManipulativeTool)
    : "ten-frames";
}

function buildPupilDossier(
  pupil: Pupil,
  group: SupportGroup,
  assessments: PTMAssessmentRecord[],
  sessionLogs: SessionLogEntry[]
) {
  const history = getPupilAssessments(pupil.id, assessments);
  const baseline = history.find((a) => a.type === "Baseline") ?? history[0] ?? null;
  const latest = history[history.length - 1] ?? null;

  const recentLogs = sessionLogs
    .filter((l) => l.groupId === group.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)
    .map((l) => {
      const pl = l.pupilLogs.find((x) => x.pupilId === pupil.id);
      if (!pl) return null;
      return {
        date: l.date,
        day: l.sessionDay ?? null,
        lessonTitle: l.lessonTitle,
        attendance: pl.attendance,
        effort: pl.effort,
        understanding: pl.understanding,
        chips: pl.chips,
        teacherNote: pl.note,
      };
    })
    .filter(Boolean);

  return {
    pupilName: pupil.name,
    yearGroup: pupil.yearGroup,
    ptmLevel: YEAR_GROUP_META[pupil.yearGroup].ptmLevel,
    keyStage: YEAR_GROUP_META[pupil.yearGroup].keyStage,
    glAssessmentPtmBaseline: pupil.glPtmBaseline
      ? {
          assessmentWindow: pupil.glPtmBaseline.assessmentWindow,
          sas: pupil.glPtmBaseline.sas,
          stanine: pupil.glPtmBaseline.stanine,
          priorityWeakCceaStrands: pupil.glPtmBaseline.weakStrands,
          diagnosticNotes: pupil.glPtmBaseline.notes,
        }
      : null,
    adaptiveCheckInHistory: {
      totalCheckIns: history.length,
      baselineAccuracyPct: baseline ? getAssessmentAccuracyPct(baseline) : null,
      latestAccuracyPct: latest ? getAssessmentAccuracyPct(latest) : null,
      latestCorrectOutOf12: latest ? `${latest.correctCount}/${latest.totalQuestions}` : null,
      latestStrandScoresPct: latest?.strandScores ?? null,
      latestProcessScoresPct: latest?.processScores ?? null,
      recentErrorPatterns: history
        .slice(-2)
        .flatMap((h) => h.missedTopics ?? []),
    },
    recentTeacherLogs: recentLogs,
    teacherProfileNote: pupil.profileNote || null,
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
  triggerSource,
}: RequestWeeklyLessonsArgs): Promise<Partial<Record<Weekday, LessonPlan>>> {
  const key = resolveApiKey(apiKey);
  const ai = new GoogleGenAI({ apiKey: key });

  const allScheduledDays = SCHEDULE_DAYS[group.schedule];
  const daysToGenerate: Weekday[] =
    targetDays.length > 0 ? targetDays : allScheduledDays;

  const pupilsDossier = group.pupils.map((p) =>
    buildPupilDossier(p, group, assessments, sessionLogs)
  );

  // Include any already-planned earlier days in the week so remaining days progress seamlessly
  const earlierDaysContext = allScheduledDays
    .filter((d) => !daysToGenerate.includes(d))
    .map((d) => {
      const existing = group.weeklyLessons?.[d];
      return existing
        ? {
            day: d,
            title: existing.title,
            targetStrand: existing.targetStrand,
            status: existing.status,
          }
        : null;
    })
    .filter(Boolean);

  const latestLogContext = latestLog
    ? {
        date: latestLog.date,
        sessionDay: latestLog.sessionDay ?? null,
        lessonTaught: latestLog.lessonTitle,
        pupilEntries: latestLog.pupilLogs.map((pl) => ({
          pupilName:
            group.pupils.find((p) => p.id === pl.pupilId)?.name ?? "Pupil",
          attendance: pl.attendance,
          effort: pl.effort,
          understanding: pl.understanding,
          chips: pl.chips,
          teacherNote: pl.note,
        })),
      }
    : null;

  const latestAssessmentContext = latestAssessment
    ? {
        pupilName:
          group.pupils.find((p) => p.id === latestAssessment.pupilId)?.name ??
          "Pupil",
        type: latestAssessment.type,
        date: latestAssessment.date,
        accuracyPct: getAssessmentAccuracyPct(latestAssessment),
        correctCount: `${latestAssessment.correctCount}/${latestAssessment.totalQuestions}`,
        strandScores: latestAssessment.strandScores,
        processScores: latestAssessment.processScores,
        missedTopics: latestAssessment.missedTopics ?? [],
      }
    : null;

  const pupilNamesExact = group.pupils.map((p) => p.name);

  const prompt = `You are an expert Northern Ireland primary school numeracy support specialist at St Kieran's Primary School, aligned with the CCEA Northern Ireland Curriculum (Mathematics & Numeracy, Primary 2–Primary 7) and GL Assessment Progress Test in Maths (PTM 6–11).

TASK:
Generate a DISTINCT, PROGRESSIVELY SEQUENCED set of 25-minute 3-part practical maths support lessons — ONE separate lesson for EACH requested weekday below:
Requested days to generate (in exact chronological order): ${daysToGenerate
    .map((d) => `${d} (${WEEKDAY_FULL_LABELS[d]})`)
    .join(", ")}

CRITICAL REQUIREMENTS:
1. DISTINCT WEEKLY PROGRESSION (NO REPEATED STATIC PLANS):
   - Every requested day MUST have a unique title, distinct progression step, and purposeful sequence building across the week (e.g., Concrete Anchor -> Visual Bridging -> Guided Representation -> Applied £/p or Metric Reasoning -> Cumulative Check), respecting the group's ${SCHEDULE_LABELS[group.schedule]} rhythm (${allScheduledDays.join(", ")}).
   - If triggered by a Teacher Log or PTM Check-in, explicitly adapt these upcoming days to what just happened in the classroom (e.g., scaffold pupils who scored 1/3 Understanding or reversed digits; stretch pupils who scored 3/3).
2. INDIVIDUAL PUPIL DIFFERENTIATION ON EVERY SINGLE DAY:
   - Every pupil in this group (${pupilNamesExact.join(", ")}) MUST be explicitly named inside EACH day's lesson plan (woven into warmUp, handsOnActivity, showMeCheck, and focusReminder) AND included as an entry in that day's "pupilDifferentiation" array.
   - Tailor each pupil's scaffold, targetNumbers, and manipulative directly to their GL Assessment PTM Baseline (SAS, Stanine, weak CCEA strands, diagnostic notes), their 12-question adaptive check-in error patterns, and their Teacher Log observations.
3. LOCALISATION & CLASSROOM REALISM:
   - Use British English spelling and Northern Ireland / UK units ONLY: Primary 2–7, £ and p (UK coins/notes), cm, m, g, kg, ml, l, analogue/digital clocks.
   - 3-part structure: 5-min Warm-Up, 15-min Hands-On Practical Activity (using whiteboards, counters, ten-frames, Base-10 Dienes blocks, 100-squares, play UK coins), 5-min Whiteboard Show-Me Check.
   - Choose recommendedTool strictly from: "hundred-square", "ten-frames", "base-10", "part-whole-number-line".
   - Choose status strictly from: "Consolidate", "Repeat with Scaffolding", "Advance".
   - Choose targetStrand strictly from: "Number", "Measures", "Shape & Space", "Handling Data".

GROUP & PUPIL DATA:
${JSON.stringify(
  {
    triggerSource,
    groupName: group.name,
    weeklySchedule: group.schedule,
    allScheduledDays,
    timeSlot: group.timeSlot,
    currentNumeracyFocus: group.currentFocus,
    earlierWeekLessonsAlreadyScheduled: earlierDaysContext,
    latestTeacherLogSubmitted: latestLogContext,
    latestAdaptiveCheckInCompleted: latestAssessmentContext,
    pupilsDossier,
  },
  null,
  2
)}`;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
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
                recommendedTool: {
                  type: Type.STRING,
                  description:
                    "hundred-square, ten-frames, base-10, or part-whole-number-line",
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
              },
              required: [
                "day",
                "title",
                "status",
                "statusReason",
                "niObjective",
                "targetStrand",
                "recommendedTool",
                "focusReminder",
                "warmUp",
                "handsOnActivity",
                "showMeCheck",
                "pupilDifferentiation",
                "resourcesNeeded",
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
    // Match by explicit day string first, falling back to positional index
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

    const normalizedDiff: PupilDifferentiationItem[] = group.pupils.map((p) => {
      const found = rawDiff.find(
        (item: Record<string, unknown>) =>
          typeof item?.pupilName === "string" &&
          item.pupilName.toLowerCase().includes(p.name.split(" ")[0].toLowerCase())
      ) as Record<string, unknown> | undefined;

      return {
        pupilName: p.name,
        scaffold:
          typeof found?.scaffold === "string" && found.scaffold.trim()
            ? found.scaffold.trim()
            : `Targeted concrete prompt for ${p.name} aligned to ${p.glPtmBaseline?.weakStrands[0] ?? group.currentFocus}.`,
        targetNumbers:
          typeof found?.targetNumbers === "string" && found.targetNumbers.trim()
            ? found.targetNumbers.trim()
            : "Year-group target range",
        manipulative:
          typeof found?.manipulative === "string" && found.manipulative.trim()
            ? found.manipulative.trim()
            : "Desk manipulative & mini whiteboard",
      };
    });

    const resources = Array.isArray(matched.resourcesNeeded)
      ? matched.resourcesNeeded
          .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
          .slice(0, 6)
      : ["Mini whiteboards & pens", "Counters / Base-10 blocks"];

    result[day] = {
      day,
      title:
        typeof matched.title === "string" && matched.title.trim()
          ? matched.title.trim()
          : `${WEEKDAY_FULL_LABELS[day]}: ${group.currentFocus}`,
      status: sanitizeStatus(matched.status),
      statusReason:
        typeof matched.statusReason === "string" && matched.statusReason.trim()
          ? matched.statusReason.trim()
          : `Adapted for ${WEEKDAY_FULL_LABELS[day]} via ${triggerSource}.`,
      niObjective:
        typeof matched.niObjective === "string" && matched.niObjective.trim()
          ? matched.niObjective.trim()
          : `CCEA NI Curriculum Mathematics & Numeracy: ${group.currentFocus}`,
      targetStrand: sanitizeStrand(matched.targetStrand),
      recommendedTool: sanitizeTool(matched.recommendedTool),
      focusReminder:
        typeof matched.focusReminder === "string" && matched.focusReminder.trim()
          ? matched.focusReminder.trim()
          : `Focus on differentiated prompts for ${pupilNamesExact.join(", ")}.`,
      warmUp:
        typeof matched.warmUp === "string" && matched.warmUp.trim()
          ? matched.warmUp.trim()
          : "5-min rapid retrieval warm-up on mini whiteboards.",
      handsOnActivity:
        typeof matched.handsOnActivity === "string" && matched.handsOnActivity.trim()
          ? matched.handsOnActivity.trim()
          : "15-min concrete manipulative modelling with partner talk.",
      showMeCheck:
        typeof matched.showMeCheck === "string" && matched.showMeCheck.trim()
          ? matched.showMeCheck.trim()
          : "5-min Whiteboard Show-Me check on 3-2-1.",
      pupilDifferentiation: normalizedDiff,
      resourcesNeeded: resources,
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
}

export async function requestPupilSnapshotAI({
  apiKey,
  pupil,
  group,
  assessments,
  sessionLogs,
}: RequestPupilSnapshotArgs): Promise<PupilSnapshot> {
  const key = resolveApiKey(apiKey);
  const ai = new GoogleGenAI({ apiKey: key });

  const dossier = buildPupilDossier(pupil, group, assessments, sessionLogs);

  const prompt = `You are a Northern Ireland primary numeracy support specialist at St Kieran's Primary School.
Synthesize this individual pupil's formal GL Assessment PTM Baseline (SAS/Stanine/weak strands), 12-question adaptive check-in accuracy & error trends, and recent Teacher Log observations into a crisp pre-lesson reminder card so their teacher can recall their exact needs in 10 seconds before a lesson.

Use British English and Northern Ireland curriculum terminology (Primary 2–7, PTM 6–11, CCEA strands, £/p, cm/m/g/kg/ml/l).
Return strict JSON with:
- narrative: 3–4 clear, practical sentences synthesizing PTM baseline, check-in trends, and classroom observations.
- currentStrength: One punchy bullet sentence naming their clearest current strength.
- keyStickingPoint: One punchy bullet sentence naming their exact current sticking point or error pattern.
- nextSessionFocus: One actionable bullet sentence naming the exact concrete scaffold or prompt for the very next session.

PUPIL DATA:
${JSON.stringify(dossier, null, 2)}`;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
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

  return {
    narrative: parsed.narrative?.trim() || "Pupil snapshot generated.",
    currentStrength: parsed.currentStrength?.trim() || "Engages well with concrete tools.",
    keyStickingPoint: parsed.keyStickingPoint?.trim() || "Consolidating core fluency.",
    nextSessionFocus: parsed.nextSessionFocus?.trim() || "Scaffold concrete-to-abstract bridge.",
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
}: RequestLessonQuestionBankArgs): Promise<SpiralQuestionBank> {
  const key = resolveApiKey(apiKey);
  const ai = new GoogleGenAI({ apiKey: key });

  const priorLogsContext = sessionLogs
    .filter((l) => l.groupId === group.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)
    .map((l) => ({
      date: l.date,
      day: l.sessionDay ?? null,
      lessonTitle: l.lessonTitle,
      notes: l.pupilLogs
        .map((pl) => pl.note)
        .filter((n) => n && n.trim().length > 0)
        .slice(0, 3),
    }));

  const earlierWeekTopics = SCHEDULE_DAYS[group.schedule]
    .filter((d) => d !== day)
    .map((d) => {
      const l = group.weeklyLessons?.[d];
      return l ? `${d}: ${l.title} (${l.targetStrand})` : null;
    })
    .filter(Boolean);

  const yearSummary = Array.from(
    new Set(
      group.pupils.map(
        (p) => `${p.yearGroup} (${YEAR_GROUP_META[p.yearGroup].ptmLevel})`
      )
    )
  ).join(", ");

  const weakStrandsSummary = Array.from(
    new Set(
      group.pupils.flatMap((p) => p.glPtmBaseline?.weakStrands ?? [])
    )
  );

  const recentMissedTopics = assessments
    .filter((a) => group.pupils.some((p) => p.id === a.pupilId))
    .slice(-4)
    .flatMap((a) => a.missedTopics ?? [])
    .slice(0, 6);

  const existingPrompts = existingBank
    ? [
        ...existingBank.warmupRetrieval,
        ...existingBank.coreFocus,
        ...existingBank.stretchReasoning,
      ].map((q) => q.prompt)
    : [];

  const countsInstruction = appendMode
    ? `Generate FRESH ADDITIONAL questions to append (DO NOT repeat or closely paraphrase any prompt in existingPrompts):
- warmupRetrieval: exactly 4 fresh prior-topic retrieval questions
- coreFocus: exactly 4 fresh core lesson focus questions
- stretchReasoning: exactly 3 fresh stretch & reasoning word/application problems`
    : `Generate a complete 23-question spiral practice bank:
- warmupRetrieval: exactly 9 questions drawing on previously covered topics from priorTeacherLogs, earlierWeekTopics, and weakStrandsSummary to build long-term retention
- coreFocus: exactly 9 questions directly practising today's exact lesson objective and hands-on focus
- stretchReasoning: exactly 5 rich word, reasoning, or "spot the mistake" application problems`;

  const prompt = `You are a Northern Ireland primary school numeracy specialist at St Kieran's Primary School creating classroom whiteboard/projector practice questions aligned with the CCEA Northern Ireland Curriculum (${yearSummary}).

${countsInstruction}

STRICT RULES:
- Use British English spelling and Northern Ireland / UK units ONLY: pounds and pence (£ / p), cm, m, g, kg, ml, l, analogue/digital clocks, Primary 2–7 context.
- Every question must have a crisp, clear classroom-ready "prompt" (readable on a whiteboard/projector), an accurate concise "answer", and a short 2–4 word "topicTag" (e.g., "Prior: Bonds to 10", "Core: Bridging 10", "UK Coins £/p").
- Double-check all arithmetic so every single answer is 100% mathematically correct.

LESSON & GROUP CONTEXT:
${JSON.stringify(
  {
    groupName: group.name,
    yearGroups: yearSummary,
    scheduledDay: `${day} (${WEEKDAY_FULL_LABELS[day]})`,
    currentNumeracyFocus: group.currentFocus,
    lessonTitle: lesson.title,
    targetStrand: lesson.targetStrand,
    niObjective: lesson.niObjective,
    warmUpPlan: lesson.warmUp,
    handsOnPlan: lesson.handsOnActivity,
    priorityWeakStrands: weakStrandsSummary,
    recentCheckInMissedTopics: recentMissedTopics,
    earlierWeekTopics,
    priorTeacherLogs: priorLogsContext,
    existingPromptsToAvoid: appendMode ? existingPrompts.slice(-30) : [],
  },
  null,
  2
)}`;

  const itemSchema = {
    type: Type.OBJECT,
    properties: {
      prompt: { type: Type.STRING },
      answer: { type: Type.STRING },
      topicTag: { type: Type.STRING },
    },
    required: ["prompt", "answer", "topicTag"],
  };

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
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
  const normalizeList = (
    raw: unknown,
    section: SpiralQuestionSection
  ): SpiralQuestion[] => {
    if (!Array.isArray(raw)) return [];
    const out: SpiralQuestion[] = [];
    raw.forEach((item, idx) => {
      const rec = item as Record<string, unknown>;
      const qPrompt = typeof rec?.prompt === "string" ? rec.prompt.trim() : "";
      const qAnswer = typeof rec?.answer === "string" ? rec.answer.trim() : "";
      const qTag = typeof rec?.topicTag === "string" ? rec.topicTag.trim() : "";
      if (!qPrompt) return;
      out.push({
        id: `aiq-${day}-${section}-${stamp}-${idx}`,
        prompt: qPrompt,
        answer: qAnswer || "Discuss working on board",
        ...(qTag ? { topicTag: qTag } : {}),
        section,
      });
    });
    return out;
  };

  const newWarmup = normalizeList(parsed.warmupRetrieval, "warmupRetrieval");
  const newCore = normalizeList(parsed.coreFocus, "coreFocus");
  const newStretch = normalizeList(parsed.stretchReasoning, "stretchReasoning");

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
