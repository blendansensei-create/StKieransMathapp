import {
  AssessmentType,
  NIStrand,
  PTMAssessmentRecord,
  Pupil,
  StrandScores,
  SupportGroup,
  YEAR_GROUP_META,
  YearGroup,
} from "../types";

export const IPAD_RESULT_LOG_KEY = "stkierans_ipad_result_log_v1";
export const IPAD_LOCKED_SESSION_KEY = "stkierans_ipad_locked_state_v1";
export const IPAD_MODE_ACTIVE_KEY = "stkierans_ipad_mode_active_v1";
export const TEACHER_PIN_STORAGE_KEY = "stkierans_teacher_pin_v1";
export const DEFAULT_TEACHER_PIN = "1234";

export interface IpadSafetyLogEntry {
  id: string;
  code: string; // e.g., CONOR-9/12-20261216
  detailedCode: string; // e.g., CONOR-9/12-20261216-N3M2S2D2
  pupilFirstName: string;
  groupCode: string;
  yearGroup: YearGroup;
  correctCount: number;
  totalQuestions: number;
  dateIso: string; // YYYY-MM-DD
  completedAt: string; // ISO timestamp
  strandCounts: Record<NIStrand, { correct: number; total: number }>;
  strandScores: StrandScores;
  processScores: { Fluency: number; Reasoning: number };
  scaledScore: number;
  secureLevel: number;
}

