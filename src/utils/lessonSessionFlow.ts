import {
  HandsOnSumExample,
  LessonPlan,
  SpiralQuestion,
  SpiralQuestionBank,
  StructuredHandsOnPlan,
  StructuredShowMePlan,
  SupportGroup,
  TOOL_LABELS,
  WarmUpItem,
} from "../types";
import { verifyTopicTag } from "./questionEnhancer";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isHandlingDataLesson(lesson: LessonPlan): boolean {
  if (lesson.targetStrand === "Handling Data") return true;
  if (lesson.recommendedTool === "data-visualizer") return true;
  return /\bpictogram\b|\bbar chart\b|\btally\b|\bvenn\b|\bcarroll\b/i.test(
    lesson.title
  );
}

/**
 * Detects teacher-only classroom directions, projector staging notes, or group pupil names
 * that MUST NEVER appear on the pupil-facing Promethean board.
 */
export function containsTeacherBoardLeak(
  text: string,
  pupilNames: string[] = []
): boolean {
  const clean = text.trim();
  if (!clean) return true;

  const teacherPatterns: RegExp[] = [
    /\bprojector\s+shows\b/i,
    /\bteacher\s+(calls|reads|shows|flashes|models|asks)\b/i,
    /\bhold\s+up\s+(mini\s+)?(white)?boards?\b/i,
    /\bon\s+3\s*[-–]\s*2\s*[-–]\s*1\b/i,
    /\bmini\s+whiteboards?\b/i,
    /\bpupils?\s+(write|stamp|chant|hold\s+up|point|sketch|record|show)\b/i,
    /\bhide\s+the\s+digital\s+display\b/i,
    /\bflash\s+\d+\s+full\b/i,
    /\b5\s*[-–]\s*min(s|ute)?\b/i,
    /\bwhiteboard\s+show-me\s*:/i,
    /\bpupil\s+[a-z]\b/i,
  ];

  if (teacherPatterns.some((rx) => rx.test(clean))) {
    return true;
  }

  for (const rawName of pupilNames) {
    const trimmed = rawName.trim();
    if (!trimmed) continue;
    const firstToken = trimmed.split(/\s+/)[0];
    if (trimmed.length >= 3) {
      const fullRx = new RegExp(`\\b${escapeRegExp(trimmed)}\\b`, "i");
      if (fullRx.test(clean)) return true;
    }
    if (firstToken && firstToken.length >= 3) {
      const firstRx = new RegExp(`\\b${escapeRegExp(firstToken)}\\b`, "i");
      if (firstRx.test(clean)) return true;
    }
  }

  return false;
}

/**
 * Detects non-mathematical placeholder answers (teacher instructions) so the Answer box
 * ALWAYS shows a real mathematical answer.
 */
export function isTeacherInstructionAnswer(answer: string): boolean {
  const clean = answer.trim();
  if (!clean) return true;
  return (
    /\bhold\s+up\b/i.test(clean) ||
    /\b3\s*[-–]\s*2\s*[-–]\s*1\b/i.test(clean) ||
    /\bmini\s+whiteboards?\b/i.test(clean) ||
    /\bdiscuss\s+pupil/i.test(clean) ||
    /\bcheck\s+(every\s+)?pupil/i.test(clean) ||
    /\bverify\s+the\s+mental\s+steps/i.test(clean) ||
    /\bbefore\s+(moving|clearing)\b/i.test(clean)
  );
}

/**
 * Moves redundant strategy lead-in clauses (e.g., "Use the key (1 apple = 2 pupils)."
 * or "Use the pictogram key:" or "Use partitioning to calculate mentally:") out of
 * the visible Warm-Up prompt and into the collapsible `hint` so pupils see only the
 * clean question until the teacher taps "Show Hint".
 */
