import {
  LessonPlan,
  SpiralQuestion,
  SpiralQuestionBank,
  StructuredHandsOnPlan,
  StructuredShowMePlan,
  StructuredWarmUpPlan,
  SupportGroup,
  TOOL_LABELS,
  WarmUpSprintItem,
} from "../types";
import { verifyTopicTag } from "./questionEnhancer";

function isHandlingDataLesson(lesson: LessonPlan): boolean {
  if (lesson.targetStrand === "Handling Data") return true;
  if (lesson.recommendedTool === "data-visualizer") return true;
  return /\bpictogram\b|\bbar chart\b|\btally\b|\bvenn\b|\bcarroll\b/i.test(
    `${lesson.title} ${lesson.warmUp}`
  );
}

/**
 * Splits a raw warmUp string such as:
 * "5-min Mental Tables Sprint: 48 ÷ 4, 72 ÷ 8, 120 ÷ 4, 180 ÷ 6 — pupils write answers..."
 * into a clean short title label and main prompt body.
 */
function parseWarmUpHeader(raw: string): { label: string; body: string } {
  const cleaned = raw
    .trim()
    .replace(/^\d+\s*[-–]?\s*mins?(?:utes?)?\s*/i, "")
    .trim();

  const colonIdx = cleaned.indexOf(":");
  if (colonIdx > 2 && colonIdx <= 44) {
    return {
      label: cleaned.slice(0, colonIdx).trim(),
      body: cleaned.slice(colonIdx + 1).trim(),
    };
  }
  return {
    label: "Warm-Up Retrieval",
    body: cleaned,
  };
}

function formatCleanNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(2)));
}

/**
 * Extracts interactive mental sprint cards directly from `lesson.warmUp` so
 * teachers get large centred cards (with optional linked multiplication / inverse facts)
 * matching the exact numbers written in the lesson plan.
 */
