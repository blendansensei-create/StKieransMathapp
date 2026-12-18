import {
  LessonPlan,
  QuestionModality,
  SpiralQuestion,
  SpiralQuestionBank,
  SpiralQuestionVisual,
} from "../types";

export type QuestionDomainKey =
  | "time"
  | "money"
  | "place-value"
  | "fractions"
  | "ratio-percent"
  | "data-pictogram"
  | "data-bar"
  | "data-tally"
  | "data-venn"
  | "shape-3d"
  | "shape-2d"
  | "symmetry"
  | "angles"
  | "coordinates"
  | "perimeter-area"
  | "length"
  | "mass"
  | "capacity"
  | "mult-div"
  | "bonds-bridging"
  | "doubles-halves"
  | "rounding"
  | "add-sub"
  | "general";

const DOMAIN_DEFAULT_TAGS: Record<QuestionDomainKey, string> = {
  time: "Time & Clocks",
  money: "UK Money (£/p)",
  "place-value": "Place Value",
  fractions: "Fractions & Decimals",
  "ratio-percent": "Ratio & Percentages",
  "data-pictogram": "Pictograms",
  "data-bar": "Bar Charts",
  "data-tally": "Tally & Frequency",
  "data-venn": "Sorting Diagrams",
  "shape-3d": "3D Shapes",
  "shape-2d": "2D Shapes",
  symmetry: "Symmetry",
  angles: "Angles",
  coordinates: "Coordinates & Turns",
  "perimeter-area": "Area & Perimeter",
  length: "Length (cm / m)",
  mass: "Mass (g / kg)",
  capacity: "Capacity (ml / l)",
  "mult-div": "Multiplication & Division",
  "bonds-bridging": "Number Bonds & Bridging",
  "doubles-halves": "Doubles & Halves",
  rounding: "Rounding",
  "add-sub": "Mental Calculation",
  general: "Numeracy",
};

/**
 * Classifies the actual mathematical domain of a text string (prompt or tag)
 * so mismatched tags (e.g. a place-value question labelled as clocks) are caught and fixed.
 */
export function detectMathDomain(text: string): QuestionDomainKey {
  const t = text.toLowerCase();

  // Handling Data (strict word boundaries so words like "mentally" NEVER match "tally")
  if (/\bpictogram\b|symbol\s*=\s*\d|half[- ]symbol/.test(t)) return "data-pictogram";
  if (/bar chart|bar graph|tallest bar|most popular|y-axis|scaled axis|scaled data/.test(t)) return "data-bar";
  if (/\btally\b|\btallies\b|frequency table|tally gate/.test(t)) return "data-tally";
  if (/\bvenn\b|\bcarroll\b|both circles|overlap/.test(t)) return "data-venn";

  // Time & Clocks
  if (
    /clock|o['’]clock|half past|quarter past|quarter to|minute hand|hour hand|how many minutes|am\b|pm\b|\b\d{1,2}:\d{2}\b|elapsed time|hour\b|24-hour/.test(
      t
    )
  ) {
    return "time";
  }

  // UK Money
  if (/£\d|\b\d+p\b|pence|pound|coin|change from|purse|tuck shop|notes?\b|cost/.test(t)) {
    return "money";
  }

  // Shape & Space
  if (/symmetr|mirror line|reflect/.test(t)) return "symmetry";
  if (/right angle|acute|obtuse|reflex|\d+°|degrees|angle/.test(t)) return "angles";
  if (/coordinate|\(\d\s*,\s*\d\)|compass|clockwise|anti-clockwise|north|south|east|west/.test(t)) {
    return "coordinates";
  }
  if (/cube|cuboid|cylinder|prism|pyramid|sphere|cone|3d shape|faces|edges|vertices|net\b/.test(t)) {
    return "shape-3d";
  }
  if (/triangle|rectangle|square|pentagon|hexagon|octagon|2d shape|polygon|straight sides|parallel/.test(t)) {
    return "shape-2d";
  }

  // Area & Perimeter
  if (/perimeter|area\b|cm²|m²/.test(t)) return "perimeter-area";

  // Measures
  if (/\b(ml|litre|litres|millilitre|jug|capacity)\b/.test(t)) return "capacity";
  if (/\b(kg|grams?|kilograms?|weigh|scale|mass|heavier|lighter|parcel)\b|\b\d+\s*g\b/.test(t)) {
    return "mass";
  }
  if (/\b(cm|mm|metres?|km|ruler|length|ribbon|plank|pencil|crayon|shortest|longest)\b/.test(t)) {
    return "length";
  }

  // Ratio & Percentages
  if (/\bratio\b|\bproportion\b|percent|%/.test(t)) {
    return "ratio-percent";
  }

  // Fractions & Decimals
  if (/\b\d+\/\d+\b|fraction|equivalent|tenth|hundredth|decimal|0\.\d+|quarter of|third of|fifth of/.test(t)) {
    return "fractions";
  }

  // Rounding
  if (/round\b|nearest 10|nearest 100|nearest 1000/.test(t)) return "rounding";

  // Doubles & Halves
  if (/\bdouble\b|\bhalf of\b|halv/.test(t)) return "doubles-halves";

  // Place Value
  if (
    /value of the digit|place value|hundreds|tens and ones|how many tens|partition|10 more|10 less|100 more|100 less|1000 more|1000 less|base-10|dienes|crossing hundreds|missing number:|1 less than|1 more than|largest .*digit|÷\s*100|×\s*100|÷\s*10|×\s*10/.test(
      t
    )
  ) {
    return "place-value";
  }

  // Multiplication & Division
  if (/[×÷]|times table|multiply|divide|product|multiple|factor|shared equally|groups of/.test(t)) {
    return "mult-div";
  }

  // Number Bonds & Bridging
  if (/makes? 10|bonds? to|ten-frame|bridge through 10|bridging|make 10/.test(t)) {
    return "bonds-bridging";
  }

  // General Addition / Subtraction
  if (/[+\-−]|add|subtract|difference|missing part|missing digit|column|exchange|altogether|left\b|count on/.test(t)) {
    return "add-sub";
  }

  return "general";
}