export function getTeacherPin(): string {
  try {
    const saved = window.localStorage.getItem(TEACHER_PIN_STORAGE_KEY)?.trim();
    if (saved && /^\d{4}$/.test(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_TEACHER_PIN;
}

export function verifyTeacherPin(input: string): boolean {
  return input.trim() === getTeacherPin();
}

export function sanitizeCodeName(name: string): string {
  const firstToken = name.trim().split(/\s+/)[0] ?? "PUPIL";
  const cleaned = firstToken.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return cleaned.slice(0, 14) || "PUPIL";
}

export function formatCompactDate(dateIso: string): string {
  return dateIso.replace(/-/g, "").slice(0, 8);
}

/**
 * Generates both the short human-readable Result Code (e.g. CONOR-9/12-20261216)
 * and the optional detailed strand-preserving code (e.g. CONOR-9/12-20261216-N3M2S2D2).
 */
export function buildIpadResultCodes(params: {
  pupilFirstName: string;
  correctCount: number;
  totalQuestions: number;
  dateIso: string;
  strandCounts: Record<NIStrand, { correct: number; total: number }>;
}): { code: string; detailedCode: string } {
  const cleanName = sanitizeCodeName(params.pupilFirstName);
  const compactDate = formatCompactDate(params.dateIso);
  const shortCode = `${cleanName}-${params.correctCount}/${params.totalQuestions}-${compactDate}`;

  const n = params.strandCounts.Number.correct;
  const m = params.strandCounts.Measures.correct;
  const s = params.strandCounts["Shape & Space"].correct;
  const d = params.strandCounts["Handling Data"].correct;
  const detailedCode = `${shortCode}-N${n}M${m}S${s}D${d}`;

  return { code: shortCode, detailedCode };
}

export function loadIpadSafetyLog(): IpadSafetyLogEntry[] {
  try {
    const raw = window.localStorage.getItem(IPAD_RESULT_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as IpadSafetyLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendIpadSafetyLog(entry: IpadSafetyLogEntry): IpadSafetyLogEntry[] {
  const existing = loadIpadSafetyLog();
  const next = [entry, ...existing.filter((e) => e.id !== entry.id)].slice(0, 100);
  try {
    window.localStorage.setItem(IPAD_RESULT_LOG_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function loadFrozenIpadResult(): IpadSafetyLogEntry | null {
  try {
    const raw = window.localStorage.getItem(IPAD_LOCKED_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as IpadSafetyLogEntry;
    return parsed && typeof parsed.code === "string" ? parsed : null;
  } catch {
    return null;
  }
}

export function saveFrozenIpadResult(entry: IpadSafetyLogEntry | null): void {
  try {
    if (entry) {
      window.localStorage.setItem(IPAD_LOCKED_SESSION_KEY, JSON.stringify(entry));
    } else {
      window.localStorage.removeItem(IPAD_LOCKED_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadIpadModeActive(): boolean {
  try {
    return window.localStorage.getItem(IPAD_MODE_ACTIVE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveIpadModeActive(active: boolean): void {
  try {
    if (active) {
      window.localStorage.setItem(IPAD_MODE_ACTIVE_KEY, "true");
    } else {
      window.localStorage.removeItem(IPAD_MODE_ACTIVE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export interface ParsedIpadCodeRow {
  rowKey: string;
  rawInput: string;
  codeName: string;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  dateIso: string;
  strandCounts?: { N: number; M: number; S: number; D: number };
  matchedPupilId: string | null;
  matchedGroupId: string | null;
  ambiguousCandidateIds: string[];
  error?: string;
}

function normalizeDateToken(token?: string): string {
  if (!token) return new Date().toISOString().slice(0, 10);
  const digits = token.replace(/\D/g, "");
  if (digits.length === 8) {
    // YYYYMMDD
    const yyyy = digits.slice(0, 4);
    const mm = digits.slice(4, 6);
    const dd = digits.slice(6, 8);
    const yNum = Number(yyyy);
    const mNum = Number(mm);
    const dNum = Number(dd);
    if (yNum >= 2020 && yNum <= 2100 && mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  return new Date().toISOString().slice(0, 10);
}

/**
 * Parses pasted or typed iPad Result Codes (one per line or comma/semicolon-separated).
 * Supports:
 *   CONOR-8/10-20261216
 *   AOIFE-9/12-20261216-N3M2S2D2
 *   Rory 7/12 2026-12-16
 *   NIAMH-10/12
 */
export function parseIpadResultCodes(
  rawText: string,
  groups: SupportGroup[]
): ParsedIpadCodeRow[] {
  const lines = rawText
    .split(/[\r\n,;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const allPupils: Array<{ pupil: Pupil; group: SupportGroup }> = groups.flatMap((g) =>
    g.pupils.map((p) => ({ pupil: p, group: g }))
  );

  return lines.map((line, idx) => {
    const rowKey = `ipad-row-${idx}-${line}`;
    // Match NAME - CORRECT/TOTAL (- DATE)? (- N#M#S#D#)?
    const match = line.match(
      /^([A-Za-z][A-Za-z0-9'.\s-]{0,22}?)[-\s]+(\d{1,2})\s*\/\s*(\d{1,2})(?:[-\s]+(\d{4}-?\d{2}-?\d{2}))?(?:[-\s]+N(\d+)M(\d+)S(\d+)D(\d+))?$/i
    );

    if (!match) {
      return {
        rowKey,
        rawInput: line,
        codeName: "",
        correctCount: 0,
        totalQuestions: 0,
        accuracyPct: 0,
        dateIso: new Date().toISOString().slice(0, 10),
        matchedPupilId: null,
        matchedGroupId: null,
        ambiguousCandidateIds: [],
        error: 'Use format like "CONOR-8/10-20261216" or "AOIFE-9/12-20261216".',
      };
    }

    const rawName = match[1].trim();
    const correctCount = Number(match[2]);
    const totalQuestions = Number(match[3]);
    const dateIso = normalizeDateToken(match[4]);

    if (totalQuestions <= 0 || correctCount < 0 || correctCount > totalQuestions) {
      return {
        rowKey,
        rawInput: line,
        codeName: rawName.toUpperCase(),
        correctCount,
        totalQuestions,
        accuracyPct: 0,
        dateIso,
        matchedPupilId: null,
        matchedGroupId: null,
        ambiguousCandidateIds: [],
        error: `Score ${correctCount}/${totalQuestions} is out of range.`,
      };
    }

    const strandCounts =
      match[5] !== undefined
        ? {
            N: Number(match[5]),
            M: Number(match[6]),
            S: Number(match[7]),
            D: Number(match[8]),
          }
        : undefined;

    const cleanTarget = sanitizeCodeName(rawName);
    const exactFirstMatches = allPupils.filter(
      ({ pupil }) => sanitizeCodeName(pupil.name) === cleanTarget
    );
    const partialMatches =
      exactFirstMatches.length > 0
        ? exactFirstMatches
        : allPupils.filter(({ pupil }) =>
            pupil.name.toLowerCase().startsWith(rawName.toLowerCase())
          );

    const matched = partialMatches.length === 1 ? partialMatches[0] : null;
    const accuracyPct = Math.round((correctCount / totalQuestions) * 100);

    return {
      rowKey,
      rawInput: line,
      codeName: rawName.toUpperCase(),
      correctCount,
      totalQuestions,
      accuracyPct,
      dateIso,
      strandCounts,
      matchedPupilId: matched?.pupil.id ?? null,
      matchedGroupId: matched?.group.id ?? null,
      ambiguousCandidateIds:
        partialMatches.length > 1 ? partialMatches.map((m) => m.pupil.id) : [],
    };
  });
}

/**
 * Converts a parsed & pupil-matched iPad Result Code row into a standard PTMAssessmentRecord
 * ready to be saved into the teacher's main class file (`hubState.assessments`).
 */
export function buildAssessmentRecordFromIpadCode(params: {
  row: ParsedIpadCodeRow;
  pupil: Pupil;
  assessmentType: AssessmentType;
  indexOffset?: number;
}): PTMAssessmentRecord {
  const { row, pupil, assessmentType, indexOffset = 0 } = params;
  const meta = YEAR_GROUP_META[pupil.yearGroup];
  const ratio = row.totalQuestions > 0 ? row.correctCount / row.totalQuestions : 0;
  const accuracyPct = Math.round(ratio * 100);

  // Standardised PTM-style indicator aligned with AssessmentTab formula
  const accuracyComponent = (ratio - 0.58) * 34;
  const scaledScore = Math.max(72, Math.min(128, Math.round(98 + accuracyComponent)));

  let strandScores: StrandScores;
  if (row.strandCounts) {
    const perStrand = Math.max(1, Math.round(row.totalQuestions / 4));
    const toPct = (hits: number) =>
      Math.max(0, Math.min(100, Math.round((hits / perStrand) * 100)));
    strandScores = {
      Number: toPct(row.strandCounts.N),
      Measures: toPct(row.strandCounts.M),
      "Shape & Space": toPct(row.strandCounts.S),
      "Handling Data": toPct(row.strandCounts.D),
    };
  } else {
    strandScores = {
      Number: accuracyPct,
      Measures: accuracyPct,
      "Shape & Space": accuracyPct,
      "Handling Data": accuracyPct,
    };
  }

  const missedTopics: string[] = [];
  (Object.entries(strandScores) as Array<[NIStrand, number]>).forEach(
    ([strand, pct]) => {
      if (pct < 67) {
        missedTopics.push(
          `${strand}: Follow-up needed from iPad Check-In (${row.rawInput.trim()})`
        );
      }
    }
  );

  return {
    id: `asm-ipad-${Date.now()}-${indexOffset}`,
    pupilId: pupil.id,
    type: assessmentType,
    date: row.dateIso,
    ptmEquivalent: meta.ptmLevel,
    scaledScore,
    secureLevel: Math.max(
      1,
      Math.min(6, meta.startDifficulty + (accuracyPct >= 80 ? 1 : accuracyPct < 50 ? -1 : 0))
    ),
    correctCount: row.correctCount,
    totalQuestions: row.totalQuestions,
    strandScores,
    processScores: {
      Fluency: accuracyPct,
      Reasoning: Math.max(0, Math.min(100, accuracyPct - (accuracyPct < 75 ? 5 : 0))),
    },
    missedTopics,
  };
}