function extractSprintItemsFromWarmUp(rawWarmUp: string): {
  items: WarmUpSprintItem[];
  linkedFactLabel?: string;
} | null {
  const items: WarmUpSprintItem[] = [];
  const lower = rawWarmUp.toLowerCase();

  // 1. Division sprint (e.g. "48 ÷ 4, 72 ÷ 8, 120 ÷ 4, 180 ÷ 6")
  const divMatches = Array.from(rawWarmUp.matchAll(/(\d+(?:\.\d+)?)\s*÷\s*(\d+(?:\.\d+)?)/g));
  if (divMatches.length >= 2) {
    for (const m of divMatches) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) continue;
      const q = a / b;
      const qStr = formatCleanNumber(q);
      items.push({
        expression: `${m[1]} ÷ ${m[2]}`,
        answer: qStr,
        linkedFact: `${m[2]} × ${qStr} = ${m[1]}`,
      });
    }
    if (items.length >= 2) {
      return {
        items: items.slice(0, 6),
        linkedFactLabel: "Reveal Linked Multiplication Fact",
      };
    }
  }

  // 2. Multiplication sprint (e.g. "240 × 3, 350 × 4, and 125 × 6")
  const mulMatches = Array.from(rawWarmUp.matchAll(/(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)/gi));
  if (mulMatches.length >= 2) {
    for (const m of mulMatches) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      const prod = formatCleanNumber(a * b);
      const hundreds = Math.floor(a / 100) * 100;
      const tens = Math.floor((a % 100) / 10) * 10;
      const ones = a % 10;
      let linkedFact = `${prod} ÷ ${m[2]} = ${m[1]}`;
      if (Number.isInteger(a) && a >= 100) {
        const parts: string[] = [];
        if (hundreds > 0) parts.push(`${hundreds} × ${b} = ${hundreds * b}`);
        if (tens > 0) parts.push(`${tens} × ${b} = ${tens * b}`);
        if (ones > 0) parts.push(`${ones} × ${b} = ${ones * b}`);
        if (parts.length >= 2) linkedFact = parts.join(" + ");
      }
      items.push({
        expression: `${m[1]} × ${m[2]}`,
        answer: prod,
        linkedFact,
      });
    }
    if (items.length >= 2) {
      return {
        items: items.slice(0, 6),
        linkedFactLabel: "Reveal Partition / Inverse Fact",
      };
    }
  }

  // 3. Percentages & Ratio sprint (e.g. "15% of £240, 35% of £80, and share £72 in the ratio 5 : 3")
  const pctMatches = Array.from(rawWarmUp.matchAll(/(\d+(?:\.\d+)?)%\s+of\s+(£?)(\d+(?:\.\d+)?)/gi));
  const ratioMatch = rawWarmUp.match(/share\s+(£?)(\d+(?:\.\d+)?)\s+in\s+(?:the\s+)?ratio\s+(\d+)\s*:\s*(\d+)/i);
  if (pctMatches.length >= 1 && (pctMatches.length >= 2 || ratioMatch)) {
    for (const m of pctMatches) {
      const pct = Number(m[1]);
      const currency = m[2] || "";
      const whole = Number(m[3]);
      if (!Number.isFinite(pct) || !Number.isFinite(whole)) continue;
      const ans = formatCleanNumber((pct / 100) * whole);
      const tenPct = formatCleanNumber(whole / 10);
      const fivePct = formatCleanNumber(whole / 20);
      items.push({
        expression: `${m[1]}% of ${currency}${m[3]}`,
        answer: `${currency}${ans}`,
        linkedFact: `10% = ${currency}${tenPct} · 5% = ${currency}${fivePct}`,
      });
    }
    if (ratioMatch) {
      const currency = ratioMatch[1] || "";
      const total = Number(ratioMatch[2]);
      const r1 = Number(ratioMatch[3]);
      const r2 = Number(ratioMatch[4]);
      if (r1 + r2 > 0) {
        const unit = total / (r1 + r2);
        items.push({
          expression: `Share ${currency}${ratioMatch[2]} in ${r1} : ${r2}`,
          answer: `${currency}${formatCleanNumber(unit * r1)} : ${currency}${formatCleanNumber(unit * r2)}`,
          linkedFact: `${r1 + r2} parts total → 1 part = ${currency}${formatCleanNumber(unit)}`,
        });
      }
    }
    if (items.length >= 2) {
      return {
        items: items.slice(0, 6),
        linkedFactLabel: "Reveal Benchmark Strategy",
      };
    }
  }

  // 4. Metric Conversions & Subtraction Complements (e.g. "1000 − 650, 1000 − 375, 2.4 l = ___ ml" or "13.5 cm = ___ mm, 84 mm = ___ cm, 1.45 m = ___ cm")
  const subAddMatches = Array.from(rawWarmUp.matchAll(/(\d+(?:\.\d+)?)\s*([+\-−])\s*(\d+(?:\.\d+)?)/g));
  const convMatches = Array.from(
    rawWarmUp.matchAll(/(\d+(?:\.\d+)?)\s*(mm|cm|m|km|g|kg|ml|l)\s*=\s*_{2,}\s*(mm|cm|m|km|g|kg|ml|l)/gi)
  );
  if (subAddMatches.length + convMatches.length >= 2) {
    for (const m of subAddMatches) {
      const a = Number(m[1]);
      const op = m[2];
      const b = Number(m[3]);
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      const isAdd = op === "+";
      const ans = formatCleanNumber(isAdd ? a + b : a - b);
      items.push({
        expression: `${m[1]} ${isAdd ? "+" : "−"} ${m[3]}`,
        answer: ans,
        linkedFact: isAdd
          ? `${ans} − ${m[3]} = ${m[1]}`
          : `${m[3]} + ${ans} = ${m[1]}`,
      });
    }
    for (const m of convMatches) {
      const val = Number(m[1]);
      const from = m[2].toLowerCase();
      const to = m[3].toLowerCase();
      let result: number | null = null;
      let rule = "";
      if (from === "l" && to === "ml") { result = val * 1000; rule = "× 1,000 (1 l = 1,000 ml)"; }
      else if (from === "ml" && to === "l") { result = val / 1000; rule = "÷ 1,000 (1,000 ml = 1 l)"; }
      else if (from === "kg" && to === "g") { result = val * 1000; rule = "× 1,000 (1 kg = 1,000 g)"; }
      else if (from === "g" && to === "kg") { result = val / 1000; rule = "÷ 1,000 (1,000 g = 1 kg)"; }
      else if (from === "cm" && to === "mm") { result = val * 10; rule = "× 10 (1 cm = 10 mm)"; }
      else if (from === "mm" && to === "cm") { result = val / 10; rule = "÷ 10 (10 mm = 1 cm)"; }
      else if (from === "m" && to === "cm") { result = val * 100; rule = "× 100 (1 m = 100 cm)"; }
      else if (from === "cm" && to === "m") { result = val / 100; rule = "÷ 100 (100 cm = 1 m)"; }
      else if (from === "km" && to === "m") { result = val * 1000; rule = "× 1,000 (1 km = 1,000 m)"; }
      else if (from === "m" && to === "km") { result = val / 1000; rule = "÷ 1,000 (1,000 m = 1 km)"; }
      if (result !== null) {
        items.push({
          expression: `${m[1]} ${from} = ___ ${to}`,
          answer: `${formatCleanNumber(result)} ${to}`,
          linkedFact: rule,
        });
      }
    }
    if (items.length >= 2) {
      return {
        items: items.slice(0, 6),
        linkedFactLabel: "Reveal Check / Rule",
      };
    }
  }

  // 5. FDP Benchmark Fractions (e.g. "Call 1/4, 3/4, 1/5, 3/10; pupils hold up both decimal and percentage equivalents")
  const fracMatches = Array.from(rawWarmUp.matchAll(/\b(\d+)\/(\d+)\b/g));
  if (fracMatches.length >= 2 && /decimal|percent|fdp|equivalent/i.test(lower)) {
    for (const m of fracMatches) {
      const n = Number(m[1]);
      const d = Number(m[2]);
      if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) continue;
      const dec = formatCleanNumber(n / d);
      const pct = formatCleanNumber((n / d) * 100);
      items.push({
        expression: `${n}/${d}`,
        answer: `${dec}  ·  ${pct}%`,
        linkedFact: `${n} ÷ ${d} = ${dec} (${pct} out of 100)`,
      });
    }
    if (items.length >= 2) {
      return {
        items: items.slice(0, 6),
        linkedFactLabel: "Reveal Conversion Link",
      };
    }
  }

  // 6. Angle Benchmark Flash (e.g. "Flash 45°, 90°, 120°, 155°")
  const degMatches = Array.from(rawWarmUp.matchAll(/(\d{1,3})°/g));
  if (degMatches.length >= 2) {
    for (const m of degMatches) {
      const deg = Number(m[1]);
      const label =
        deg < 90 ? "Acute" : deg === 90 ? "Right Angle" : deg < 180 ? "Obtuse" : deg === 180 ? "Straight Line" : "Reflex";
      const diff =
        deg < 90
          ? `${90 - deg}° less than a right angle`
          : deg === 90
          ? "Exact quarter-turn corner (90°)"
          : deg < 180
          ? `90° + ${deg - 90}° (between 90° and 180°)`
          : "Greater than a straight line (180°)";
      items.push({
        expression: `${deg}°`,
        answer: label,
        linkedFact: diff,
      });
    }
    if (items.length >= 2) {
      return {
        items: items.slice(0, 6),
        linkedFactLabel: "Reveal 90° Benchmark Proof",
      };
    }
  }

  // 7. Mean & Range Rapid Check (e.g. "{18, 24, 30, 28} and {65, 85, 115, 135}")
  const setMatches = Array.from(rawWarmUp.matchAll(/\{([\d,\s]+)\}/g));
  if (setMatches.length >= 1 && /\bmean\b|\brange\b/i.test(lower)) {
    for (const m of setMatches) {
      const nums = m[1]
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n));
      if (nums.length >= 2) {
        const sum = nums.reduce((s, n) => s + n, 0);
        const mean = formatCleanNumber(sum / nums.length);
        const min = Math.min(...nums);
        const max = Math.max(...nums);
        items.push({
          expression: `{ ${nums.join(", ")} }`,
          answer: `Mean = ${mean}  ·  Range = ${max - min}`,
          linkedFact: `Total ${sum} ÷ ${nums.length} = ${mean} · ${max} − ${min} = ${max - min}`,
        });
      }
    }
    if (items.length >= 1) {
      return {
        items,
        linkedFactLabel: "Reveal Total & Formula",
      };
    }
  }

  // 8. Complements to 100 (e.g. "Complements to 100 Snap: Teacher calls 70, 85, 92, 65")
  if (/complements?\s+to\s+100/i.test(lower)) {
    const nums = (rawWarmUp.match(/\b([1-9]\d)\b/g) ?? [])
      .map(Number)
      .filter((n) => n > 0 && n < 100);
    if (nums.length >= 2) {
      return {
        items: nums.slice(0, 6).map((n) => ({
          expression: `${n} + ___ = 100`,
          answer: String(100 - n),
          linkedFact: `100 − ${n} = ${100 - n}`,
        })),
        linkedFactLabel: "Reveal Inverse Subtraction",
      };
    }
  }

  // 9. Build It Fast / 3-Digit Expanded Form (e.g. "Call out 134, 206, and 109")
  if (/expanded form|build it fast|flats\/cubes/i.test(lower)) {
    const nums = (rawWarmUp.match(/\b([1-9]\d{2})\b/g) ?? []).map(Number);
    if (nums.length >= 2) {
      return {
        items: nums.slice(0, 6).map((n) => {
          const h = Math.floor(n / 100) * 100;
          const t = Math.floor((n % 100) / 10) * 10;
          const o = n % 10;
          return {
            expression: String(n),
            answer: `${h} + ${t} + ${o}`,
            linkedFact: `${h / 100}H · ${t / 10}T · ${o}O`,
          };
        }),
        linkedFactLabel: "Reveal H | T | O Breakdown",
      };
    }
  }

  return null;
}