function domainsAreCompatible(promptDomain: QuestionDomainKey, tagDomain: QuestionDomainKey): boolean {
  if (promptDomain === tagDomain) return true;
  if (promptDomain === "general" || tagDomain === "general") return true;

  // Closely related Number sub-domains that legitimately overlap
  const numberFamily = new Set<QuestionDomainKey>([
    "place-value",
    "add-sub",
    "bonds-bridging",
    "doubles-halves",
    "rounding",
  ]);
  if (promptDomain === "add-sub" && numberFamily.has(tagDomain)) return true;
  if (promptDomain === "bonds-bridging" && tagDomain === "add-sub") return true;
  if (promptDomain === "perimeter-area" && (tagDomain === "shape-2d" || tagDomain === "length")) {
    return true;
  }
  if (promptDomain === "ratio-percent" && tagDomain === "fractions") {
    return true;
  }

  return false;
}

/**
 * Replaces normal spaces between numbers and units with non-breaking spaces (\u00A0)
 * so values like "400 m", "3.5 laps", "12 cm", "50 kg", or "10 m²" never split across lines.
 */
export function formatMathUnits(text: string): string {
  if (!text) return text;
  return text.replace(
    /(\d(?:[\d.,/]*\d)?)\s+(mm|cm²|cm|m²|m|km|mg|g|kg|ml|l|litres?|laps?|mins?|minutes?|hours?|hrs?|days?|weeks?|p|pence|pounds?|bags?|books?|stars?|pupils?|coins?|sides?|faces?|edges?|vertices?|squares?|units?|degrees?|parts?|°C)\b/gi,
    "$1\u00A0$2"
  );
}

/**
 * Guarantees every question's topicTag accurately matches its actual question content.
 * Catches & repairs legacy mismatched tags (e.g. a place-value question labelled as Clocks).
 */
export function verifyTopicTag(prompt: string, existingTag?: string): string {
  const promptDomain = detectMathDomain(prompt);
  const cleanTag = (existingTag ?? "")
    .trim()
    .replace(/^(Mon|Tue|Wed|Thu|Fri)(day)?\s*:\s*/i, "")
    .replace(/^Prior:\s*/i, "")
    .replace(/^Core:\s*/i, "")
    .trim();

  if (!cleanTag || cleanTag.length > 34) {
    return DOMAIN_DEFAULT_TAGS[promptDomain];
  }

  const tagDomain = detectMathDomain(cleanTag);
  if (!domainsAreCompatible(promptDomain, tagDomain)) {
    return DOMAIN_DEFAULT_TAGS[promptDomain];
  }

  return cleanTag;
}

/**
 * Derives a short, accurate topic tag directly from the active lesson's strand and title
 * (e.g., "Number · Fractions", "Measures · Capacity", "Shape & Space · Coordinates & Compass").
 */
export function getShortTopicTag(lesson: Pick<LessonPlan, "targetStrand" | "title" | "niObjective">): string {
  const titleLower = lesson.title.toLowerCase();
  const strand = lesson.targetStrand;

  const DATA_DOMAINS = new Set<QuestionDomainKey>([
    "data-pictogram",
    "data-bar",
    "data-tally",
    "data-venn",
  ]);
  const MEASURES_DOMAINS = new Set<QuestionDomainKey>([
    "time",
    "money",
    "perimeter-area",
    "length",
    "mass",
    "capacity",
  ]);
  const SHAPE_DOMAINS = new Set<QuestionDomainKey>([
    "shape-3d",
    "shape-2d",
    "symmetry",
    "angles",
    "coordinates",
  ]);

  const isCompatibleWithStrand = (domain: QuestionDomainKey): boolean => {
    if (domain === "general") return false;
    if (strand === "Number") {
      return !DATA_DOMAINS.has(domain) && !MEASURES_DOMAINS.has(domain) && !SHAPE_DOMAINS.has(domain);
    }
    if (strand === "Handling Data") {
      return DATA_DOMAINS.has(domain) || domain === "ratio-percent";
    }
    if (strand === "Measures") {
      return MEASURES_DOMAINS.has(domain);
    }
    if (strand === "Shape & Space") {
      return SHAPE_DOMAINS.has(domain) || domain === "perimeter-area";
    }
    return true;
  };

  // Always inspect the lesson title first; only fall back to niObjective if needed
  let domain = detectMathDomain(lesson.title);
  if (!isCompatibleWithStrand(domain)) {
    const objDomain = detectMathDomain(lesson.niObjective);
    if (isCompatibleWithStrand(objDomain)) {
      domain = objDomain;
    } else if (strand === "Handling Data") {
      if (/\bmean\b|\brange\b/.test(titleLower)) {
        return "Handling Data · Mean & Range";
      }
      return "Handling Data";
    } else {
      return strand;
    }
  }

  // Crisp, title-faithful sub-labels
  let sub = DOMAIN_DEFAULT_TAGS[domain];
  if (domain === "fractions") {
    const hasFrac = /fraction|\d+\/\d+/.test(titleLower);
    const hasDec = /decimal/.test(titleLower);
    const hasPct = /percent|%/.test(titleLower);
    if (hasFrac && hasDec && hasPct) sub = "Fractions, Decimals & %";
    else if (hasFrac && !hasDec) sub = "Fractions";
    else if (hasDec && !hasFrac) sub = "Decimals";
  } else if (domain === "data-bar" && /\bmean\b|\brange\b/.test(titleLower)) {
    sub = "Scaled Data & Mean";
  } else if (domain === "coordinates" && /compass/.test(titleLower)) {
    sub = "Coordinates & Compass";
  } else if (domain === "symmetry" && /ratio|percent|%/.test(titleLower)) {
    sub = "Symmetry & Ratio";
  } else if (domain === "shape-3d" && /2d/.test(titleLower)) {
    sub = "2D & 3D Shapes";
  }

  if (sub.toLowerCase().includes(strand.toLowerCase())) {
    return sub;
  }
  return `${strand} · ${sub}`;
}