export function splitLeadInStrategyHint(
  rawPrompt: string,
  existingHint?: string
): { prompt: string; hint?: string } {
  const prompt = rawPrompt.trim();
  const baseHint = existingHint?.trim() || "";

  const leadInPatterns: RegExp[] = [
    /^(Use the (?:pictogram |chart )?key(?:\s*\([^)]*\))?)\s*[.:]\s*(.+)$/i,
    /^(Using the (?:pictogram |chart )?key(?:\s*\([^)]*\))?)\s*[,.:]\s*(.+)$/i,
    /^(Use partitioning to calculate mentally)\s*[:.]\s*(.+)$/i,
    /^(Remember|Hint|Tip)\s*[:\-–]\s*([^?.!]+[.?]?)\s+(.+)$/i,
  ];

  for (const rx of leadInPatterns) {
    const match = prompt.match(rx);
    if (!match) continue;

    let extractedHint = "";
    let remainder = "";
    if (match.length === 4) {
      extractedHint = match[2].trim();
      remainder = match[3].trim();
    } else {
      extractedHint = match[1].trim();
      remainder = match[2].trim();
    }

    if (remainder.length < 6) continue;

    // Capitalise first letter of the cleaned question cleanly
    const cleanPrompt = remainder.charAt(0).toUpperCase() + remainder.slice(1);
    const normalisedExtracted = extractedHint.endsWith(".")
      ? extractedHint
      : `${extractedHint}.`;

    const combinedHint = !baseHint
      ? normalisedExtracted
      : baseHint.toLowerCase().includes(extractedHint.toLowerCase().slice(0, 18))
      ? baseHint
      : `${normalisedExtracted} ${baseHint}`;

    return { prompt: cleanPrompt, hint: combinedHint };
  }

  return { prompt, ...(baseHint ? { hint: baseHint } : {}) };
}

/**
 * Resolves strictly pupil-facing Warm-Up carousel items for the active lesson.
 * - NEVER regex-scrapes numbers out of teacher prose (`lesson.warmUp`).
 * - NEVER dumps raw teacher notes or pupil names onto the pupil board.
 * - Moves redundant strategy lead-ins into the collapsible `hint` (hidden by default).
 * - Returns `[]` for older saved lessons that lack clean structured `warmUpItems`
 *   so the UI shows a calm one-tap "Generate Clean Warm-Ups" card instead.
 */
export function resolveWarmUpItems(
  group: Pick<SupportGroup, "pupils">,
  lesson: LessonPlan
): WarmUpItem[] {
  const pupilNames = group.pupils.map((p) => p.name);
  const dataLesson = isHandlingDataLesson(lesson);

  const isVisualAllowed = (itemVisual?: WarmUpItem["visual"]): boolean => {
    if (!itemVisual) return true;
    const isDataVisual =
      itemVisual.type === "pictogram" || itemVisual.type === "bar-chart";
    return !isDataVisual || dataLesson;
  };

  if (Array.isArray(lesson.warmUpItems) && lesson.warmUpItems.length > 0) {
    const cleanItems = lesson.warmUpItems
      .filter((item) => {
        if (!item || typeof item.prompt !== "string" || typeof item.answer !== "string") {
          return false;
        }
        if (containsTeacherBoardLeak(item.prompt, pupilNames)) return false;
        if (isTeacherInstructionAnswer(item.answer)) return false;
        if (containsTeacherBoardLeak(item.answer, pupilNames)) return false;
        return true;
      })
      .map((item, idx) => {
        const safeRawHint =
          item.hint &&
          item.hint.trim() &&
          !containsTeacherBoardLeak(item.hint, pupilNames)
            ? item.hint.trim()
            : undefined;
        const { prompt, hint } = splitLeadInStrategyHint(item.prompt, safeRawHint);
        return {
          id: item.id || `wu-${lesson.day ?? "day"}-${idx + 1}`,
          prompt,
          answer: item.answer.trim(),
          ...(item.visual && isVisualAllowed(item.visual) ? { visual: item.visual } : {}),
          ...(hint ? { hint } : {}),
        };
      });

    if (cleanItems.length > 0) {
      return cleanItems;
    }
  }

  // Backwards-compatible check: if an AI lesson has a single clean `structuredWarmUp`
  // (no teacher prose, real mathematical answer), surface it cleanly as a 1-item carousel
  if (
    lesson.structuredWarmUp &&
    !containsTeacherBoardLeak(lesson.structuredWarmUp.prompt, pupilNames) &&
    !isTeacherInstructionAnswer(lesson.structuredWarmUp.answer) &&
    !containsTeacherBoardLeak(lesson.structuredWarmUp.answer, pupilNames)
  ) {
    const sw = lesson.structuredWarmUp;
    const hintText =
      sw.revealSteps && sw.revealSteps.length > 0
        ? sw.revealSteps.find((s) => !containsTeacherBoardLeak(s, pupilNames))
        : undefined;
    const { prompt, hint } = splitLeadInStrategyHint(sw.prompt, hintText);
    return [
      {
        id: `wu-structured-${lesson.day ?? "day"}-1`,
        prompt,
        answer: sw.answer.trim(),
        ...(sw.visual && isVisualAllowed(sw.visual) ? { visual: sw.visual } : {}),
        ...(hint ? { hint } : {}),
      },
    ];
  }

  // Older saved lesson lacking structured pupil-facing warm-ups -> return empty array
  // so InteractiveWarmUpStage displays the compact "Generate Clean Warm-Ups" card.
  return [];
}

