import {
  LessonPlan,
  SpiralQuestion,
  SpiralQuestionBank,
  StructuredHandsOnPlan,
  StructuredShowMePlan,
  StructuredWarmUpPlan,
  SupportGroup,
  TOOL_LABELS,
} from "../types";
import {
  detectEvaluationTopic,
  resolveGroupYearBand,
} from "./evaluationChips";
import { verifyTopicTag } from "./questionEnhancer";

/**
 * Resolves a rich, interactive Warm-Up Retrieval starter for ANY lesson —
 * using Gemini's `structuredWarmUp` if present, or synthesising a high-impact
 * topic- and age-matched fallback for older lessons already saved in localStorage.
 */
export function resolveWarmUpPlan(
  group: Pick<SupportGroup, "name" | "pupils">,
  lesson: LessonPlan,
  dayIdx = 0
): StructuredWarmUpPlan {
  if (lesson.structuredWarmUp && lesson.structuredWarmUp.prompt.trim()) {
    return lesson.structuredWarmUp;
  }

  const { band } = resolveGroupYearBand(group);
  const isLower = band === "lower";
  const shift = dayIdx % 3;
  const topic = detectEvaluationTopic(
    lesson.title,
    lesson.targetStrand,
    lesson.recommendedTool,
    lesson.niObjective,
    band
  );

  // If the lesson has pre-loaded pictogram/bar chart data, build a matching flashcard directly from it!
  const dv = lesson.visualConfig?.dataVisualizer;
  const dvCategories = dv?.categories;
  if (dv && dvCategories && dvCategories.length > 0) {
    const rows = dvCategories.slice(0, 4).map((c) => ({
      label: c.label,
      value: c.value,
    }));
    const topRow = rows.reduce((best, r) => (r.value > best.value ? r : best), rows[0]);
    const total = rows.reduce((s, r) => s + r.value, 0);
    if (dv.chartType === "pictogram") {
      const keyVal = dv.pictogramKey ?? 2;
      const sym =
        dv.pictogramSymbol === "apple" ||
        dv.pictogramSymbol === "book" ||
        dv.pictogramSymbol === "circle"
          ? dv.pictogramSymbol
          : "star";
      return {
        prompt: `Quick Flash: Look carefully at the pictogram key (1 symbol = ${keyVal}). How many did ${topRow.label} score, and what is the total altogether?`,
        answer: `${topRow.label}: ${topRow.value} · Total: ${total}`,
        flashMode: true,
        flashLabel: "Pictogram Flashcard",
        visual: {
          type: "pictogram",
          title: dv.title || "Warm-Up Pictogram",
          keyVal,
          symbol: sym,
          rows,
        },
        revealSteps: [
          `Check the key first: 1 full symbol = ${keyVal}, so a half symbol = ${keyVal / 2}.`,
          ...rows.map((r) => `${r.label} = ${r.value}`),
          `Total altogether = ${rows.map((r) => r.value).join(" + ")} = ${total}.`,
        ],
      };
    }
    return {
      prompt: `Quick Flash: Read the scaled axis on this chart. What is the highest value (${topRow.label}) and the total across all bars?`,
      answer: `Highest: ${topRow.label} (${topRow.value}) · Total: ${total}`,
      flashMode: true,
      flashLabel: "Bar Chart Flashcard",
      visual: {
        type: "bar-chart",
        title: dv.title || "Warm-Up Bar Chart",
        unit: dv.yAxisLabel || "pupils",
        bars: rows,
        hideValues: true,
      },
      revealSteps: [
        `Read each bar carefully against the vertical scale.`,
        ...rows.map((r) => `${r.label}: ${r.value}`),
        `Combined total = ${total}.`,
      ],
    };
  }

  switch (topic) {
    case "handling-data":
      return {
        prompt: isLower
          ? `Pictogram Flash: Look at the key (1 star = 2). How many stars did Blue Team earn?`
          : `Pictogram Flash: Look at the key (1 book = 4). How many books were read on Monday and Tuesday altogether?`,
        answer: isLower ? `10 stars (5 full stars × 2)` : `30 books (12 + 18)`,
        flashMode: true,
        flashLabel: "Pictogram Flashcard",
        visual: isLower
          ? {
              type: "pictogram",
              title: "House Stars Warm-Up",
              keyVal: 2,
              symbol: "star",
              rows: [
                { label: "Red Team", value: 6 },
                { label: "Blue Team", value: 10 },
                { label: "Green Team", value: 7 },
              ],
            }
          : {
              type: "pictogram",
              title: "Library Books Read",
              keyVal: 4,
              symbol: "book",
              rows: [
                { label: "Monday", value: 12 },
                { label: "Tuesday", value: 18 },
                { label: "Wednesday", value: 10 },
              ],
            },
        revealSteps: isLower
          ? [
              `Key check: each full star counts for 2.`,
              `Blue Team shows 5 full stars → 5 × 2 = 10 stars.`,
              `Bonus: Green Team has 3 full + 1 half star = 7 stars.`,
            ]
          : [
              `Key check: 1 full book = 4, so half a book = 2.`,
              `Monday = 3 full books = 12; Tuesday = 4 full + 1 half = 18.`,
              `Combined total = 12 + 18 = 30 books.`,
            ],
      };

    case "coordinates-compass":
      return {
        prompt: isLower
          ? `Quick Starter: You start at (2, 1) facing North. Move 3 squares right — what are your new coordinates, and which way do you face after a quarter turn clockwise?`
          : `Quick Starter: Three vertices of a rectangle sit at (1, 2), (6, 2), and (6, 5). Write the 4th vertex on your whiteboard — and state the compass direction 135° clockwise from North.`,
        answer: isLower
          ? `(5, 1) and facing East`
          : `4th vertex: (1, 5) · Compass: South-East`,
        flashMode: false,
        flashLabel: "Coordinates & Compass Starter",
        visual: {
          type: "shape",
          shape: "rectangle",
          dimensionLabels: isLower ? ["3 right", "1 up"] : ["x: 1 to 6", "y: 2 to 5"],
        },
        revealSteps: isLower
          ? [
              `Coordinates always go along x first, then up y.`,
              `Moving 3 right increases x from 2 to 5 → (5, 1).`,
              `One quarter turn clockwise from North lands on East.`,
            ]
          : [
              `Match the x-coordinate of (1, 2) with the y-coordinate of (6, 5) → (1, 5).`,
              `Each 45° clockwise step moves one 8-point compass division.`,
              `135° = 3 × 45°: North → NE → East → South-East.`,
            ],
      };

    case "symmetry":
      return {
        prompt: `Mirror Flash: Study the dashed mirror line. How many lines of symmetry does a square have compared to a non-square rectangle?`,
        answer: `Square: 4 lines · Non-square rectangle: 2 lines`,
        flashMode: true,
        flashLabel: "Symmetry Flashcard",
        visual: { type: "shape", shape: "symmetry-butterfly" },
        revealSteps: [
          `A true line of symmetry folds both halves so every corner matches exactly.`,
          `A square folds vertically, horizontally, and across BOTH diagonals (4 lines).`,
          `A non-square rectangle folds vertically and horizontally ONLY (2 lines).`,
        ],
      };

    case "ratio-percent":
      return {
        prompt: `Benchmark Bar Flash: The whole bar represents £${120 + shift * 40}. Use 50%, 25%, and 10% benchmarks to find 75% and 10% on your whiteboard.`,
        answer: `75% = £${((120 + shift * 40) * 3) / 4} · 10% = £${(120 + shift * 40) / 10}`,
        flashMode: true,
        flashLabel: "Percentage Bar Flash",
        visual: {
          type: "fraction-bar",
          totalParts: 4,
          shadedParts: 3,
          label: `Whole bar = £${120 + shift * 40} (100%)`,
        },
        revealSteps: [
          `100% = £${120 + shift * 40}. Half (50%) = £${(120 + shift * 40) / 2}.`,
          `One quarter (25%) = £${(120 + shift * 40) / 4}, so 3 quarters (75%) = £${((120 + shift * 40) * 3) / 4}.`,
          `Divide by 10 to find 10% = £${(120 + shift * 40) / 10}.`,
        ],
      };

    case "fractions-decimals":
      return {
        prompt: isLower
          ? `Fraction Strip Flash: Compare both strips. What fraction of Strip A is shaded, and what equivalent fraction is shown on Strip B?`
          : `Fraction Bar Flash: The whole bar equals ${48 + shift * 8}. Find 1/4 first, then calculate 3/4 of the whole.`,
        answer: isLower
          ? `1/2 = 2/4 (equivalent)`
          : `1/4 = ${12 + shift * 2}, so 3/4 = ${36 + shift * 6}`,
        flashMode: true,
        flashLabel: "Fraction Strip Flash",
        visual: isLower
          ? {
              type: "fraction-bar",
              totalParts: 2,
              shadedParts: 1,
              label: "Strip A",
              secondBar: { totalParts: 4, shadedParts: 2, label: "Strip B" },
            }
          : {
              type: "fraction-bar",
              totalParts: 4,
              shadedParts: 3,
              label: `Whole = ${48 + shift * 8}`,
            },
        revealSteps: isLower
          ? [
              `Strip A is split into 2 equal parts with 1 shaded → 1/2.`,
              `Strip B is split into 4 equal parts with 2 shaded → 2/4.`,
              `Both shade the exact same length, so 1/2 = 2/4.`,
            ]
          : [
              `Divide the whole by the denominator: ${48 + shift * 8} ÷ 4 = ${12 + shift * 2}.`,
              `Multiply one part by the numerator: ${12 + shift * 2} × 3 = ${36 + shift * 6}.`,
            ],
      };

    case "time-clocks": {
      const hr = (isLower ? 3 : 7) + shift;
      const min = isLower ? 15 : 45;
      return {
        prompt: `Clock Flash: Read the hands quickly! Write the time in words AND digital format on your whiteboard.`,
        answer: isLower
          ? `Quarter past ${hr} (${hr}:15)`
          : `Quarter to ${hr + 1} (${hr}:45)`,
        flashMode: true,
        flashLabel: "Clock Flashcard",
        visual: { type: "clock", hour: hr, minute: min },
        revealSteps: [
          `Check the minute hand first: pointing at ${min === 15 ? "3 (15 mins past)" : "9 (45 mins past / 15 mins to)"}.`,
          `Check the hour hand: just ${min === 15 ? `past ${hr}` : `before ${hr + 1}`}.`,
          `Digital time: ${hr}:${String(min).padStart(2, "0")}.`,
        ],
      };
    }

    case "uk-money":
      return {
        prompt: isLower
          ? `Coin Flash: Count the UK coins quickly! What is the total, and how much change would you get from £1?`
          : `Money Flash: Count the UK notes and coins. What is the total, and how much more is needed to make £10.00?`,
        answer: isLower ? `Total: 65p · Change from £1: 35p` : `Total: £7.70 · Needed to £10: £2.30`,
        flashMode: true,
        flashLabel: "UK Coins Flashcard",
        visual: isLower
          ? { type: "uk-coins", coins: ["50p", "10p", "5p"] }
          : { type: "uk-coins", coins: ["£5", "£2", "50p", "20p"] },
        revealSteps: isLower
          ? [
              `Start with the largest coin: 50p + 10p = 60p, then + 5p = 65p.`,
              `Count on to £1 (100p): 65p + 5p = 70p, + 30p = 100p → 35p change.`,
            ]
          : [
              `Add notes/pounds first: £5 + £2 = £7.00.`,
              `Add silver coins: 50p + 20p = 70p → £7.70 total.`,
              `Count on to £10: + 30p = £8.00, + £2 = £10.00 → £2.30.`,
            ],
      };

    case "area-perimeter":
      return {
        prompt: `Rectangle Flash: Calculate BOTH the perimeter and the area of this rectangle on your whiteboard.`,
        answer: `Perimeter = ${28 + shift * 2} cm · Area = ${(8 + shift) * 6} cm²`,
        flashMode: true,
        flashLabel: "Rectangle Flash",
        visual: {
          type: "shape",
          shape: "rectangle",
          dimensionLabels: [`${8 + shift} cm`, "6 cm"],
        },
        revealSteps: [
          `Perimeter goes all the way around: (${8 + shift} + 6) × 2 = ${28 + shift * 2} cm.`,
          `Area counts the squares inside: ${8 + shift} × 6 = ${(8 + shift) * 6} cm².`,
        ],
      };

    case "metric-measures":
      return {
        prompt: `Scale Flash: Read the measuring jug carefully. How many millilitres are shown, and how much more is needed to reach 1 litre (1000 ml)?`,
        answer: `Shown: ${600 + shift * 100} ml · Needed: ${400 - shift * 100} ml`,
        flashMode: true,
        flashLabel: "Measuring Jug Flash",
        visual: {
          type: "measure",
          kind: "jug",
          value: 600 + shift * 100,
          max: 1000,
          unit: "ml",
          label: "Warm-Up Jug",
          hideReading: true,
        },
        revealSteps: [
          `Check the labelled intervals up to 1000 ml (1 litre).`,
          `Water sits at ${600 + shift * 100} ml.`,
          `1000 ml − ${600 + shift * 100} ml = ${400 - shift * 100} ml needed.`,
        ],
      };

    case "angles":
    case "shape-properties":
      return {
        prompt: isLower
          ? `Shape Flash: Name this 2D polygon and count its sides and vertices!`
          : `Shape & Angle Flash: Name this polygon, state its number of sides, and explain whether each interior angle is acute, right, or obtuse.`,
        answer: isLower
          ? `Hexagon — 6 sides, 6 vertices`
          : `Regular Hexagon — 6 equal sides, 6 obtuse angles (120° each)`,
        flashMode: true,
        flashLabel: "Shape Flashcard",
        visual: { type: "shape", shape: "hexagon" },
        revealSteps: [
          `Count each straight side systematically around the shape: 6 sides.`,
          `A 6-sided polygon is a hexagon with 6 vertices.`,
          isLower
            ? `Every corner is wider than a square 90° corner.`
            : `Each angle is greater than 90° and less than 180°, so it is obtuse (120°).`,
        ],
      };

    case "place-value":
    case "column-add-sub":
    case "mult-div":
      return isLower
        ? {
            prompt: `Base-10 Flash: What 3-digit number is built with these blocks? Write it in digits and expanded form (H + T + O).`,
            answer: `${246 + shift * 10} = 200 + ${40 + shift * 10} + 6`,
            flashMode: true,
            flashLabel: "Base-10 Flashcard",
            visual: { type: "base-10", hundreds: 2, tens: 4 + shift, ones: 6 },
            revealSteps: [
              `Count Hundreds: 2 flats = 200.`,
              `Count Tens: ${4 + shift} rods = ${(4 + shift) * 10}.`,
              `Count Ones: 6 cubes = 6 → Total = ${246 + shift * 10}.`,
            ],
          }
        : {
            prompt: `Number Line Flash: Start at ${38 + shift * 4} and follow the jump. What number do you land on?`,
            answer: `${62 + shift * 4}`,
            flashMode: true,
            flashLabel: "Number Line Flash",
            visual: {
              type: "number-line",
              min: 20,
              max: 80,
              step: 10,
              start: 38 + shift * 4,
              jump: 24,
              mystery: true,
            },
            revealSteps: [
              `Partition +24 into +20 and +4.`,
              `${38 + shift * 4} + 20 = ${58 + shift * 4}.`,
              `${58 + shift * 4} + 4 = ${62 + shift * 4}.`,
            ],
          };

    case "early-number":
    default:
      return {
        prompt: `Ten-Frame Flash: Subitise quickly! How many red counters, how many yellow counters, and what is the total altogether?`,
        answer: `${8 + shift} + 5 = ${13 + shift}`,
        flashMode: true,
        flashLabel: "Ten-Frame Flashcard",
        visual: { type: "ten-frame", red: 8 + shift, yellow: 5, frames: 2 },
        revealSteps: [
          `Fill the first ten-frame to make 10.`,
          `Count the remaining counters in the second ten-frame: ${3 + shift}.`,
          `10 + ${3 + shift} = ${13 + shift}.`,
        ],
      };
  }
}

