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
export const DEFAULT_TEACHER_PIN = "112233";

export interface IpadSafetyLogEntry {
  id: string;
  code: string; // Short Result Code: e.g. ERINL-5B-1113
  detailedCode: string; // Alias matching code for backwards compatibility
  joinCode?: string; // e.g. ERIN-L-P5B
  pupilFirstName: string; // Display name e.g. "Erin L."
  groupCode: string; // e.g. "P5B"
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
  joinCode: string; // e.g. "ERIN-L-P5B"
  nameToken: string; // e.g. "ERIN-L" or "CONOR"
  firstName: string; // e.g. "Erin"
  lastInitial: string | null; // e.g. "L"
  displayName: string; // e.g. "Erin L."
  yearGroup: YearGroup;
  assessmentType: AssessmentType;
  periodTag: string; // e.g. "P5B" or "P4M"
}

export function getTeacherPin(): string {
  try {
    const saved = window.localStorage.getItem(TEACHER_PIN_STORAGE_KEY)?.trim();
    if (saved && /^\d{6}$/.test(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_TEACHER_PIN;
}

export function saveTeacherPin(newPin: string): boolean {
  const cleaned = newPin.trim();
  if (!/^\d{6}$/.test(cleaned)) return false;
  try {
    window.localStorage.setItem(TEACHER_PIN_STORAGE_KEY, cleaned);
    return true;
  } catch {
    return false;
  }
}

export function verifyTeacherPin(input: string): boolean {
  return input.trim() === getTeacherPin();
}

export function sanitizeAlphaToken(token: string, maxLen = 16): string {
  return token.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, maxLen);
}

function toTitleCase(word: string): string {
  if (!word) return "";
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Extracts first name and surname token from a pupil's stored name (e.g. "Erin L." or "Callum Reid").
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
 * e.g. "ERIN-L-P5B", "CALLUM-R-P4M".
 * Automatically disambiguates with 2-letter surname prefix if two pupils in the
 * same group share both first name and last initial.
 */
export function buildGroupJoinCodes(
  pupils: Pupil[],
  assessmentType: AssessmentType
): Array<{ pupil: Pupil; joinCode: string }> {
  const periodChar = assessmentType === "Baseline" ? "B" : "M";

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
 * Parses a Pupil Join Code entered on a classroom iPad (e.g. "ERIN-L-P5B", "CALLUM-R-P4M")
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
 * Generates the compact v1.6 Teacher Result Code:
 *   FIRSTNAME+LASTINITIAL-YEARPERIOD-NMSD
 *   e.g. "ERINL-5B-1113" (Erin L., P5 Baseline, N=1, M=1, S=1, D=3 => 6/12)
 * Fixed order: Number (N), Measures (M), Shape & Space (S), Handling Data (D).
 */
export function buildIpadResultCodes(params: {
  nameToken: string; // e.g. "ERIN-L" or "CONOR"
  correctCount: number;
  totalQuestions: number;
  yearGroup: YearGroup;
  assessmentType: AssessmentType;
  strandCounts: Record<NIStrand, { correct: number; total: number }>;
}): { code: string; detailedCode: string } {
  const yearNum = params.yearGroup.replace(/\D/g, "") || "4";
  const periodChar = params.assessmentType === "Baseline" ? "B" : "M";
  const compactName =
    params.nameToken
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 18) || "PUPIL";

  const clampDigit = (val: number) => Math.max(0, Math.min(9, Math.round(val)));
  const n = clampDigit(params.strandCounts.Number.correct);
  const m = clampDigit(params.strandCounts.Measures.correct);
  const s = clampDigit(params.strandCounts["Shape & Space"].correct);
  const d = clampDigit(params.strandCounts["Handling Data"].correct);

  const shortCode = `${compactName}-${yearNum}${periodChar}-${n}${m}${s}${d}`;
  return { code: shortCode, detailedCode: shortCode };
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
  normalizedCode: string;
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
 * Matches a parsed code's first name + optional last initial (or compact FIRSTNAMELASTINITIAL token)
 * + optional year group against all pupils in the teacher's groups so pupils sharing a first name never collide.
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

  const filterByYearIfAmbiguous = (
    candidates: Array<{ pupil: Pupil; group: SupportGroup }>
  ): {
    matched: { pupil: Pupil; group: SupportGroup } | null;
    ambiguousIds: string[];
  } => {
    if (candidates.length === 1) {
      return { matched: candidates[0], ambiguousIds: [] };
    }
    if (candidates.length > 1 && yearGroup) {
      const yearFiltered = candidates.filter(({ pupil }) => pupil.yearGroup === yearGroup);
      if (yearFiltered.length === 1) {
        return { matched: yearFiltered[0], ambiguousIds: [] };
      }
      return {
        matched: null,
        ambiguousIds: (yearFiltered.length > 0 ? yearFiltered : candidates).map(
          (m) => m.pupil.id
        ),
      };
    }
    return { matched: null, ambiguousIds: candidates.map((m) => m.pupil.id) };
  };

  // 0. Compact combined token check (e.g. "ERINL" matching "Erin L." / "Erin Lynch", or "CALLUMRE" matching "Callum Reid")
  if (!cleanInit) {
    const cleanAlphaOnly = cleanFirst.replace(/\d+$/, "");
    const compactExactMatches = allPupils.filter(({ pupil }) => {
      const parts = splitPupilNameParts(pupil.name);
      if (!parts.lastInitial) return false;
      if (`${parts.firstNameClean}${parts.lastInitial}` === cleanAlphaOnly) return true;
      if (
        parts.lastTokenClean.length >= 2 &&
        `${parts.firstNameClean}${parts.lastTokenClean.slice(0, 2)}` === cleanAlphaOnly
      ) {
        return true;
      }
      return false;
    });
    if (compactExactMatches.length > 0) {
      return filterByYearIfAmbiguous(compactExactMatches);
    }
  }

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

    if (initMatches.length > 0) {
      return filterByYearIfAmbiguous(initMatches);
    }
  }

  // 2. First name + year group match
  if (firstMatches.length > 0) {
    return filterByYearIfAmbiguous(firstMatches);
  }

  // 3. Fallback: if compact token had trailing initial (e.g. ERINL) and pupil only has first name or nickname
  if (!cleanInit && cleanFirst.length >= 3) {
    const splitFirst = cleanFirst.slice(0, -1);
    const splitInit = cleanFirst.slice(-1);
    const splitMatches = allPupils.filter(({ pupil }) => {
      const parts = splitPupilNameParts(pupil.name);
      return parts.firstNameClean === splitFirst && parts.lastInitial === splitInit;
    });
    if (splitMatches.length > 0) {
      return filterByYearIfAmbiguous(splitMatches);
    }
  }

  // 4. Prefix fallback for nicknames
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
 * Trims whitespace and converts to uppercase automatically.
 * Supports:
 *   ERINL-5B-1113                  (v1.6 short format: FIRSTNAME+LASTINITIAL-YEARPERIOD-NMSD)
 *   ERIN-L-5B-1113                 (v1.6 short format with hyphen before last initial)
 *   ERINL-P5B-1113                 (tolerant of optional 'P' before year digit)
 *   ERIN-L-6/12-P5B-N1M1S1D3       (v1.5 full single-line format)
 *   CALLUM-R-8/12-P4M-N2M2S2D2     (v1.5 full single-line format)
 *   CONOR-9/12-P6M                 (v1.5 short score format)
 *   CONOR-8/10-20261216            (legacy date-based format)
 *   AOIFE-9/12-20261216-N3M2S2D2   (legacy date + strand format)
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

  return lines.map((rawLine, idx) => {
    const line = rawLine.trim().toUpperCase().replace(/\s+/g, " ");
    const rowKey = `ipad-row-${idx}-${line}`;
    const todayIso = new Date().toISOString().slice(0, 10);

    // Format 1 (v1.6 Short Format):
    //   ERINL-5B-1113  or  ERIN-L-5B-1113  or  ERINL-P5B-1113  or  ERIN-L-P5B-1113
    const shortV16 = line.match(
      /^([A-Z]{2,18})(?:[-\s]+([A-Z]{1,2}\d?))?[-\s]+P?([2-7])([BM])[-\s]+(\d)(\d)(\d)(\d)$/
    );
    if (shortV16) {
      const firstToken = shortV16[1];
      const lastInitToken = shortV16[2] ?? null;
      const yearDigit = shortV16[3];
      const periodChar = shortV16[4];
      const detectedYearGroup = `P${yearDigit}` as YearGroup;
      const detectedAssessmentType: AssessmentType =
        periodChar === "B" ? "Baseline" : "Monthly";
      const n = Number(shortV16[5]);
      const m = Number(shortV16[6]);
      const s = Number(shortV16[7]);
      const d = Number(shortV16[8]);
      const strandCounts = { N: n, M: m, S: s, D: d };
      const totalQuestions = 12;
      const correctCount = n + m + s + d;
      const normalizedCode = `${firstToken}${lastInitToken ?? ""}-${yearDigit}${periodChar}-${n}${m}${s}${d}`;

      if (n > 3 || m > 3 || s > 3 || d > 3 || correctCount > totalQuestions) {
        return {
          rowKey,
          rawInput: rawLine,
          normalizedCode,
          codeName: lastInitToken ? `${firstToken}-${lastInitToken}` : firstToken,
          lastInitial: lastInitToken,
          correctCount,
          totalQuestions,
          accuracyPct: 0,
          dateIso: todayIso,
          detectedYearGroup,
          detectedAssessmentType,
          strandCounts,
          matchedPupilId: null,
          matchedGroupId: null,
          ambiguousCandidateIds: [],
          error: `Each NMSD digit must be 0–3 (3 questions per strand, max 12 total).`,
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
        rawInput: rawLine,
        normalizedCode,
        codeName: lastInitToken ? `${firstToken}-${lastInitToken}` : firstToken,
        lastInitial: lastInitToken,
        correctCount,
        totalQuestions,
        accuracyPct: Math.round((correctCount / totalQuestions) * 100),
        dateIso: todayIso,
        detectedYearGroup,
        detectedAssessmentType,
        strandCounts,
        matchedPupilId: matched?.pupil.id ?? null,
        matchedGroupId: matched?.group.id ?? null,
        ambiguousCandidateIds: ambiguousIds,
      };
    }

    // Format 2 (v1.5 Full Single-Line Format):
    //   ERIN-L-6/12-P5B-N1M1S1D3  or  CALLUM-R-8/12-P4M-N2M2S2D2  or  CONOR-9/12-P6M
    const fullV15 = line.match(
      /^([A-Z]{2,18})(?:[-\s]+([A-Z]{1,2}\d?))?[-\s]+(\d{1,2})\s*\/\s*(\d{1,2})[-\s]+P?([2-7])([BM])(?:[-\s]+N(\d+)M(\d+)S(\d+)D(\d+))?(?:[-\s]+(\d{4}-?\d{2}-?\d{2}))?$/
    );
    if (fullV15) {
      const firstToken = fullV15[1];
      const lastInitToken = fullV15[2] ?? null;
      const correctCount = Number(fullV15[3]);
      const totalQuestions = Number(fullV15[4]);
      const detectedYearGroup = `P${fullV15[5]}` as YearGroup;
      const detectedAssessmentType: AssessmentType =
        fullV15[6] === "B" ? "Baseline" : "Monthly";
      const strandCounts =
        fullV15[7] !== undefined
          ? {
              N: Number(fullV15[7]),
              M: Number(fullV15[8]),
              S: Number(fullV15[9]),
              D: Number(fullV15[10]),
            }
          : undefined;
      const dateIso = fullV15[11] ? normalizeDateToken(fullV15[11]) : todayIso;

      if (totalQuestions <= 0 || correctCount < 0 || correctCount > totalQuestions) {
        return {
          rowKey,
          rawInput: rawLine,
          normalizedCode: line,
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
        rawInput: rawLine,
        normalizedCode: line,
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

    // Format 3 (Legacy Date-Based Format):
    //   CONOR-8/10-20261216  or  AOIFE-9/12-20261216-N3M2S2D2
    const legacy = line.match(
      /^([A-Z]{2,18})(?:[-\s]+([A-Z]{1,2}))?[-\s]+(\d{1,2})\s*\/\s*(\d{1,2})(?:[-\s]+(\d{4}-?\d{2}-?\d{2}))?(?:[-\s]+N(\d+)M(\d+)S(\d+)D(\d+))?$/
    );

    if (!legacy) {
      return {
        rowKey,
        rawInput: rawLine,
        normalizedCode: line,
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
          'Use short format like "ERINL-5B-1113" (or "ERIN-L-5B-1113") or legacy "ERIN-L-6/12-P5B-N1M1S1D3".',
      };
    }

    const firstToken = legacy[1];
    const lastInitToken = legacy[2] ?? null;
    const correctCount = Number(legacy[3]);
    const totalQuestions = Number(legacy[4]);
    const dateIso = normalizeDateToken(legacy[5]);

    if (totalQuestions <= 0 || correctCount < 0 || correctCount > totalQuestions) {
      return {
        rowKey,
        rawInput: rawLine,
        normalizedCode: line,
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
      rawInput: rawLine,
      normalizedCode: line,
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
 * Automatically uses the Baseline/Monthly period encoded in the Result Code (e.g. 5B / P5B / 4M)
 * when present, falling back to the teacher's selected fallbackAssessmentType for legacy codes.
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
          `${strand}: Follow-up needed from iPad Check-In (${row.normalizedCode})`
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
    strandCounts: row.strandCounts,
    processScores: {
      Fluency: accuracyPct,
      Reasoning: Math.max(0, Math.min(100, accuracyPct - (accuracyPct < 75 ? 5 : 0))),
    },
    source: "iPad Import",
    rawCode: row.normalizedCode,
    missedTopics,
  };
}