/**
 * Cleans the pupil-facing Hands-On banner text by stripping teacher timing tags
 * (e.g., "15-min", "10 min") while keeping all task details intact.
 */
export function sanitiseHandsOnForBoard(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^\s*\d+\s*[-–]?\s*min(?:ute)?s?\s*[:\-–]?\s*/i, "")
    .replace(/\(\s*\d+\s*[-–]?\s*min(?:ute)?s?\s*\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return cleaned;
}

/**
 * Extracts explicit arithmetic sum examples (e.g., "85 + 25", "94 + 18", "86 + 24")
 * from a Hands-On activity description so interactive visualisers can pre-load the
 * first example and show one-tap switching chips for each sum.
 */
export function extractHandsOnSumExamples(text: string): HandsOnSumExample[] {
  if (!text) return [];
  const results: HandsOnSumExample[] = [];
  const seen = new Set<string>();
  const rx = /\b(\d{1,3})\s*([+\-−])\s*(\d{1,3})\b/g;
  let match: RegExpExecArray | null;

  while ((match = rx.exec(text)) !== null) {
    const a = Number(match[1]);
    const op: "+" | "-" = match[2] === "+" ? "+" : "-";
    const b = Number(match[3]);
    if (Number.isNaN(a) || Number.isNaN(b) || b === 0) continue;
    if (op === "-" && a < b) continue;

    const label = op === "+" ? `${a} + ${b}` : `${a} − ${b}`;
    if (seen.has(label)) continue;
    seen.add(label);

    if (op === "+") {
      const whole = a + b;
      let jumps: number[];
      if (a < 100 && whole > 100) {
        const toHundred = 100 - a;
        const remainder = b - toHundred;
        jumps = remainder > 0 ? [toHundred, remainder] : [toHundred];
      } else if (a < 10 && whole > 10) {
        const toTen = 10 - a;
        const remainder = b - toTen;
        jumps = remainder > 0 ? [toTen, remainder] : [toTen];
      } else if (a % 10 !== 0 && Math.floor(a / 10) !== Math.floor(whole / 10) && b > 10 - (a % 10)) {
        const toNextTen = 10 - (a % 10);
        jumps = [toNextTen, b - toNextTen];
      } else {
        jumps = [b];
      }
      results.push({
        label,
        operation: "+",
        partA: a,
        partB: b,
        whole,
        startVal: a,
        jumps,
      });
    } else {
      const diff = a - b;
      let jumps: number[];
      if (a > 100 && diff < 100) {
        const backToHundred = a - 100;
        const remainder = b - backToHundred;
        jumps = remainder > 0 ? [-backToHundred, -remainder] : [-backToHundred];
      } else if (a > 10 && diff < 10) {
        const backToTen = a - 10;
        const remainder = b - backToTen;
        jumps = remainder > 0 ? [-backToTen, -remainder] : [-backToTen];
      } else {
        jumps = [-b];
      }
      results.push({
        label,
        operation: "-",
        partA: diff,
        partB: b,
        whole: a,
        startVal: a,
        jumps,
      });
    }
  }

  return results;
}

/**
 * Resolves the pupil-facing Hands-On Activity plan strictly synced to `lesson.handsOnActivity`.
 * Strips timing labels (like "15-min") and omits teacher-only prompts from the pupil board
 * (full teacher cues remain in the Lesson Notes drawer).
 */
export function resolveHandsOnPlan(lesson: LessonPlan): StructuredHandsOnPlan {
  const toolName = TOOL_LABELS[lesson.recommendedTool];
  const rawInstructions = lesson.handsOnActivity.trim()
    ? lesson.handsOnActivity
    : lesson.structuredHandsOn?.instructions ?? "";

  return {
    instructions: sanitiseHandsOnForBoard(rawInstructions),
    preloadCaption: toolName,
  };
}

export interface ResolvedShowMeResult {
  question: SpiralQuestion | null;
  hasCleanStructuredShowMe: boolean;
}

/**
 * Resolves a strictly pupil-facing Whiteboard Show-Me Check question.
 * - Uses `lesson.structuredShowMe` ONLY when both prompt and answer are genuinely
 *   pupil-facing and mathematically concrete (never teacher directions).
 * - NEVER dumps raw `lesson.showMeCheck` prose or "Hold up mini whiteboards on 3-2-1..."
 *   into the question or Answer box.
 */
export function resolveShowMeQuestion(
  group: Pick<SupportGroup, "id" | "name" | "pupils">,
  lesson: LessonPlan,
  resolvedBank: SpiralQuestionBank | null
): ResolvedShowMeResult {
  const pupilNames = group.pupils.map((p) => p.name);
  const daySlug = (lesson.day ?? "day").toLowerCase();
  const id = `sq-showme-${group.id}-${daySlug}`;

  if (lesson.structuredShowMe && lesson.structuredShowMe.question.trim()) {
    const sm: StructuredShowMePlan = lesson.structuredShowMe;
    const qClean = sm.question.trim();
    const aClean = sm.answer.trim();
    if (
      !containsTeacherBoardLeak(qClean, pupilNames) &&
      !isTeacherInstructionAnswer(aClean) &&
      !containsTeacherBoardLeak(aClean, pupilNames)
    ) {
      return {
        hasCleanStructuredShowMe: true,
        question: {
          id,
          prompt: qClean,
          answer: aClean,
          topicTag: verifyTopicTag(qClean, sm.topicTag ?? lesson.targetStrand),
          section: "coreFocus",
          modality: sm.visual ? "hybrid" : "text",
          ...(sm.visual ? { visual: sm.visual } : {}),
        },
      };
    }
  }

  // Older saved lesson lacking a clean structuredShowMe:
  // Fall back ONLY to a clean, pupil-facing question from the day's verified topic bank
  // (never raw `lesson.showMeCheck` prose) and mark `hasCleanStructuredShowMe: false`
  // so the teacher sees a one-tap option to generate a clean Show-Me question if desired.
  const bankCandidates = [
    ...(resolvedBank?.stretchReasoning ?? []),
    ...(resolvedBank?.coreFocus ?? []),
  ].filter(
    (q) =>
      !containsTeacherBoardLeak(q.prompt, pupilNames) &&
      !isTeacherInstructionAnswer(q.answer) &&
      !containsTeacherBoardLeak(q.answer, pupilNames)
  );

  const fallback = bankCandidates[0] ?? null;
  if (fallback) {
    return {
      hasCleanStructuredShowMe: false,
      question: {
        ...fallback,
        id,
        section: "coreFocus",
      },
    };
  }

  return {
    hasCleanStructuredShowMe: false,
    question: null,
  };
}