/**
 * Safely parses a visual JSON string returned by Gemini into a validated SpiralQuestionVisual.
 */
export function parseSpiralVisualJson(raw: unknown): SpiralQuestionVisual | undefined {
  if (!raw) return undefined;
  let obj: Record<string, unknown> | null = null;
  if (typeof raw === "string") {
    const trimmed = raw
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    if (!trimmed || trimmed === "null" || trimmed === "{}") return undefined;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object") obj = parsed as Record<string, unknown>;
    } catch {
      return undefined;
    }
  } else if (typeof raw === "object") {
    obj = raw as Record<string, unknown>;
  }
  if (!obj || typeof obj.type !== "string") return undefined;

  switch (obj.type) {
    case "clock": {
      const hour = Number(obj.hour);
      const minute = Number(obj.minute);
      if (Number.isFinite(hour) && Number.isFinite(minute)) {
        return {
          type: "clock",
          hour: Math.max(1, Math.min(12, Math.round(hour))),
          minute: Math.max(0, Math.min(59, Math.round(minute))),
        };
      }
      return undefined;
    }
    case "ten-frame": {
      const red = Math.max(0, Math.min(20, Math.round(Number(obj.red) || 0)));
      const yellow = Math.max(0, Math.min(20 - red, Math.round(Number(obj.yellow) || 0)));
      const frames: 1 | 2 = obj.frames === 2 || red + yellow > 10 ? 2 : 1;
      return { type: "ten-frame", red, yellow, frames };
    }
    case "base-10": {
      const hundreds = Math.max(0, Math.min(9, Math.round(Number(obj.hundreds) || 0)));
      const tens = Math.max(0, Math.min(9, Math.round(Number(obj.tens) || 0)));
      const ones = Math.max(0, Math.min(9, Math.round(Number(obj.ones) || 0)));
      if (hundreds + tens + ones === 0) return undefined;
      return { type: "base-10", hundreds, tens, ones };
    }
    case "bar-model": {
      const whole = obj.whole === "?" ? "?" : Number(obj.whole);
      const rawParts = Array.isArray(obj.parts) ? obj.parts : [];
      const parts = rawParts
        .slice(0, 4)
        .map((p) => (p === "?" ? ("?" as const) : Number(p)))
        .filter((p) => p === "?" || Number.isFinite(p));
      if (parts.length < 2 || (whole !== "?" && !Number.isFinite(whole))) return undefined;
      return {
        type: "bar-model",
        whole,
        parts,
        label: typeof obj.label === "string" ? obj.label : undefined,
      };
    }
    case "number-line": {
      const min = Number(obj.min);
      const max = Number(obj.max);
      const step = Number(obj.step);
      const start = Number(obj.start);
      if (
        !Number.isFinite(min) ||
        !Number.isFinite(max) ||
        !Number.isFinite(step) ||
        step <= 0 ||
        max <= min ||
        !Number.isFinite(start)
      ) {
        return undefined;
      }
      const jump = obj.jump !== undefined ? Number(obj.jump) : undefined;
      return {
        type: "number-line",
        min,
        max,
        step,
        start,
        jump: jump !== undefined && Number.isFinite(jump) ? jump : undefined,
        mystery: Boolean(obj.mystery),
      };
    }
    case "uk-coins": {
      const allowed = new Set(["1p", "2p", "5p", "10p", "20p", "50p", "£1", "£2", "£5", "£10"]);
      const coins = (Array.isArray(obj.coins) ? obj.coins : [])
        .filter((c): c is "1p" | "2p" | "5p" | "10p" | "20p" | "50p" | "£1" | "£2" | "£5" | "£10" =>
          typeof c === "string" && allowed.has(c)
        )
        .slice(0, 8);
      if (coins.length === 0) return undefined;
      return { type: "uk-coins", coins };
    }
    case "bar-chart": {
      const bars = (Array.isArray(obj.bars) ? obj.bars : [])
        .slice(0, 6)
        .map((b) => {
          const rec = b as Record<string, unknown>;
          return {
            label: String(rec?.label ?? ""),
            value: Number(rec?.value),
            color: typeof rec?.color === "string" ? rec.color : undefined,
          };
        })
        .filter((b) => b.label.trim().length > 0 && Number.isFinite(b.value) && b.value >= 0);
      if (bars.length < 2) return undefined;
      const rawStep = Number(obj.axisStep);
      const axisStep = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : undefined;
      const orientation =
        obj.orientation === "horizontal" || obj.orientation === "vertical"
          ? obj.orientation
          : undefined;
      return {
        type: "bar-chart",
        title: typeof obj.title === "string" ? obj.title : "Class Survey",
        unit: typeof obj.unit === "string" ? obj.unit : "pupils",
        bars,
        hideValues: obj.hideValues !== false,
        ...(axisStep ? { axisStep } : {}),
        ...(orientation ? { orientation } : {}),
      };
    }
    case "pictogram": {
      const rows = (Array.isArray(obj.rows) ? obj.rows : [])
        .slice(0, 5)
        .map((r) => {
          const rec = r as Record<string, unknown>;
          return { label: String(rec?.label ?? ""), value: Number(rec?.value) };
        })
        .filter((r) => r.label.trim().length > 0 && Number.isFinite(r.value) && r.value >= 0);
      if (rows.length < 1) return undefined;
      const allowedSymbols = new Set(["star", "apple", "book", "circle", "square", "smiley"]);
      const rawSym = typeof obj.symbol === "string" ? obj.symbol.toLowerCase().trim() : "";
      const sym = (
        allowedSymbols.has(rawSym) ? rawSym : "star"
      ) as Extract<SpiralQuestionVisual, { type: "pictogram" }>["symbol"];
      const keyVal = [1, 2, 4, 5, 10, 20].includes(Number(obj.keyVal)) ? Number(obj.keyVal) : 2;
      const keyUnit =
        typeof obj.keyUnit === "string" && obj.keyUnit.trim()
          ? obj.keyUnit.trim()
          : undefined;
      return {
        type: "pictogram",
        title: typeof obj.title === "string" ? obj.title : "Pictogram",
        keyVal,
        ...(keyUnit ? { keyUnit } : {}),
        symbol: sym,
        rows,
      };
    }
    case "venn": {
      const leftLabel = typeof obj.leftLabel === "string" ? obj.leftLabel.trim() : "";
      const rightLabel = typeof obj.rightLabel === "string" ? obj.rightLabel.trim() : "";
      if (!leftLabel || !rightLabel) return undefined;
      const toStrList = (val: unknown): string[] | undefined => {
        if (!Array.isArray(val)) return undefined;
        const clean = val.map((x) => String(x ?? "").trim()).filter(Boolean).slice(0, 5);
        return clean.length > 0 ? clean : undefined;
      };
      const regionRaw =
        typeof obj.targetRegion === "string" ? obj.targetRegion.toLowerCase().trim() : "";
      const targetRegion =
        regionRaw === "left" ||
        regionRaw === "right" ||
        regionRaw === "both" ||
        regionRaw === "neither"
          ? regionRaw
          : undefined;
      return {
        type: "venn",
        ...(typeof obj.title === "string" && obj.title.trim() ? { title: obj.title.trim() } : {}),
        leftLabel,
        rightLabel,
        ...(toStrList(obj.leftItems) ? { leftItems: toStrList(obj.leftItems) } : {}),
        ...(toStrList(obj.bothItems) ? { bothItems: toStrList(obj.bothItems) } : {}),
        ...(toStrList(obj.rightItems) ? { rightItems: toStrList(obj.rightItems) } : {}),
        ...(toStrList(obj.neitherItems) ? { neitherItems: toStrList(obj.neitherItems) } : {}),
        ...(typeof obj.targetItem === "string" || typeof obj.targetItem === "number"
          ? { targetItem: String(obj.targetItem).trim() }
          : {}),
        ...(targetRegion ? { targetRegion } : {}),
        ...(typeof obj.neitherLabel === "string" && obj.neitherLabel.trim()
          ? { neitherLabel: obj.neitherLabel.trim() }
          : {}),
      };
    }
    case "tally-chart": {
      const rows = (Array.isArray(obj.rows) ? obj.rows : [])
        .slice(0, 6)
        .map((r) => {
          const rec = r as Record<string, unknown>;
          return {
            label: String(rec?.label ?? "").trim(),
            count: Math.max(0, Math.min(40, Math.round(Number(rec?.count ?? rec?.value)))),
          };
        })
        .filter((r) => r.label.length > 0 && Number.isFinite(r.count));
      if (rows.length < 2) return undefined;
      return {
        type: "tally-chart",
        title: typeof obj.title === "string" ? obj.title : "Tally Chart",
        rows,
        hideTotals: obj.hideTotals !== false,
      };
    }
    case "shape": {
      const validShapes = new Set([
        "triangle",
        "square",
        "rectangle",
        "pentagon",
        "hexagon",
        "octagon",
        "cube",
        "cuboid",
        "cylinder",
        "square-pyramid",
        "symmetry-butterfly",
        "right-angle",
      ]);
      if (typeof obj.shape !== "string" || !validShapes.has(obj.shape)) return undefined;
      return {
        type: "shape",
        shape: obj.shape as Extract<SpiralQuestionVisual, { type: "shape" }>["shape"],
        dimensionLabels: Array.isArray(obj.dimensionLabels)
          ? obj.dimensionLabels.map(String).slice(0, 2)
          : undefined,
      };
    }
    case "measure": {
      const kind = obj.kind === "ruler" || obj.kind === "jug" || obj.kind === "scale" ? obj.kind : null;
      const value = Number(obj.value);
      const max = Number(obj.max);
      if (!kind || !Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return undefined;
      return {
        type: "measure",
        kind,
        value,
        max,
        unit: typeof obj.unit === "string" ? obj.unit : kind === "ruler" ? "cm" : kind === "jug" ? "ml" : "g",
        label: typeof obj.label === "string" ? obj.label : undefined,
        hideReading: obj.hideReading !== false,
      };
    }
    case "fraction-bar": {
      const totalParts = Math.max(2, Math.min(12, Math.round(Number(obj.totalParts) || 4)));
      const shadedParts = Math.max(0, Math.min(totalParts, Math.round(Number(obj.shadedParts) || 1)));
      return {
        type: "fraction-bar",
        totalParts,
        shadedParts,
        label: typeof obj.label === "string" ? obj.label : undefined,
      };
    }
    default:
      return undefined;
  }
}

