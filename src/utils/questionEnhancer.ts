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
      return {
        type: "bar-chart",
        title: typeof obj.title === "string" ? obj.title : "Class Survey",
        unit: typeof obj.unit === "string" ? obj.unit : "pupils",
        bars,
        hideValues: obj.hideValues !== false,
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
      if (rows.length < 2) return undefined;
      const sym =
        obj.symbol === "apple" || obj.symbol === "book" || obj.symbol === "circle"
          ? obj.symbol
          : "star";
      const keyVal = [1, 2, 5, 10].includes(Number(obj.keyVal)) ? Number(obj.keyVal) : 2;
      return {
        type: "pictogram",
        title: typeof obj.title === "string" ? obj.title : "Pictogram",
        keyVal,
        symbol: sym,
        rows,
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
 * Resolves the modality and optional visual diagram for any SpiralQuestion.
 * Preserves explicit visuals, and gently enriches legacy saved text questions that
 * explicitly refer to concrete classroom diagrams (clocks, coins, ten-frames, fractions, etc.)
 * while leaving genuine words/numbers-only prompts as clean "text" modality.
 */
export function resolveQuestionDisplay(q: SpiralQuestion): {
  verifiedTopicTag: string;
  modality: QuestionModality;
  visual?: SpiralQuestionVisual;
} {
  const verifiedTopicTag = verifyTopicTag(q.prompt, q.topicTag);

  if (q.visual) {
    return {
      verifiedTopicTag,
      modality: q.modality ?? (q.prompt.trim().length <= 58 ? "visual" : "hybrid"),
      visual: q.visual,
    };
  }

  // Gentle inference for legacy saved localStorage questions so teachers see multi-modal variety immediately
  const p = q.prompt;
  const lower = p.toLowerCase();

  // Ten-frame addition prompt like "Use a ten-frame to bridge through 10: 8 + 5 = ?"
  const tenFrameMatch = p.match(/ten-frame.*?(\d{1,2})\s*\+\s*(\d{1,2})/i);
  if (tenFrameMatch) {
    const a = Number(tenFrameMatch[1]);
    const b = Number(tenFrameMatch[2]);
    if (a >= 1 && b >= 1 && a + b <= 20) {
      return {
        verifiedTopicTag,
        modality: "hybrid",
        visual: { type: "ten-frame", red: a, yellow: b, frames: a + b > 10 ? 2 : 1 },
      };
    }
  }

  // Explicit UK coin sums like "20p + 10p + 5p"
  if (/coin|pence|how much/i.test(lower) && /\d+p\s*\+\s*\d+p/i.test(p)) {
    const validCoins = new Set(["1p", "2p", "5p", "10p", "20p", "50p", "£1", "£2"]);
    const found = (p.match(/(?:£\d|\d+p)/gi) ?? [])
      .map((c) => c.toLowerCase().replace("£", "£"))
      .filter((c) => validCoins.has(c)) as Array<
      "1p" | "2p" | "5p" | "10p" | "20p" | "50p" | "£1" | "£2"
    >;
    if (found.length >= 2) {
      return {
        verifiedTopicTag,
        modality: "hybrid",
        visual: { type: "uk-coins", coins: found },
      };
    }
  }

  // Clock reading prompts like "half past 3" or "quarter past 7" or "4:15"
  if (/clock|time/.test(lower)) {
    const halfMatch = lower.match(/half past (\d{1,2})/);
    if (halfMatch) {
      return {
        verifiedTopicTag,
        modality: "hybrid",
        visual: { type: "clock", hour: Number(halfMatch[1]), minute: 30 },
      };
    }
    const qPastMatch = lower.match(/quarter past (\d{1,2})/);
    if (qPastMatch) {
      return {
        verifiedTopicTag,
        modality: "hybrid",
        visual: { type: "clock", hour: Number(qPastMatch[1]), minute: 15 },
      };
    }
    const qToMatch = lower.match(/quarter to (\d{1,2})/);
    if (qToMatch) {
      const h = Number(qToMatch[1]);
      return {
        verifiedTopicTag,
        modality: "hybrid",
        visual: { type: "clock", hour: h === 1 ? 12 : h - 1, minute: 45 },
      };
    }
    const digitalMatch = p.match(/\b(\d{1,2}):(\d{2})\b/);
    if (digitalMatch && !/between .* and/i.test(lower)) {
      const h = Number(digitalMatch[1]) % 12 || 12;
      const m = Number(digitalMatch[2]);
      if (m >= 0 && m < 60) {
        return {
          verifiedTopicTag,
          modality: "hybrid",
          visual: { type: "clock", hour: h, minute: m },
        };
      }
    }
  }

  // Base-10 place value prompt with a 3-digit number
  if (/base-10|partition/i.test(lower)) {
    const numMatch = p.match(/\b([1-6])(\d)(\d)\b/);
    if (numMatch) {
      return {
        verifiedTopicTag,
        modality: "hybrid",
        visual: {
          type: "base-10",
          hundreds: Number(numMatch[1]),
          tens: Number(numMatch[2]),
          ones: Number(numMatch[3]),
        },
      };
    }
  }

  // Simple fraction bar visual when prompt mentions a single fraction like 3/4 or 2/5
  const fracMatch = p.match(/\b([1-7])\/([2-8])\b/);
  if (fracMatch && /fraction|shaded|of\b/i.test(lower) && !/equivalent|compare|larger/i.test(lower)) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (num < den) {
      return {
        verifiedTopicTag,
        modality: "hybrid",
        visual: { type: "fraction-bar", totalParts: den, shadedParts: num },
      };
    }
  }

  // Rectangle perimeter / area dimension visual
  const rectMatch = p.match(/rectangle.*?(\d+)\s*cm\s*(?:by|long and)\s*(\d+)\s*cm/i);
  if (rectMatch) {
    return {
      verifiedTopicTag,
      modality: "hybrid",
      visual: {
        type: "shape",
        shape: "rectangle",
        dimensionLabels: [`${rectMatch[1]} cm`, `${rectMatch[2]} cm`],
      },
    };
  }

  // Default: genuine Words / Numbers only question
  return {
    verifiedTopicTag,
    modality: "text",
    visual: undefined,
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
}

/**
 * Builds the balanced spiral question pool for the dedicated Questions page.
 * - "today": Core Focus + Stretch & Reasoning (Today's Topic)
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
    };
  };

  const priorList = bank.warmupRetrieval.map((q) =>
    enrich(q, "prior", "Prior Topic")
  );
  const coreList = bank.coreFocus.map((q) =>
    enrich(q, "today", "Today's Topic · Core")
  );
  const stretchList = bank.stretchReasoning.map((q) =>
    enrich(q, "today", "Today's Topic · Stretch")
  );

  const todayCombined: EnrichedLessonQuestion[] = [];
  // Interleave core and stretch naturally (2 core, 1 stretch) so stretch appears throughout
  let cIdx = 0;
  let sIdx = 0;
  while (cIdx < coreList.length || sIdx < stretchList.length) {
    if (cIdx < coreList.length) todayCombined.push(coreList[cIdx++]);
    if (cIdx < coreList.length) todayCombined.push(coreList[cIdx++]);
    if (sIdx < stretchList.length) todayCombined.push(stretchList[sIdx++]);
  }

  if (mix === "today") return todayCombined;
  if (mix === "prior") return priorList;

  // Mixed mode: balanced spiral rhythm (Prior -> Today -> Today -> Prior -> Today...)
  const mixed: EnrichedLessonQuestion[] = [];
  let pIdx = 0;
  let tIdx = 0;
  while (pIdx < priorList.length || tIdx < todayCombined.length) {
    if (pIdx < priorList.length) mixed.push(priorList[pIdx++]);
    if (tIdx < todayCombined.length) mixed.push(todayCombined[tIdx++]);
    if (tIdx < todayCombined.length) mixed.push(todayCombined[tIdx++]);
  }
  return mixed;
}
