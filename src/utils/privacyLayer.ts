import { Pupil } from "../types";

export interface PupilPrivacyMapping {
  pupilId: string;
  realName: string;
  label: string; // "Pupil A", "Pupil B", ...
}

export interface PrivacyContext {
  mappings: PupilPrivacyMapping[];
  getLabelForPupilId: (pupilId: string) => string;
  getLabelForName: (realName: string) => string;
  getRealNameForLabel: (label: string) => string | null;
  anonymizeText: (text: string) => string;
  deanonymizeText: (text: string) => string;
  anonymizeValue: <T>(value: T) => T;
  deanonymizeValue: <T>(value: T) => T;
  /**
   * Final pre-flight safety pass run on the exact prompt string right before
   * sending to Gemini so no real pupil names or contact details ever leave the browser.
   */
  scrubFinalPrompt: (prompt: string) => string;
}

/**
 * Common English / maths words that can also be first names or surnames.
 * When a pupil has one of these as a standalone token, we only replace it when
 * capitalised (or as part of their full name) so phrases like "may need help"
 * or "tick mark" are never corrupted.
 */
const AMBIGUOUS_COMMON_WORDS = new Set([
  "add",
  "amber",
  "art",
  "ash",
  "autumn",
  "bill",
  "bob",
  "brooke",
  "chase",
  "clay",
  "clear",
  "cole",
  "dawn",
  "dean",
  "dot",
  "drew",
  "even",
  "eve",
  "faith",
  "fern",
  "finn",
  "forest",
  "grace",
  "grant",
  "hall",
  "hazel",
  "heath",
  "hill",
  "holly",
  "hope",
  "iris",
  "ivy",
  "jack",
  "jade",
  "joy",
  "june",
  "king",
  "lane",
  "lee",
  "lily",
  "line",
  "long",
  "mark",
  "mason",
  "max",
  "may",
  "miles",
  "min",
  "moss",
  "page",
  "park",
  "pat",
  "penny",
  "pierce",
  "price",
  "ray",
  "reed",
  "rich",
  "robin",
  "rob",
  "rod",
  "rose",
  "ruby",
  "sage",
  "short",
  "sky",
  "stone",
  "sum",
  "summer",
  "sue",
  "wade",
  "ward",
  "west",
  "white",
  "will",
  "wood",
  "young",
]);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Converts 0 -> "Pupil A", 1 -> "Pupil B", ..., 25 -> "Pupil Z", 26 -> "Pupil AA", etc.
 */
export function indexToPupilLabel(index: number): string {
  let n = index;
  let letters = "";
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `Pupil ${letters}`;
}

interface ReplacementRule {
  regex: RegExp;
  replacement: string;
  tokenLength: number;
}

/**
 * Builds a deterministic, bidirectional privacy context for a Gemini API call.
 *
 * `primaryPupils` receive labels starting at "Pupil A", "Pupil B", ... in exact order.
 * Optional `additionalPupils` (e.g., other pupils in the hub) receive subsequent labels
 * so even cross-references in free-text teacher notes are scrubbed before leaving the browser.
 */