/**
 * Moves redundant strategy lead-in clauses (e.g., "Use the key (1 apple = 2 pupils)."
 * or "Use the pictogram key:" or "Use partitioning to calculate mentally:") out of
 * the visible prompt and into the collapsible `hint` so pupils see only the clean
 * question until the teacher taps "Show Hint".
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
    /^(Use partitioning to (?:calculate mentally|work out))\s*[:.]\s*(.+)$/i,
    /^(Use the 10% benchmark to)\s+(.+)$/i,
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

function detectPictogramSymbolFromText(
  text: string
): Extract<SpiralQuestionVisual, { type: "pictogram" }>["symbol"] {
  const lower = text.toLowerCase();
  if (/\bapple/.test(lower)) return "apple";
  if (/\bbook/.test(lower)) return "book";
  if (/\bcircle/.test(lower)) return "circle";
  if (/\bsquare/.test(lower)) return "square";
  if (/\bsmiley|smileys|smilies|face/.test(lower)) return "smiley";
  return "star";
}

function evaluateNumberVennRule(value: number, rule: string): boolean | null {
  const r = rule.toLowerCase().trim();
  if (/\beven\b/.test(r)) return value % 2 === 0;
  if (/\bodd\b/.test(r)) return value % 2 !== 0;
  const multMatch = r.match(/multiples?\s+of\s+(\d+)/);
  if (multMatch) {
    const m = Number(multMatch[1]);
    return m > 0 ? value % m === 0 : null;
  }
  const gtMatch = r.match(/(?:greater|more|bigger|larger)\s+than\s+(\d+)|>\s*(\d+)/);
  if (gtMatch) {
    const n = Number(gtMatch[1] ?? gtMatch[2]);
    return value > n;
  }
  const ltMatch = r.match(/(?:less|fewer|smaller)\s+than\s+(\d+)|<\s*(\d+)/);
  if (ltMatch) {
    const n = Number(ltMatch[1] ?? ltMatch[2]);
    return value < n;
  }
  if (/2-digit|two-digit/.test(r)) return value >= 10 && value <= 99;
  if (/1-digit|single-digit|one-digit/.test(r)) return value >= 0 && value <= 9;
  return null;
}

function inferVennTargetRegion(
  leftLabel: string,
  rightLabel: string,
  targetItem?: string,
  answer?: string
): "left" | "right" | "both" | "neither" | undefined {
  const ans = (answer ?? "").toLowerCase();
  if (/\b(middle|overlap|both|intersection|centre|center)\b/.test(ans)) return "both";
  if (/\b(outside|neither)\b/.test(ans)) return "neither";

  const numVal = targetItem !== undefined ? Number(targetItem) : NaN;
  if (Number.isFinite(numVal)) {
    const inLeft = evaluateNumberVennRule(numVal, leftLabel);
    const inRight = evaluateNumberVennRule(numVal, rightLabel);
    if (inLeft !== null && inRight !== null) {
      if (inLeft && inRight) return "both";
      if (inLeft) return "left";
      if (inRight) return "right";
      return "neither";
    }
  }

  if (ans.includes(leftLabel.toLowerCase()) && !ans.includes(rightLabel.toLowerCase())) {
    return "left";
  }
  if (ans.includes(rightLabel.toLowerCase()) && !ans.includes(leftLabel.toLowerCase())) {
    return "right";
  }
  if (/\bleft\b/.test(ans)) return "left";
  if (/\bright\b/.test(ans)) return "right";
  return undefined;
}

/**
 * Checks whether a question prompt explicitly refers to a classroom diagram/visual
 * that should NEVER be displayed as a text-only placeholder.
 */