/**
 * Resolves the structured Hands-On Activity prompts alongside the pre-loaded visual.
 */
export function resolveHandsOnPlan(lesson: LessonPlan): StructuredHandsOnPlan {
  if (lesson.structuredHandsOn && lesson.structuredHandsOn.instructions.trim()) {
    return lesson.structuredHandsOn;
  }

  const toolName = TOOL_LABELS[lesson.recommendedTool];
  const caption =
    lesson.visualConfig?.caption ||
    lesson.visualSummary ||
    `Pre-loaded ${toolName} for today's focus`;

  return {
    instructions: lesson.handsOnActivity,
    keyPrompts: [
      `Model step 1 together on the ${toolName} before pupils try on mini whiteboards.`,
      `Ask: "How did you know? Can you prove it using the visual?"`,
    ],
    preloadCaption: caption,
  };
}

/**
 * Resolves the exact Whiteboard Show-Me Check question so clicking "Launch Check"
 * or "5m Show-Me" jumps directly to it on the Questions stage with full Visual Working support.
 */
export function resolveShowMeQuestion(
  group: Pick<SupportGroup, "id" | "name" | "pupils">,
  lesson: LessonPlan,
  resolvedBank: SpiralQuestionBank | null
): SpiralQuestion {
  const daySlug = (lesson.day ?? "day").toLowerCase();
  const id = `sq-showme-${group.id}-${daySlug}`;

  if (lesson.structuredShowMe && lesson.structuredShowMe.question.trim()) {
    const sm: StructuredShowMePlan = lesson.structuredShowMe;
    return {
      id,
      prompt: sm.question.trim(),
      answer: sm.answer.trim() || "Discuss pupil whiteboards on 3-2-1",
      topicTag: verifyTopicTag(sm.question, sm.topicTag),
      section: "coreFocus",
      modality: sm.visual ? "hybrid" : "text",
      ...(sm.visual ? { visual: sm.visual } : {}),
    };
  }

  // Fallback for older saved lessons: pick the best Show-Me exit question from today's bank
  // (preferring a stretch/reasoning or last core question so it feels like a genuine mastery check)
  const candidate =
    resolvedBank?.stretchReasoning[0] ??
    resolvedBank?.coreFocus[resolvedBank.coreFocus.length - 1] ??
    resolvedBank?.coreFocus[0];

  if (candidate) {
    return {
      ...candidate,
      id,
      section: "coreFocus",
    };
  }

  return {
    id,
    prompt: lesson.showMeCheck,
    answer: "Check every pupil's working on 3-2-1 before clearing boards",
    topicTag: verifyTopicTag(lesson.showMeCheck, lesson.targetStrand),
    section: "coreFocus",
    modality: "text",
  };
}