/**
 * Resolves an interactive Warm-Up Retrieval starter strictly faithful to the active lesson's
 * actual `warmUp` field — NEVER falling back to unrelated Pictogram Flashcards on non-data lessons!
 */
export function resolveWarmUpPlan(
  _group: Pick<SupportGroup, "name" | "pupils">,
  lesson: LessonPlan,
  _dayIdx = 0
): StructuredWarmUpPlan {
  const dataLesson = isHandlingDataLesson(lesson);

  // 1. If Gemini provided a structuredWarmUp, validate that it never sneaks a pictogram onto a non-data lesson
  if (lesson.structuredWarmUp && lesson.structuredWarmUp.prompt.trim()) {
    const sw = lesson.structuredWarmUp;
    const isDataVisual =
      sw.visual?.type === "pictogram" || sw.visual?.type === "bar-chart";
    if (!isDataVisual || dataLesson) {
      // Also check if sprint items can be extracted from structuredWarmUp.prompt or lesson.warmUp
      const extracted =
        sw.sprintItems && sw.sprintItems.length > 0
          ? null
          : extractSprintItemsFromWarmUp(sw.prompt) ??
            extractSprintItemsFromWarmUp(lesson.warmUp);
      return {
        ...sw,
        ...(extracted
          ? {
              sprintItems: extracted.items,
              linkedFactLabel: extracted.linkedFactLabel,
            }
          : {}),
      };
    }
  }

  // 2. Parse the active lesson's ACTUAL `lesson.warmUp` field directly
  const { label, body } = parseWarmUpHeader(lesson.warmUp || "");
  const sprint = extractSprintItemsFromWarmUp(lesson.warmUp || "");

  if (sprint && sprint.items.length > 0) {
    return {
      prompt: body || lesson.warmUp,
      answer: sprint.items
        .map((it) => `${it.expression} = ${it.answer}`)
        .join("  ·  "),
      flashMode: false,
      flashLabel: label,
      sprintItems: sprint.items,
      linkedFactLabel: sprint.linkedFactLabel,
      revealSteps: sprint.items
        .filter((it) => Boolean(it.linkedFact))
        .map((it) => `${it.expression} = ${it.answer}  (${it.linkedFact})`),
    };
  }

  // 3. Pictogram / Bar Chart visual ONLY when this is genuinely a Handling Data lesson
  if (dataLesson) {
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
          prompt: body || lesson.warmUp,
          answer: `${topRow.label}: ${topRow.value} · Total: ${total}`,
          flashMode: true,
          flashLabel: label || "Pictogram Flashcard",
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
          ],
        };
      }

      return {
        prompt: body || lesson.warmUp,
        answer: `Highest: ${topRow.label} (${topRow.value}) · Total: ${total}`,
        flashMode: true,
        flashLabel: label || "Bar Chart Flashcard",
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
        ],
      };
    }
  }

  // 4. Contextual single-prompt warm-ups (e.g., Quarter-Turn Clocks, Property Riddle, Rapid Compass Turns)
  const lowerWarmUp = (lesson.warmUp || "").toLowerCase();

  if (/quarter-turn|clock|minute hand/.test(lowerWarmUp)) {
    return {
      prompt: body || lesson.warmUp,
      answer: "12 = o'clock · 3 = quarter past · 6 = half past · 9 = quarter to",
      flashMode: true,
      flashLabel: label || "Clock Retrieval",
      visual: {
        type: "clock",
        hour: lesson.visualConfig?.clock?.hours ?? 10,
        minute: lesson.visualConfig?.clock?.minutes ?? 45,
      },
      revealSteps: [
        "12 on the clock face = o'clock (00 mins).",
        "3 = quarter past (15 mins) · 6 = half past (30 mins).",
        "9 = quarter to the next hour (45 mins).",
      ],
    };
  }

  if (/5 faces,\s*9 edges,\s*6 vertices|triangular prism/i.test(lowerWarmUp)) {
    return {
      prompt: body || lesson.warmUp,
      answer: "Triangular Prism (2 triangular faces + 3 rectangular faces)",
      flashMode: false,
      flashLabel: label || "3D Property Riddle",
      revealSteps: [
        "Two identical triangular faces at opposite ends identify a prism.",
        "Connecting their 3 vertices creates 3 rectangular lateral faces (5 faces total).",
        "Edges = 3 + 3 + 3 = 9; Vertices = 3 + 3 = 6 → Triangular Prism.",
      ],
    };
  }

  if (/facing sw.*135° clockwise.*90° anticlockwise/i.test(lowerWarmUp)) {
    return {
      prompt: body || lesson.warmUp,
      answer: "West (SW + 135° CW → North, then − 90° ACW → West)",
      flashMode: false,
      flashLabel: label || "Rapid Compass Turns",
      revealSteps: [
        "Each 45° step moves one 8-point compass division.",
        "Start facing SW → turn 135° (3 steps) clockwise: W → NW → North.",
        "From North → turn 90° (2 steps) anticlockwise: NW → West.",
      ],
    };
  }

  // Default faithful rendering of the exact `lesson.warmUp` text (never an unrelated diagram!)
  return {
    prompt: body || lesson.warmUp || "Quick mental retrieval starter on mini whiteboards.",
    answer: "Discuss pupils' whiteboard strategies aloud before moving to Hands-On.",
    flashMode: false,
    flashLabel: label || "Warm-Up Retrieval",
    revealSteps: [
      "Give pupils 30 seconds of silent thinking time on mini whiteboards.",
      "Hold up boards on 3-2-1 and ask one pupil to explain their mental method aloud.",
    ],
  };
}