export function promptMentionsDiagram(prompt: string): boolean {
  const lower = prompt.toLowerCase();
  return (
    /\bpictogram\b|half[- ]?symbol|\b\d+\s+full\s+(?:stars?|apples?|circles?|squares?|smileys?|books?)\b/.test(
      lower
    ) ||
    /\bbar\s+chart\b|\bbar\s+graph\b|\bscaled\s+axis\b/.test(lower) ||
    /\bvenn\s+diagram\b|\bcarroll\s+diagram\b/.test(lower) ||
    /\btally\s+(?:chart|table)\b|\bfrequency\s+table\b/.test(lower) ||
    /\bbase-10\b|\bdienes\b|\bten-frame\b/.test(lower) ||
    /\blook at (?:this|the) (?:diagram|chart|graph|pictogram|clock|bar|shape|ruler|jug|scale|blocks)\b/.test(
      lower
    )
  );
}

/**
 * Deterministically parses or constructs a faithful inline SVG visual when a prompt
 * mentions a pictogram, bar chart, Venn diagram, tally chart, Base-10 blocks, clock,
 * coins, ten-frame, fraction bar, or rectangle without an explicit `visual` payload.
 */
export function inferFallbackVisualFromPrompt(
  prompt: string,
  answer?: string
): SpiralQuestionVisual | undefined {
  const p = prompt.trim();
  const lower = p.toLowerCase();

  // 1. VENN DIAGRAM
  if (/\bvenn\b/.test(lower)) {
    const quoted = Array.from(p.matchAll(/["“'‘]([^"”'’]{2,36})["”'’]/g)).map((m) =>
      m[1].trim()
    );
    let leftLabel = quoted[0];
    let rightLabel = quoted[1];

    if (!leftLabel || !rightLabel) {
      const forMatch = p.match(
        /venn diagram\s+(?:for|with|showing|labelled)\s+([A-Za-z0-9\s-]{3,28}?)\s+and\s+([A-Za-z0-9\s-]{3,28}?)(?:[?.!,]|$)/i
      );
      if (forMatch) {
        leftLabel = forMatch[1].trim();
        rightLabel = forMatch[2].trim();
      }
    }

    if (leftLabel && rightLabel) {
      const numTargetMatch =
        p.match(/(?:number|card|place|put|sort)\s+(\d{1,3})\b/i) ??
        p.match(/where\s+(?:would|does)\s+(\d{1,3})\s+go/i);
      const targetItem = numTargetMatch ? numTargetMatch[1] : undefined;
      const targetRegion = inferVennTargetRegion(leftLabel, rightLabel, targetItem, answer);

      return {
        type: "venn",
        title: "Sorting Venn Diagram",
        leftLabel,
        rightLabel,
        ...(targetItem ? { targetItem } : {}),
        ...(targetRegion ? { targetRegion } : {}),
        neitherLabel: "Neither",
      };
    }
  }

  // 2. PICTOGRAM
  if (
    /\bpictogram\b|half[- ]?(?:symbol|star|apple|circle|square|smiley|book)|1\s+(?:star|apple|circle|square|smiley|book|symbol)\s*=\s*\d+/i.test(
      lower
    )
  ) {
    const symbol = detectPictogramSymbolFromText(p);
    const keyMatch = p.match(
      /1\s+(?:full\s+)?(?:star|apple|circle|square|smiley|book|symbol)s?\s*=\s*(\d+)(?:\s+(house\s+points|points|pupils|books|children|votes|items|goals))?/i
    );
    const keyVal = keyMatch ? Number(keyMatch[1]) : 2;
    const keyUnit = keyMatch?.[2]?.trim() || (/\bpoints?\b/i.test(p) ? "points" : "pupils");

    // Pattern A: "5 full stars and 1 half star" -> show those exact symbols for counting
    const fullAndHalfMatch = p.match(
      /(\d+)\s+full\s+(?:stars?|apples?|circles?|squares?|smileys?|books?|symbols?)\s+and\s+(?:1\s+|a\s+)?half/i
    );
    if (fullAndHalfMatch) {
      const fullCount = Math.min(10, Number(fullAndHalfMatch[1]));
      const val = fullCount * keyVal + keyVal / 2;
      return {
        type: "pictogram",
        title: keyUnit === "points" ? "House Points" : "Class Pictogram",
        keyVal,
        keyUnit,
        symbol,
        rows: [{ label: "Total Shown", value: val }],
      };
    }

    // Pattern B: "saw 4 stars on a pictogram (Key: 1 star = 5)" -> show those 4 symbols
    const sawCountMatch = p.match(
      /(?:saw|shown by|counts?|has|shows)\s+(\d+)\s+(?:full\s+)?(?:stars?|apples?|circles?|squares?|smileys?|books?|symbols?)/i
    );
    if (sawCountMatch) {
      const count = Math.min(10, Number(sawCountMatch[1]));
      const val = count * keyVal;
      return {
        type: "pictogram",
        title: keyUnit === "points" ? "House Points" : "Class Pictogram",
        keyVal,
        keyUnit,
        symbol,
        rows: [{ label: "Row Shown", value: val }],
      };
    }

    // Pattern C: "how many stars represent 35 points?" or "how many symbols to show 9 pupils?"
    // Avoid spoiling the answer: show two clean reference rows with the exact symbol & key!
    const targetTotalMatch = p.match(/(?:represent|show|make)\s+(\d+)\s+(?:points|pupils|books|items|goals)?/i);
    const targetTotal = targetTotalMatch ? Number(targetTotalMatch[1]) : null;
    const refVal1 = keyVal * 2;
    const refVal2 = keyVal * 3;
    return {
      type: "pictogram",
      title: targetTotal ? `Target: ${targetTotal} ${keyUnit}` : "Class Pictogram",
      keyVal,
      keyUnit,
      symbol,
      rows: [
        { label: "Example A", value: refVal1 },
        { label: "Example B", value: refVal2 },
      ],
    };
  }

  // 3. TALLY CHART / FREQUENCY TABLE
  if (/\btally\b|\bfrequency table\b/.test(lower)) {
    const pairMatches = Array.from(p.matchAll(/\b([A-Z][a-z]{2,14})\s*:\s*(\d{1,2})\b/g));
    if (pairMatches.length >= 2) {
      return {
        type: "tally-chart",
        title: "Class Tally Chart",
        rows: pairMatches.slice(0, 5).map((m) => ({
          label: m[1],
          count: Number(m[2]),
        })),
        hideTotals: true,
      };
    }
  }

  // 4. BAR CHART / SCALED AXIS
  if (/\bbar\s+chart\b|\bbar\s+graph\b|\bscaled\s+(?:bar|axis)\b/.test(lower)) {
    // Pattern A: explicit halfway question like "axis going up in 2s, halfway between 12 and 14"
    const stepMatch =
      p.match(/(?:up in|step of|steps of|scale of)\s+(\d+)s?\b/i) ??
      p.match(/axis.*?(\d+)s\b/i);
    const betweenMatch = p.match(/between\s+(\d+)\s+and\s+(\d+)/i);
    const valueOfMatch = p.match(/value\s+of\s+(\d+)/i);

    if (betweenMatch) {
      const a = Number(betweenMatch[1]);
      const b = Number(betweenMatch[2]);
      const step = stepMatch ? Number(stepMatch[1]) : Math.max(2, Math.abs(b - a));
      const mid = (a + b) / 2;
      return {
        type: "bar-chart",
        title: "Reading a Scaled Axis",
        unit: "units",
        axisStep: step,
        hideValues: true,
        bars: [
          { label: "Bar A", value: Math.max(step, Math.min(a, b) - step), color: "#0D9488" },
          { label: "Bar B (?)", value: mid, color: "#F59E0B" },
          { label: "Bar C", value: Math.max(a, b), color: "#3B82F6" },
        ],
      };
    }

    if (stepMatch && valueOfMatch) {
      const step = Number(stepMatch[1]);
      const targetVal = Number(valueOfMatch[1]);
      return {
        type: "bar-chart",
        title: "Scaled Bar Chart",
        unit: "units",
        axisStep: step,
        hideValues: true,
        bars: [
          { label: "Team A", value: Math.max(step, targetVal - step), color: "#0D9488" },
          { label: "Team B", value: targetVal, color: "#F59E0B" },
          { label: "Team C", value: targetVal + step, color: "#3B82F6" },
        ],
      };
    }

    // Pattern B: explicit Label: N pairs
    const pairMatches = Array.from(p.matchAll(/\b([A-Z][a-z0-9]{1,12})\s*:\s*(\d{1,3})\b/g));
    if (pairMatches.length >= 2) {
      return {
        type: "bar-chart",
        title: "Class Bar Chart",
        unit: "pupils",
        hideValues: true,
        bars: pairMatches.slice(0, 5).map((m) => ({
          label: m[1],
          value: Number(m[2]),
        })),
      };
    }
  }

  // 5. TEN-FRAME
  const tenFrameMatch = p.match(/ten-frame.*?(\d{1,2})\s*\+\s*(\d{1,2})/i);
  if (tenFrameMatch) {
    const a = Number(tenFrameMatch[1]);
    const b = Number(tenFrameMatch[2]);
    if (a >= 1 && b >= 1 && a + b <= 20) {
      return { type: "ten-frame", red: a, yellow: b, frames: a + b > 10 ? 2 : 1 };
    }
  }

  // 6. UK COINS
  if (/coin|pence|how much/i.test(lower) && /\d+p\s*\+\s*\d+p/i.test(p)) {
    const validCoins = new Set(["1p", "2p", "5p", "10p", "20p", "50p", "£1", "£2"]);
    const found = (p.match(/(?:£\d|\d+p)/gi) ?? [])
      .map((c) => c.toLowerCase().replace("£", "£"))
      .filter((c) => validCoins.has(c)) as Array<
      "1p" | "2p" | "5p" | "10p" | "20p" | "50p" | "£1" | "£2"
    >;
    if (found.length >= 2) {
      return { type: "uk-coins", coins: found };
    }
  }

  // 7. ANALOGUE CLOCK
  if (/clock|time/.test(lower)) {
    const halfMatch = lower.match(/half past (\d{1,2})/);
    if (halfMatch) return { type: "clock", hour: Number(halfMatch[1]), minute: 30 };
    const qPastMatch = lower.match(/quarter past (\d{1,2})/);
    if (qPastMatch) return { type: "clock", hour: Number(qPastMatch[1]), minute: 15 };
    const qToMatch = lower.match(/quarter to (\d{1,2})/);
    if (qToMatch) {
      const h = Number(qToMatch[1]);
      return { type: "clock", hour: h === 1 ? 12 : h - 1, minute: 45 };
    }
    const digitalMatch = p.match(/\b(\d{1,2}):(\d{2})\b/);
    if (digitalMatch && !/between .* and/i.test(lower)) {
      const h = Number(digitalMatch[1]) % 12 || 12;
      const m = Number(digitalMatch[2]);
      if (m >= 0 && m < 60) {
        return { type: "clock", hour: h, minute: m };
      }
    }
  }

  // 8. BASE-10 BLOCKS
  if (/base-10|dienes|partition/i.test(lower)) {
    const htoMatch = lower.match(/(\d)\s+hundreds?.*?(\d)\s+tens?.*?(\d)\s+(?:ones?|units?)/);
    if (htoMatch) {
      return {
        type: "base-10",
        hundreds: Number(htoMatch[1]),
        tens: Number(htoMatch[2]),
        ones: Number(htoMatch[3]),
      };
    }
    const numMatch = p.match(/\b([1-6])(\d)(\d)\b/);
    if (numMatch) {
      return {
        type: "base-10",
        hundreds: Number(numMatch[1]),
        tens: Number(numMatch[2]),
        ones: Number(numMatch[3]),
      };
    }
  }

  // 9. FRACTION BAR
  const fracMatch = p.match(/\b([1-7])\/([2-8])\b/);
  if (fracMatch && /fraction|shaded|of\b/i.test(lower) && !/equivalent|compare|larger/i.test(lower)) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (num < den) {
      return { type: "fraction-bar", totalParts: den, shadedParts: num };
    }
  }

  // 10. RECTANGLE DIMENSIONS
  const rectMatch = p.match(/rectangle.*?(\d+)\s*cm\s*(?:by|long and)\s*(\d+)\s*cm/i);
  if (rectMatch) {
    return {
      type: "shape",
      shape: "rectangle",
      dimensionLabels: [`${rectMatch[1]} cm`, `${rectMatch[2]} cm`],
    };
  }

  return undefined;
}

