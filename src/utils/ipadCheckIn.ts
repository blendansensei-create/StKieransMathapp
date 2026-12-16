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
  code: string; // Single-line Result Code: e.g. CALLUM-R-8/12-P4M-N2M2S2D2
  detailedCode: string; // Alias matching code for backwards compatibility
  joinCode?: string; // e.g. CALLUM-R-P4M
  pupilFirstName: string; // Display name e.g. "Callum R."
  groupCode: string; // e.g. "P4M"
  yearGroup: YearGroup;
  assessmentType?: AssessmentType;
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

export interface ParsedJoinCode {
  joinCode: string; // e.g. "CALLUM-R-P4M"
  nameToken: string; // e.g. "CALLUM-R" or "CONOR"
  firstName: string; // e.g. "Callum"
  lastInitial: string | null; // e.g. "R"
  displayName: string; // e.g. "Callum R."
  yearGroup: YearGroup;
  assessmentType: AssessmentType;
  periodTag: string; // e.g. "P4M" or "P4B"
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

export function sanitizeAlphaToken(token: string, maxLen = 14): string {
  return token.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, maxLen);
}

function toTitleCase(word: string): string {
  if (!word) return "";
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Extracts first name and surname token from a pupil's stored name (e.g. "Callum R." or "Callum Reid").
 */
export function splitPupilNameParts(fullName: string): {
  firstNameClean: string;
  lastTokenClean: string;
  lastInitial: string | null;
} {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .map((p) => p.replace(/[^A-Za-z0-9]/g, ""))
    .filter(Boolean);

  const firstNameClean = (parts[0] ?? "PUPIL").toUpperCase().slice(0, 14);
  const lastTokenClean = parts.length > 1 ? parts[parts.length - 1].toUpperCase() : "";
  const lastInitial = lastTokenClean ? lastTokenClean.charAt(0) : null;
  return { firstNameClean, lastTokenClean, lastInitial };
}

/**
 * Builds a unique short Pupil Join Code for every pupil in a group using
 * First Name + Last Initial + Year Group + Period (B=Baseline, M=Monthly),
 * e.g. "CALLUM-R-P4M", "AOIFE-D-P4M".
 * Automatically disambiguates with 2-letter surname prefix if two pupils in the
 * same group share both first name and last initial.
 */
export function buildGroupJoinCodes(
  pupils: Pupil[],
  assessmentType: AssessmentType
): Array<{ pupil: Pupil; joinCode: string }> {
  const periodChar = assessmentType === "Baseline" ? "B" : "M";

  // Detect any collisions on firstName + 1-letter lastInitial within the group
  const baseKeyCounts = new Map<string, number>();
  pupils.forEach((p) => {
    const { firstNameClean, lastInitial } = splitPupilNameParts(p.name);
    const key = `${firstNameClean}-${lastInitial ?? ""}-${p.yearGroup}${periodChar}`;
    baseKeyCounts.set(key, (baseKeyCounts.get(key) ?? 0) + 1);
  });

  const usedCodes = new Set<string>();

  return pupils.map((p) => {
    const { firstNameClean, lastTokenClean, lastInitial } = splitPupilNameParts(p.name);
    const periodTag = `${p.yearGroup}${periodChar}`;
    const baseKey = `${firstNameClean}-${lastInitial ?? ""}-${periodTag}`;
    const hasCollision = (baseKeyCounts.get(baseKey) ?? 0) > 1;

    let initialPart = lastInitial ?? "";
    if (hasCollision && lastTokenClean.length >= 2) {
      initialPart = lastTokenClean.slice(0, 2);
    }

    let joinCode = initialPart
      ? `${firstNameClean}-${initialPart}-${periodTag}`
      : `${firstNameClean}-${periodTag}`;

    // Final guarantee of uniqueness even if identical initials exist
    if (usedCodes.has(joinCode)) {
      let suffix = 2;
      while (
        usedCodes.has(
          initialPart
            ? `${firstNameClean}-${initialPart}${suffix}-${periodTag}`
            : `${firstNameClean}${suffix}-${periodTag}`
        )
      ) {
        suffix += 1;
      }
      joinCode = initialPart
        ? `${firstNameClean}-${initialPart}${suffix}-${periodTag}`
        : `${firstNameClean}${suffix}-${periodTag}`;
    }

    usedCodes.add(joinCode);
    return { pupil: p, joinCode };
  });
}

/**
 * Parses a Pupil Join Code entered on a classroom iPad (e.g. "CALLUM-R-P4M", "AOIFE-D-P4B")
 * directly without needing any class roster on the public pupil screen.
 */
export function parsePupilJoinCode(rawInput: string): ParsedJoinCode | null {
  const trimmed = rawInput.trim().toUpperCase().replace(/[._]/g, " ");
  if (!trimmed) return null;

  // Match FIRSTNAME - LASTINITIAL(1-2 chars + optional digit) - P[2-7][BM]
  const withInitial = trimmed.match(
    /^([A-Z]{2,16})[-\s]+([A-Z]{1,2}\d?)[-\s]+(P[2-7])([BM])$/
  );
  if (withInitial) {
    const firstRaw = withInitial[1];
    const lastInitRaw = withInitial[2];
    const yearGroup = withInitial[3] as YearGroup;
    const periodChar = withInitial[4];
    const assessmentType: AssessmentType =
      periodChar === "B" ? "Baseline" : "Monthly";
    const periodTag = `${yearGroup}${periodChar}`;
    const nameToken = `${firstRaw}-${lastInitRaw}`;
    const firstName = toTitleCase(firstRaw);
    const displayInitial = lastInitRaw.replace(/\d+$/, "");
    const displayName = `${firstName} ${displayInitial}.`;

    return {
      joinCode: `${nameToken}-${periodTag}`,
      nameToken,
      firstName,
      lastInitial: displayInitial,
      displayName,
      yearGroup,
      assessmentType,
      periodTag,
    };
  }

  // Fallback for single-word names without last initial: e.g. CONOR-P4M
  const withoutInitial = trimmed.match(/^([A-Z]{2,16})[-\s]+(P[2-7])([BM])$/);
  if (withoutInitial) {
    const firstRaw = withoutInitial[1];
    const yearGroup = withoutInitial[2] as YearGroup;
    const periodChar = withoutInitial[3];
    const assessmentType: AssessmentType =
      periodChar === "B" ? "Baseline" : "Monthly";
    const periodTag = `${yearGroup}${periodChar}`;
    const firstName = toTitleCase(firstRaw);

    return {
      joinCode: `${firstRaw}-${periodTag}`,
      nameToken: firstRaw,
      firstName,
      lastInitial: null,
      displayName: firstName,
      yearGroup,
      assessmentType,
      periodTag,
    };
  }

  return null;
}

/**
 * Generates the single-line locked iPad Result Code encoding pupil identity (with last initial),
 * score, year group + Baseline/Monthly period, and 4-strand CCEA counts:
 *   e.g. "CALLUM-R-8/12-P4M-N2M2S2D2"
 */
export function buildIpadResultCodes(params: {
  nameToken: string; // e.g. "CALLUM-R"
  correctCount: number;
  totalQuestions: number;
  yearGroup: YearGroup;
  assessmentType: AssessmentType;
  strandCounts: Record<NIStrand, { correct: number; total: number }>;
}): { code: string; detailedCode: string } {
  const periodChar = params.assessmentType === "Baseline" ? "B" : "M";
  const periodTag = `${params.yearGroup}${periodChar}`;
  const cleanToken = params.nameToken
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "PUPIL";

  const n = params.strandCounts.Number.correct;
  const m = params.strandCounts.Measures.correct;
  const s = params.strandCounts["Shape & Space"].correct;
  const d = params.strandCounts["Handling Data"].correct;

  const singleLineCode = `${cleanToken}-${params.correctCount}/${params.totalQuestions}-${periodTag}-N${n}M${m}S${s}D${d}`;
  return { code: singleLineCode, detailedCode: singleLineCode };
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
  lastInitial: string | null;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  dateIso: string;
  detectedYearGroup?: YearGroup;
  detectedAssessmentType?: AssessmentType;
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
 * Matches a parsed code's first name + optional last initial + optional year group
 * against all pupils in the teacher's groups so pupils sharing a first name never collide.
 */
function matchPupilFromCode(
  firstNameToken: string,
  lastInitialToken: string | null,
  yearGroup: YearGroup | undefined,
  allPupils: Array<{ pupil: Pupil; group: SupportGroup }>
): {
  matched: { pupil: Pupil; group: SupportGroup } | null;
  ambiguousIds: string[];
} {
  const cleanFirst = sanitizeAlphaToken(firstNameToken);
  const cleanInit = lastInitialToken
    ? lastInitialToken.replace(/[^A-Za-z]/g, "").toUpperCase()
    : null;

  const firstMatches = allPupils.filter(
    ({ pupil }) => splitPupilNameParts(pupil.name).firstNameClean === cleanFirst
  );

  // 1. Exact first name + last initial (or 2-letter surname prefix) match
  if (cleanInit && firstMatches.length > 0) {
    const initMatches = firstMatches.filter(({ pupil }) => {
      const parts = splitPupilNameParts(pupil.name);
      if (!parts.lastTokenClean) return false;
      if (cleanInit.length >= 2 && parts.lastTokenClean.length >= 2) {
        return parts.lastTokenClean.startsWith(cleanInit);
      }
      return parts.lastInitial === cleanInit.charAt(0);
    });

    if (initMatches.length === 1) {
      return { matched: initMatches[0], ambiguousIds: [] };
    }
    if (initMatches.length > 1 && yearGroup) {
      const yearFiltered = initMatches.filter(({ pupil }) => pupil.yearGroup === yearGroup);
      if (yearFiltered.length === 1) {
        return { matched: yearFiltered[0], ambiguousIds: [] };
      }
      return {
        matched: null,
        ambiguousIds: (yearFiltered.length > 0 ? yearFiltered : initMatches).map(
          (m) => m.pupil.id
        ),
      };
    }
    if (initMatches.length > 1) {
      return { matched: null, ambiguousIds: initMatches.map((m) => m.pupil.id) };
    }
  }

  // 2. First name + year group match
  if (firstMatches.length > 1 && yearGroup) {
    const yearFiltered = firstMatches.filter(({ pupil }) => pupil.yearGroup === yearGroup);
    if (yearFiltered.length === 1) {
      return { matched: yearFiltered[0], ambiguousIds: [] };
    }
  }

  if (firstMatches.length === 1) {
    return { matched: firstMatches[0], ambiguousIds: [] };
  }

  if (firstMatches.length > 1) {
    return { matched: null, ambiguousIds: firstMatches.map((m) => m.pupil.id) };
  }

  // 3. Prefix fallback for nicknames
  const prefixMatches = allPupils.filter(({ pupil }) =>
    splitPupilNameParts(pupil.name).firstNameClean.startsWith(cleanFirst)
  );
  if (prefixMatches.length === 1) {
    return { matched: prefixMatches[0], ambiguousIds: [] };
  }

  return {
    matched: null,
    ambiguousIds: prefixMatches.length > 1 ? prefixMatches.map((m) => m.pupil.id) : [],
  };
}

/**
 * Parses pasted or typed iPad Result Codes (one per line or comma/semicolon-separated).
 * Supports:
 *   CALLUM-R-8/12-P4M-N2M2S2D2   (new single-line Join-Code Result format)
 *   AOIFE-D-10/12-P4B-N3M2S3D2   (Baseline with last initial & strand breakdown)
 *   CONOR-9/12-P6M               (short single-line format without strand suffix)
 *   CONOR-8/10-20261216          (legacy date-based format)
 *   AOIFE-9/12-20261216-N3M2S2D2 (legacy date + strand format)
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
    const todayIso = new Date().toISOString().slice(0, 10);

    // Format 1: New single-line format with YearGroup + B/M period
    // e.g. CALLUM-R-8/12-P4M-N2M2S2D2  or  CONOR-8/12-P4B-N2M2S2D2  or  CALLUM-R-8/12-P4M
    const newFormat = line.match(
      /^([A-Za-z]{2,16})(?:[-\s]+([A-Za-z]{1,2}\d?))?[-\s]+(\d{1,2})\s*\/\s*(\d{1,2})[-\s]+(P[2-7])([BM])(?:[-\s]+N(\d+)M(\d+)S(\d+)D(\d+))?(?:[-\s]+(\d{4}-?\d{2}-?\d{2}))?$/i
    );

    if (newFormat) {
      const firstToken = newFormat[1].toUpperCase();
      const lastInitToken = newFormat[2] ? newFormat[2].toUpperCase() : null;
      const correctCount = Number(newFormat[3]);
      const totalQuestions = Number(newFormat[4]);
      const detectedYearGroup = newFormat[5].toUpperCase() as YearGroup;
      const detectedAssessmentType: AssessmentType =
        newFormat[6].toUpperCase() === "B" ? "Baseline" : "Monthly";
      const strandCounts =
        newFormat[7] !== undefined
          ? {
              N: Number(newFormat[7]),
              M: Number(newFormat[8]),
              S: Number(newFormat[9]),
              D: Number(newFormat[10]),
            }
          : undefined;
      const dateIso = newFormat[11] ? normalizeDateToken(newFormat[11]) : todayIso;

      if (totalQuestions <= 0 || correctCount < 0 || correctCount > totalQuestions) {
        return {
          rowKey,
          rawInput: line,
          codeName: lastInitToken ? `${firstToken}-${lastInitToken}` : firstToken,
          lastInitial: lastInitToken,
          correctCount,
          totalQuestions,
          accuracyPct: 0,
          dateIso,
          detectedYearGroup,
          detectedAssessmentType,
          matchedPupilId: null,
          matchedGroupId: null,
          ambiguousCandidateIds: [],
          error: `Score ${correctCount}/${totalQuestions} is out of range.`,
        };
      }

      const { matched, ambiguousIds } = matchPupilFromCode(
        firstToken,
        lastInitToken,
        detectedYearGroup,
        allPupils
      );

      return {
        rowKey,
        rawInput: line,
        codeName: lastInitToken ? `${firstToken}-${lastInitToken}` : firstToken,
        lastInitial: lastInitToken,
        correctCount,
        totalQuestions,
        accuracyPct: Math.round((correctCount / totalQuestions) * 100),
        dateIso,
        detectedYearGroup,
        detectedAssessmentType,
        strandCounts,
        matchedPupilId: matched?.pupil.id ?? null,
        matchedGroupId: matched?.group.id ?? null,
        ambiguousCandidateIds: ambiguousIds,
      };
    }

    // Format 2: Legacy date-based format (e.g. CONOR-8/10-20261216 or CALLUM-R-8/12-20261216-N2M2S2D2)
    const legacy = line.match(
      /^([A-Za-z]{2,16})(?:[-\s]+([A-Za-z]{1,2}))?[-\s]+(\d{1,2})\s*\/\s*(\d{1,2})(?:[-\s]+(\d{4}-?\d{2}-?\d{2}))?(?:[-\s]+N(\d+)M(\d+)S(\d+)D(\d+))?$/i
    );

    if (!legacy) {
      return {
        rowKey,
        rawInput: line,
        codeName: "",
        lastInitial: null,
        correctCount: 0,
        totalQuestions: 0,
        accuracyPct: 0,
        dateIso: todayIso,
        matchedPupilId: null,
        matchedGroupId: null,
        ambiguousCandidateIds: [],
        error:
          'Use format like "CALLUM-R-8/12-P4M-N2M2S2D2" or "CONOR-8/10-20261216".',
      };
    }

    const firstToken = legacy[1].toUpperCase();
    const lastInitToken = legacy[2] ? legacy[2].toUpperCase() : null;
    const correctCount = Number(legacy[3]);
    const totalQuestions = Number(legacy[4]);
    const dateIso = normalizeDateToken(legacy[5]);

    if (totalQuestions <= 0 || correctCount < 0 || correctCount > totalQuestions) {
      return {
        rowKey,
        rawInput: line,
        codeName: lastInitToken ? `${firstToken}-${lastInitToken}` : firstToken,
        lastInitial: lastInitToken,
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
      legacy[6] !== undefined
        ? {
            N: Number(legacy[6]),
            M: Number(legacy[7]),
            S: Number(legacy[8]),
            D: Number(legacy[9]),
          }
        : undefined;

    const { matched, ambiguousIds } = matchPupilFromCode(
      firstToken,
      lastInitToken,
      undefined,
      allPupils
    );

    return {
      rowKey,
      rawInput: line,
      codeName: lastInitToken ? `${firstToken}-${lastInitToken}` : firstToken,
      lastInitial: lastInitToken,
      correctCount,
      totalQuestions,
      accuracyPct: Math.round((correctCount / totalQuestions) * 100),
      dateIso,
      strandCounts,
      matchedPupilId: matched?.pupil.id ?? null,
      matchedGroupId: matched?.group.id ?? null,
      ambiguousCandidateIds: ambiguousIds,
    };
  });
}

/**
 * Converts a parsed & pupil-matched iPad Result Code row into a standard PTMAssessmentRecord.
 * Automatically uses the Baseline/Monthly period encoded in the Result Code (e.g. P4B / P4M)
 * when present, falling back to the teacher's selected fallbackType for legacy codes.
 */
export function buildAssessmentRecordFromIpadCode(params: {
  row: ParsedIpadCodeRow;
  pupil: Pupil;
  fallbackAssessmentType: AssessmentType;
  indexOffset?: number;
}): PTMAssessmentRecord {
  const { row, pupil, fallbackAssessmentType, indexOffset = 0 } = params;
  const effectiveType: AssessmentType =
    row.detectedAssessmentType ?? fallbackAssessmentType;
  const meta = YEAR_GROUP_META[pupil.yearGroup];
  const ratio = row.totalQuestions > 0 ? row.correctCount / row.totalQuestions : 0;
  const accuracyPct = Math.round(ratio * 100);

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
    type: effectiveType,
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