/**
 * Resolves the Hands-On Activity plan strictly synced to `lesson.handsOnActivity`
 * so the Hands-On banner and the Lesson Notes drawer ALWAYS display identical prompts & numbers.
 */
export function resolveHandsOnPlan(lesson: LessonPlan): StructuredHandsOnPlan {
  const toolName = TOOL_LABELS[lesson.recommendedTool];
  const syncedInstructions = lesson.handsOnActivity.trim()
    ? lesson.handsOnActivity
    : lesson.structuredHandsOn?.instructions ?? "";

  const keyPrompts =
    lesson.structuredHandsOn?.keyPrompts &&
    lesson.structuredHandsOn.keyPrompts.length > 0
      ? lesson.structuredHandsOn.keyPrompts
      : [
          `Model the first example together on the ${toolName} before pupils try on mini whiteboards.`,
          `Ask: "How did you know? Can you prove it using the visual?"`,
        ];

  return {
    instructions: syncedInstructions,
    keyPrompts,
    preloadCaption: toolName,
  };
}

/**
 * Resolves the exact Whiteboard Show-Me Check question so clicking "Show-Me" or "Launch Check"
 * jumps directly to it on the Questions stage with full Visual Working support.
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

  // Prefer the actual `lesson.showMeCheck` prompt if it's a concrete question, so it matches Lesson Notes 100%!
  const cleanShowMe = (lesson.showMeCheck ?? "")
    .trim()
    .replace(/^\d+\s*[-–]?\s*mins?\s*/i, "")
    .replace(/^Whiteboard\s+Show-Me\s*:\s*/i, "")
    .trim();

  if (cleanShowMe.length >= 16) {
    return {
      id,
      prompt: cleanShowMe,
      answer: "Hold up mini whiteboards on 3-2-1 and verify the mental steps together",
      topicTag: verifyTopicTag(cleanShowMe, lesson.targetStrand),
      section: "coreFocus",
      modality: "text",
    };
  }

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