/**
 * Validates that any prompt referring to a diagram has a concrete `SpiralQuestionVisual`,
 * automatically constructing a faithful fallback visual if one was omitted.
 */
export function ensureVisualForPrompt(
  prompt: string,
  answer: string | undefined,
  existingVisual?: SpiralQuestionVisual
): { visual?: SpiralQuestionVisual; missingRequiredVisual: boolean } {
  if (existingVisual) {
    return { visual: existingVisual, missingRequiredVisual: false };
  }
  const inferred = inferFallbackVisualFromPrompt(prompt, answer);
  if (inferred) {
    return { visual: inferred, missingRequiredVisual: false };
  }
  return {
    visual: undefined,
    missingRequiredVisual: promptMentionsDiagram(prompt),
  };
}

/**
 * Resolves the modality, clean prompt, optional collapsible hint, and visual diagram
 * for any SpiralQuestion. Automatically constructs matching fallback diagrams for
 * prompts mentioning pictograms, bar charts, Venn diagrams, tally charts, or Base-10
 * blocks so text-only placeholders never appear on the pupil board.
 */
export function resolveQuestionDisplay(q: SpiralQuestion): {
  verifiedTopicTag: string;
  modality: QuestionModality;
  visual?: SpiralQuestionVisual;
  cleanPrompt: string;
  hint?: string;
} {
  const verifiedTopicTag = verifyTopicTag(q.prompt, q.topicTag);
  const { prompt: cleanPrompt, hint } = splitLeadInStrategyHint(q.prompt, q.hint);
  const { visual } = ensureVisualForPrompt(q.prompt, q.answer, q.visual);

  if (visual) {
    return {
      verifiedTopicTag,
      modality: q.modality && q.modality !== "text"
        ? q.modality
        : cleanPrompt.length <= 58
        ? "visual"
        : "hybrid",
      visual,
      cleanPrompt,
      ...(hint ? { hint } : {}),
    };
  }

  return {
    verifiedTopicTag,
    modality: "text",
    visual: undefined,
    cleanPrompt,
    ...(hint ? { hint } : {}),
  };
}