export function createPrivacyContext(
  primaryPupils: Pupil[],
  additionalPupils: Pupil[] = []
): PrivacyContext {
  const seenIds = new Set<string>();
  const orderedPupils: Pupil[] = [];

  for (const p of [...primaryPupils, ...additionalPupils]) {
    if (!p || !p.id || seenIds.has(p.id)) continue;
    seenIds.add(p.id);
    orderedPupils.push(p);
  }

  const mappings: PupilPrivacyMapping[] = orderedPupils.map((p, idx) => ({
    pupilId: p.id,
    realName: p.name.trim(),
    label: indexToPupilLabel(idx),
  }));

  const byId = new Map<string, PupilPrivacyMapping>();
  const byLowerName = new Map<string, PupilPrivacyMapping>();
  const byLowerLabel = new Map<string, PupilPrivacyMapping>();

  for (const m of mappings) {
    byId.set(m.pupilId, m);
    if (m.realName) {
      byLowerName.set(m.realName.toLowerCase(), m);
    }
    byLowerLabel.set(m.label.toLowerCase(), m);
  }

  // Build outbound anonymisation rules (longest tokens first so full names beat first/last names)
  const outboundRules: ReplacementRule[] = [];

  // Track which single-word tokens are shared across multiple pupils (e.g. siblings with same surname)
  const tokenFrequency = new Map<string, number>();
  for (const m of mappings) {
    const parts = m.realName
      .split(/\s+/)
      .map((part) => part.replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ]+|[^A-Za-zÀ-ÖØ-öø-ÿ'-]+$/g, ""))
      .filter((part) => part.length >= 2);
    const uniqueParts = new Set(parts.map((pt) => pt.toLowerCase()));
    for (const lower of uniqueParts) {
      tokenFrequency.set(lower, (tokenFrequency.get(lower) ?? 0) + 1);
    }
  }

  for (const m of mappings) {
    if (!m.realName) continue;

    // 1. Full name (always case-insensitive)
    const fullEscaped = escapeRegExp(m.realName);
    outboundRules.push({
      regex: new RegExp(`(?<![A-Za-zÀ-ÖØ-öø-ÿ])${fullEscaped}(?![A-Za-zÀ-ÖØ-öø-ÿ])`, "gi"),
      replacement: m.label,
      tokenLength: m.realName.length + 100, // always highest priority
    });

    // If name ends with a period (e.g., "Rory G."), also scrub "Rory G" without the period
    if (m.realName.endsWith(".")) {
      const withoutDot = m.realName.slice(0, -1).trim();
      if (withoutDot.length >= 2) {
        outboundRules.push({
          regex: new RegExp(
            `(?<![A-Za-zÀ-ÖØ-öø-ÿ])${escapeRegExp(withoutDot)}(?![A-Za-zÀ-ÖØ-öø-ÿ])`,
            "gi"
          ),
          replacement: m.label,
          tokenLength: withoutDot.length + 90,
        });
      }
    }

    // 2. Individual name parts (first name, middle/surname if length >= 2)
    const parts = m.realName
      .split(/\s+/)
      .map((part) => part.replace(/^[^A-Za-zÀ-ÖØ-öø-ÿ]+|[^A-Za-zÀ-ÖØ-öø-ÿ'-]+$/g, ""))
      .filter((part) => part.length >= 2);

    parts.forEach((part, partIndex) => {
      const lower = part.toLowerCase();
      // If a surname is shared by siblings in the list, still scrub it so no real surname leaves the browser
      const isAmbiguousWord = AMBIGUOUS_COMMON_WORDS.has(lower);
      const isSharedSurname = partIndex > 0 && (tokenFrequency.get(lower) ?? 0) > 1;
      const escaped = escapeRegExp(part);
      const flags = isAmbiguousWord ? "g" : "gi";

      // Ensure capitalised check if ambiguous common word
      const pattern = isAmbiguousWord
        ? escapeRegExp(part.charAt(0).toUpperCase() + part.slice(1))
        : escaped;

      outboundRules.push({
        regex: new RegExp(`(?<![A-Za-zÀ-ÖØ-öø-ÿ])${pattern}(?![A-Za-zÀ-ÖØ-öø-ÿ])`, flags),
        replacement: isSharedSurname ? "a pupil" : m.label,
        tokenLength: part.length + (partIndex === 0 ? 10 : 0),
      });
    });
  }

  outboundRules.sort((a, b) => b.tokenLength - a.tokenLength);

  // Build inbound re-identification rules (longest labels first so "Pupil AA" beats "Pupil A")
  const inboundRules: Array<{
    regex: RegExp;
    replacement: string;
    endsWithPeriod: boolean;
  }> = [...mappings]
    .sort((a, b) => b.label.length - a.label.length)
    .map((m) => {
      const code = m.label.replace(/^Pupil\s+/i, "");
      return {
        // Matches "Pupil A", "pupil A", "Pupil-A" without matching "Pupil AA"
        regex: new RegExp(
          `\\bPupil[\\s-]+${escapeRegExp(code)}(?![A-Za-z0-9])`,
          "gi"
        ),
        replacement: m.realName,
        endsWithPeriod: m.realName.endsWith("."),
      };
    });

  // Regexes to scrub accidental contact details in free-text teacher notes
  const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  const UK_PHONE_REGEX = /\b(?:\+44\s?|0)(?:7\d{3}|\d{2,4})[\s-]?\d{3,4}[\s-]?\d{3,4}\b/g;

  function anonymizeText(text: string): string {
    if (!text) return text;
    let out = text;
    for (const rule of outboundRules) {
      out = out.replace(rule.regex, rule.replacement);
    }
    out = out.replace(EMAIL_REGEX, "[redacted]");
    out = out.replace(UK_PHONE_REGEX, "[redacted]");
    return out;
  }

  function deanonymizeText(text: string): string {
    if (!text) return text;
    let out = text;
    for (const rule of inboundRules) {
      out = out.replace(rule.regex, rule.replacement);
      if (rule.endsWithPeriod) {
        // Prevent double period when a name ending with "." (e.g. "Rory G.") sits at sentence end
        const doubleDot = new RegExp(
          `${escapeRegExp(rule.replacement)}\\.(?!\\.)`,
          "g"
        );
        out = out.replace(doubleDot, rule.replacement);
      }
    }
    return out;
  }

  function transformDeep<T>(value: T, fn: (s: string) => string): T {
    if (typeof value === "string") {
      return fn(value) as unknown as T;
    }
    if (Array.isArray(value)) {
      return value.map((item) => transformDeep(item, fn)) as unknown as T;
    }
    if (value !== null && typeof value === "object") {
      const result: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        result[k] = transformDeep(v, fn);
      }
      return result as T;
    }
    return value;
  }

  function anonymizeValue<T>(value: T): T {
    return transformDeep(value, anonymizeText);
  }

  function deanonymizeValue<T>(value: T): T {
    return transformDeep(value, deanonymizeText);
  }

  function getLabelForPupilId(pupilId: string): string {
    return byId.get(pupilId)?.label ?? "Pupil";
  }

  function getLabelForName(realName: string): string {
    return byLowerName.get(realName.trim().toLowerCase())?.label ?? anonymizeText(realName);
  }

  function getRealNameForLabel(label: string): string | null {
    const cleaned = label.trim().toLowerCase().replace(/\s+/g, " ");
    const direct = byLowerLabel.get(cleaned);
    if (direct) return direct.realName;
    // Also check if Gemini returned e.g. "Pupil A (P4)"
    for (const m of [...mappings].sort((a, b) => b.label.length - a.label.length)) {
      const code = m.label.replace(/^Pupil\s+/i, "");
      const re = new RegExp(`\\bPupil[\\s-]+${escapeRegExp(code)}(?![A-Za-z0-9])`, "i");
      if (re.test(label)) {
        return m.realName;
      }
    }
    return null;
  }

  function scrubFinalPrompt(prompt: string): string {
    return anonymizeText(prompt);
  }

  return {
    mappings,
    getLabelForPupilId,
    getLabelForName,
    getRealNameForLabel,
    anonymizeText,
    deanonymizeText,
    anonymizeValue,
    deanonymizeValue,
    scrubFinalPrompt,
  };
}