export type QuestionOrigin = "today" | "prior";

export interface EnrichedLessonQuestion {
  question: SpiralQuestion;
  origin: QuestionOrigin;
  sectionLabel: string;
  verifiedTopicTag: string;
  modality: QuestionModality;
  visual?: SpiralQuestionVisual;
  cleanPrompt: string;
  hint?: string;
}

/**
 * Computes a scenario signature used to prevent consecutive Show-Me questions from
 * repeating the exact same scenario or diagram template back to back (e.g., two
 * "Even Numbers" / "Multiples of 5" Venn diagrams or two identical chart setups).
 */
function getQuestionScenarioSignature(item: EnrichedLessonQuestion): {
  scenarioKey: string;
  templateKey: string;
} {
  const v = item.visual;
  if (v) {
    switch (v.type) {
      case "venn": {
        const pair = [v.leftLabel, v.rightLabel]
          .map((s) => s.toLowerCase().trim())
          .sort()
          .join("|");
        return { scenarioKey: `venn:${pair}`, templateKey: "venn" };
      }
      case "pictogram": {
        const rowKey = v.rows
          .map((r) => r.label.toLowerCase().trim())
          .sort()
          .join("|");
        return {
          scenarioKey: `pictogram:${v.title.toLowerCase().trim()}:${rowKey}`,
          templateKey: `pictogram:${v.symbol}`,
        };
      }
      case "bar-chart": {
        const barKey = v.bars
          .map((b) => b.label.toLowerCase().trim())
          .sort()
          .join("|");
        return {
          scenarioKey: `bar-chart:${v.title.toLowerCase().trim()}:${barKey}`,
          templateKey: `bar-chart:${v.orientation ?? "vertical"}`,
        };
      }
      case "tally-chart": {
        return {
          scenarioKey: `tally-chart:${v.title.toLowerCase().trim()}`,
          templateKey: "tally-chart",
        };
      }
      case "shape":
        return { scenarioKey: `shape:${v.shape}`, templateKey: "shape" };
      default:
        return {
          scenarioKey: `${v.type}:${item.verifiedTopicTag.toLowerCase()}`,
          templateKey: v.type,
        };
    }
  }

  const domain = detectMathDomain(item.cleanPrompt);
  const quoted = Array.from(item.cleanPrompt.matchAll(/["“'‘]([^"”'’]{2,32})["”'’]/g))
    .map((m) => m[1].toLowerCase().trim())
    .sort()
    .join("|");
  return {
    scenarioKey: quoted
      ? `text:${domain}:${quoted}`
      : `text:${domain}:${item.verifiedTopicTag.toLowerCase()}`,
    templateKey: `text:${domain}`,
  };
}

/**
 * Deduplicates near-identical prompts and reorders questions so NO two consecutive
 * questions repeat the exact same scenario or identical diagram template when variety
 * is available in the pool.
 */
export function diversifyQuestionSequence(
  items: EnrichedLessonQuestion[],
  pinFirstItem = false
): EnrichedLessonQuestion[] {
  if (items.length <= 1) return items;

  // Step 1: Drop exact normalised prompt duplicates (keeping the first occurrence)
  const seenPrompts = new Set<string>();
  const unique: EnrichedLessonQuestion[] = [];
  for (const item of items) {
    const norm = item.cleanPrompt.toLowerCase().replace(/\s+/g, " ").trim();
    if (seenPrompts.has(norm)) continue;
    seenPrompts.add(norm);
    unique.push(item);
  }

  if (unique.length <= 2) return unique;

  const remaining = [...unique];
  const ordered: EnrichedLessonQuestion[] = [];

  if (pinFirstItem) {
    ordered.push(remaining.shift()!);
  } else {
    ordered.push(remaining.shift()!);
  }

  while (remaining.length > 0) {
    const prevSig = getQuestionScenarioSignature(ordered[ordered.length - 1]);

    // Tier 1: Different scenarioKey AND different templateKey
    let pickIdx = remaining.findIndex((cand) => {
      const sig = getQuestionScenarioSignature(cand);
      return sig.scenarioKey !== prevSig.scenarioKey && sig.templateKey !== prevSig.templateKey;
    });

    // Tier 2: Different scenarioKey (even if same broad template, e.g. a Pictogram-only lesson with different themes)
    if (pickIdx === -1) {
      pickIdx = remaining.findIndex((cand) => {
        const sig = getQuestionScenarioSignature(cand);
        return sig.scenarioKey !== prevSig.scenarioKey;
      });
    }

    // Tier 3: Fallback to next in line
    if (pickIdx === -1) {
      pickIdx = 0;
    }

    ordered.push(remaining.splice(pickIdx, 1)[0]);
  }

  return ordered;
}

/**
 * Builds the balanced spiral question pool for the dedicated Questions page.
 * - "today": Core Focus + Stretch & Reasoning (Today's Topic), deduplicated & diversified
 * - "prior": Varied Prior Topic Retrieval
 * - "mixed": Intelligently interleaved spiral order balancing Today's Topic and Prior Topics
 */
export function buildEnrichedQuestionList(
  bank: SpiralQuestionBank,
  mix: "mixed" | "today" | "prior"
): EnrichedLessonQuestion[] {
  const enrich = (
    q: SpiralQuestion,
    origin: QuestionOrigin,
    sectionLabel: string
  ): EnrichedLessonQuestion => {
    const display = resolveQuestionDisplay(q);
    return {
      question: q,
      origin,
      sectionLabel,
      verifiedTopicTag: display.verifiedTopicTag,
      modality: display.modality,
      visual: display.visual,
      cleanPrompt: display.cleanPrompt,
      ...(display.hint ? { hint: display.hint } : {}),
    };
  };

  const priorList = diversifyQuestionSequence(
    bank.warmupRetrieval.map((q) => enrich(q, "prior", "Prior Topic"))
  );
  const coreList = bank.coreFocus.map((q) =>
    enrich(q, "today", "Today's Topic · Core")
  );
  const stretchList = bank.stretchReasoning.map((q) =>
    enrich(q, "today", "Today's Topic · Stretch")
  );

  const todayRaw: EnrichedLessonQuestion[] = [];
  // Interleave core and stretch naturally (2 core, 1 stretch) so stretch appears throughout
  let cIdx = 0;
  let sIdx = 0;
  while (cIdx < coreList.length || sIdx < stretchList.length) {
    if (cIdx < coreList.length) todayRaw.push(coreList[cIdx++]);
    if (cIdx < coreList.length) todayRaw.push(coreList[cIdx++]);
    if (sIdx < stretchList.length) todayRaw.push(stretchList[sIdx++]);
  }
  const todayCombined = diversifyQuestionSequence(todayRaw, true);

  if (mix === "today") return todayCombined;
  if (mix === "prior") return priorList;

  // Mixed mode: balanced spiral rhythm (Prior -> Today -> Today -> Prior -> Today...)
  const mixedRaw: EnrichedLessonQuestion[] = [];
  let pIdx = 0;
  let tIdx = 0;
  while (pIdx < priorList.length || tIdx < todayCombined.length) {
    if (pIdx < priorList.length) mixedRaw.push(priorList[pIdx++]);
    if (tIdx < todayCombined.length) mixedRaw.push(todayCombined[tIdx++]);
    if (tIdx < todayCombined.length) mixedRaw.push(todayCombined[tIdx++]);
  }
  return diversifyQuestionSequence(mixedRaw);
}
