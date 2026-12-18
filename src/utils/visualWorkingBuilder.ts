import { SpiralQuestion, SpiralQuestionVisual } from "../types";
import { detectMathDomain } from "./questionEnhancer";

export interface ColumnArithmeticStep {
  title: string;
  caption: string;
  activeCol: number | null; // 0 = leftmost, cols.length-1 = rightmost
  /** Digits currently crossed out on the top row (for subtraction exchange) */
  crossedCols: number[];
  /** Small replacement value shown above a crossed-out top digit */
  topOverrides: Record<number, number>;
  /** Borrowed "1" shown directly in front of the top digit (making e.g. 12) */
  borrowOnes: Record<number, boolean>;
  /** Carry digits shown below the answer line (for column addition) */
  carries: Record<number, number>;
  /** Answer digits revealed so far (null = not yet revealed) */
  revealedResult: Array<number | null>;
}

export interface ColumnArithmeticWorking {
  kind: "column-arithmetic";
  operation: "+" | "−";
  columnLabels: string[]; // e.g., ["H", "T", "U"] or ["T", "U", ".", "t", "h"]
  decimalPointAfterCol?: number; // index of column immediately before decimal point
  topDigits: Array<number | null>;
  bottomDigits: Array<number | null>;
  steps: ColumnArithmeticStep[];
  finalAnswer: string;
}

export interface PartitionBranchNode {
  part: string;
  transformed?: string;
  operationNote?: string;
  highlight?: boolean;
}

export interface PartitionBranchWorking {
  kind: "partition-branch";
  rootValue: string;
  rootSubLabel?: string;
  branches: PartitionBranchNode[];
  combineEquation?: string;
  steps: Array<{
    title: string;
    caption: string;
    phase: "split" | "transform" | "combine";
  }>;
  finalAnswer: string;
}

export interface NumberLineJumpStep {
  fromLabel: string;
  jumpLabel: string;
  toLabel: string;
  title: string;
  caption: string;
  direction: "forward" | "back";
}

export interface NumberLineWorking {
  kind: "number-line";
  mode: "jumps" | "rounding";
  startLabel: string;
  jumps: NumberLineJumpStep[];
  rounding?: {
    low: number;
    mid: number;
    high: number;
    target: number;
    result: number;
    steps: Array<{ title: string; caption: string }>;
  };
  finalAnswer: string;
}

export interface BarModelWorking {
  kind: "bar-model";
  wholeLabel: string;
  parts: Array<{
    label?: string;
    unitValue: string;
    shaded?: boolean;
    isUnknown?: boolean;
  }>;
  steps: Array<{
    title: string;
    caption: string;
    equation?: string;
    phase: "setup" | "unit" | "answer";
  }>;
  finalAnswer: string;
}

export interface ArrayGroupsWorking {
  kind: "array-groups";
  rows: number;
  cols: number;
  operation: "×" | "÷";
  skipCounts: number[];
  steps: Array<{
    title: string;
    caption: string;
    equation?: string;
    phase: "grid" | "skip" | "answer";
  }>;
  finalAnswer: string;
}

export interface DiagramSpotlightWorking {
  kind: "diagram-spotlight";
  spotlightType:
    | "pictogram"
    | "bar-chart"
    | "clock"
    | "uk-coins"
    | "shape"
    | "measure"
    | "ten-frame"
    | "generic";
  summaryChips: Array<{ label: string; value: string }>;
  steps: Array<{
    title: string;
    caption: string;
    equation?: string;
  }>;
  clockHint?: { hour: number; minute: number };
  coinProgression?: Array<{ coin: string; runningTotal: string }>;
  finalAnswer: string;
}

export type VisualWorkingPayload =
  | ColumnArithmeticWorking
  | PartitionBranchWorking
  | NumberLineWorking
  | BarModelWorking
  | ArrayGroupsWorking
  | DiagramSpotlightWorking;

export interface VisualWorkingPlan {
  methodTitle: string;
  methodTag: string;
  payload: VisualWorkingPayload;
}

function formatPence(pence: number): string {
  if (pence >= 100) {
    const pounds = pence / 100;
    return Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
  }
  return `${pence}p`;
}

function coinToPence(coin: string): number {
  const c = coin.trim().toLowerCase();
  if (c.startsWith("£")) return Math.round(parseFloat(c.slice(1)) * 100);
  if (c.endsWith("p")) return Math.round(parseFloat(c.slice(0, -1)));
  return 0;
}

function getPlaceLabels(intLen: number, decLen: number): string[] {
  const intNames = ["U", "T", "H", "Th", "TTh"];
  const decNames = ["t", "h", "th"];
  const left = Array.from({ length: intLen }, (_, i) => intNames[intLen - 1 - i] ?? "");
  const right = Array.from({ length: decLen }, (_, i) => decNames[i] ?? "");
  return [...left, ...right];
}

function placeWord(label: string): string {
  switch (label) {
    case "Th":
      return "thousands";
    case "H":
      return "hundreds";
    case "T":
      return "tens";
    case "U":
      return "ones";
    case "t":
      return "tenths";
    case "h":
      return "hundredths";
    default:
      return "column";
  }
}

/**
 * Builds an aligned H / T / U (or decimal) column subtraction plan with exact step-by-step exchanges,
 * including cascading exchanges across zeros (e.g., 252 - 127, 403 - 158, 14.6 - 6.85).
 */
function buildColumnSubtraction(
  aNum: number,
  bNum: number,
  decPlaces = 0
): VisualWorkingPlan {
  const scale = Math.pow(10, decPlaces);
  const aInt = Math.round(aNum * scale);
  const bInt = Math.round(bNum * scale);
  const diffInt = aInt - bInt;

  const aStr = aInt.toString().padStart(decPlaces + 1, "0");
  const bStr = bInt.toString().padStart(decPlaces + 1, "0");
  const totalCols = Math.max(aStr.length, bStr.length);
  const intCols = totalCols - decPlaces;

  const topRaw = aStr.padStart(totalCols, " ");
  const botRaw = bStr.padStart(totalCols, " ");

  const topDigits: Array<number | null> = topRaw
    .split("")
    .map((ch) => (ch === " " ? null : Number(ch)));
  const bottomDigits: Array<number | null> = botRaw
    .split("")
    .map((ch) => (ch === " " ? null : Number(ch)));

  const labels = getPlaceLabels(intCols, decPlaces);
  const workingTop = topDigits.map((d) => d ?? 0);

  const crossed = new Set<number>();
  const topOverrides: Record<number, number> = {};
  const borrowOnes: Record<number, boolean> = {};
  const revealedResult: Array<number | null> = Array(totalCols).fill(null);

  const formatNum = (valInt: number) =>
    decPlaces > 0 ? (valInt / scale).toFixed(decPlaces) : String(valInt);

  const steps: ColumnArithmeticStep[] = [
    {
      title: "Line up the place-value columns",
      caption: `Write ${formatNum(aInt)} above ${formatNum(bInt)} with the ${labels.join(", ")} digits neatly aligned.`,
      activeCol: null,
      crossedCols: [],
      topOverrides: {},
      borrowOnes: {},
      carries: {},
      revealedResult: [...revealedResult],
    },
  ];

  let anyExchange = false;

  for (let col = totalCols - 1; col >= 0; col--) {
    const bot = bottomDigits[col] ?? 0;
    let topVal = workingTop[col];
    const colWord = placeWord(labels[col]);

    if (topVal < bot) {
      anyExchange = true;
      // Find nearest non-zero column to the left
      let donor = col - 1;
      while (donor >= 0 && workingTop[donor] === 0) {
        donor--;
      }
      if (donor >= 0) {
        const donorOrig = workingTop[donor];
        workingTop[donor] -= 1;
        crossed.add(donor);
        topOverrides[donor] = workingTop[donor];

        // Cascade through any zero columns in between
        for (let mid = donor + 1; mid < col; mid++) {
          workingTop[mid] = 9;
          crossed.add(mid);
          topOverrides[mid] = 9;
          borrowOnes[mid] = true;
        }

        const origColDigit = workingTop[col];
        workingTop[col] += 10;
        borrowOnes[col] = true;
        topVal = workingTop[col];

        const donorWord = placeWord(labels[donor]);
        steps.push({
          title: `Exchange from the ${donorWord} column`,
          caption: `We cannot take ${bot} from ${origColDigit} ${colWord}. Exchange 1 from ${donorOrig} (${donorWord}) to leave ${workingTop[donor]}, making ${topVal} ${colWord}.`,
          activeCol: col,
          crossedCols: Array.from(crossed),
          topOverrides: { ...topOverrides },
          borrowOnes: { ...borrowOnes },
          carries: {},
          revealedResult: [...revealedResult],
        });
      }
    }

    const ansDigit = topVal - bot;
    revealedResult[col] = ansDigit;

    steps.push({
      title: `Subtract the ${colWord} (${labels[col]})`,
      caption: `${topVal} − ${bot} = ${ansDigit}. Write ${ansDigit} in the ${colWord} answer box.`,
      activeCol: col,
      crossedCols: Array.from(crossed),
      topOverrides: { ...topOverrides },
      borrowOnes: { ...borrowOnes },
      carries: {},
      revealedResult: [...revealedResult],
    });
  }

  return {
    methodTitle: anyExchange
      ? "Column Subtraction (with Exchange)"
      : "Column Subtraction",
    methodTag: "Column Method",
    payload: {
      kind: "column-arithmetic",
      operation: "−",
      columnLabels: labels,
      decimalPointAfterCol: decPlaces > 0 ? intCols - 1 : undefined,
      topDigits,
      bottomDigits,
      steps,
      finalAnswer: formatNum(diffInt),
    },
  };
}

/**
 * Builds an aligned H / T / U column addition plan with carrying shown step by step.
 */
function buildColumnAddition(
  aNum: number,
  bNum: number,
  decPlaces = 0
): VisualWorkingPlan {
  const scale = Math.pow(10, decPlaces);
  const aInt = Math.round(aNum * scale);
  const bInt = Math.round(bNum * scale);
  const sumInt = aInt + bInt;

  const sumStr = sumInt.toString().padStart(decPlaces + 1, "0");
  const totalCols = Math.max(
    aInt.toString().padStart(decPlaces + 1, "0").length,
    bInt.toString().padStart(decPlaces + 1, "0").length,
    sumStr.length
  );
  const intCols = totalCols - decPlaces;

  const topDigits: Array<number | null> = aInt
    .toString()
    .padStart(decPlaces + 1, "0")
    .padStart(totalCols, " ")
    .split("")
    .map((ch) => (ch === " " ? null : Number(ch)));

  const bottomDigits: Array<number | null> = bInt
    .toString()
    .padStart(decPlaces + 1, "0")
    .padStart(totalCols, " ")
    .split("")
    .map((ch) => (ch === " " ? null : Number(ch)));

  const labels = getPlaceLabels(intCols, decPlaces);
  const carries: Record<number, number> = {};
  const revealedResult: Array<number | null> = Array(totalCols).fill(null);

  const formatNum = (valInt: number) =>
    decPlaces > 0 ? (valInt / scale).toFixed(decPlaces) : String(valInt);

  const steps: ColumnArithmeticStep[] = [
    {
      title: "Line up the place-value columns",
      caption: `Set out ${formatNum(aInt)} + ${formatNum(bInt)} neatly in the ${labels.join(", ")} columns.`,
      activeCol: null,
      crossedCols: [],
      topOverrides: {},
      borrowOnes: {},
      carries: {},
      revealedResult: [...revealedResult],
    },
  ];

  let carry = 0;
  let anyCarry = false;

  for (let col = totalCols - 1; col >= 0; col--) {
    const t = topDigits[col] ?? 0;
    const b = bottomDigits[col] ?? 0;
    const incomingCarry = carry;
    const colSum = t + b + incomingCarry;
    const digit = colSum % 10;
    carry = Math.floor(colSum / 10);

    revealedResult[col] = digit;
    if (carry > 0 && col > 0) {
      carries[col - 1] = carry;
      anyCarry = true;
    }

    const colWord = placeWord(labels[col]);
    const expr =
      incomingCarry > 0
        ? `${t} + ${b} + ${incomingCarry} (carried) = ${colSum}`
        : `${t} + ${b} = ${colSum}`;

    steps.push({
      title: `Add the ${colWord} (${labels[col]})`,
      caption:
        carry > 0 && col > 0
          ? `${expr}. Write ${digit} and carry ${carry} into the ${placeWord(labels[col - 1])} column.`
          : `${expr}. Write ${digit} in the ${colWord} answer box.`,
      activeCol: col,
      crossedCols: [],
      topOverrides: {},
      borrowOnes: {},
      carries: { ...carries },
      revealedResult: [...revealedResult],
    });
  }

  return {
    methodTitle: anyCarry ? "Column Addition (with Carrying)" : "Column Addition",
    methodTag: "Column Method",
    payload: {
      kind: "column-arithmetic",
      operation: "+",
      columnLabels: labels,
      decimalPointAfterCol: decPlaces > 0 ? intCols - 1 : undefined,
      topDigits,
      bottomDigits,
      steps,
      finalAnswer: formatNum(sumInt),
    },
  };
}

function partitionPositiveInteger(n: number): number[] {
  const str = String(Math.floor(n));
  const parts: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const digit = Number(str[i]);
    if (digit > 0) {
      parts.push(digit * Math.pow(10, str.length - 1 - i));
    }
  }
  return parts.length > 0 ? parts : [0];
}

function buildDoublingOrHalving(num: number, mode: "double" | "half"): VisualWorkingPlan {
  const parts = partitionPositiveInteger(num);
  const transformed = parts.map((p) => (mode === "double" ? p * 2 : p / 2));
  const finalVal = mode === "double" ? num * 2 : num / 2;

  const branches: PartitionBranchNode[] = parts.map((p, idx) => ({
    part: String(p),
    transformed: String(transformed[idx]),
    operationNote: mode === "double" ? `× 2` : `÷ 2`,
  }));

  return {
    methodTitle:
      mode === "double"
        ? `Partitioning to Double ${num}`
        : `Partitioning to Halve ${num}`,
    methodTag: "Partitioning",
    payload: {
      kind: "partition-branch",
      rootValue: String(num),
      rootSubLabel: mode === "double" ? `Double ${num}` : `Half of ${num}`,
      branches,
      combineEquation: `${transformed.join(" + ")} = ${finalVal}`,
      steps: [
        {
          title: `Partition ${num} into place-value parts`,
          caption: `Split ${num} into ${parts.join(" and ")}.`,
          phase: "split",
        },
        {
          title: mode === "double" ? "Double each part" : "Halve each part",
          caption: parts
            .map(
              (p, i) =>
                `${mode === "double" ? "Double" : "Half of"} ${p} = ${transformed[i]}`
            )
            .join(" · "),
          phase: "transform",
        },
        {
          title: "Recombine the parts",
          caption: `Add the answers back together: ${transformed.join(" + ")} = ${finalVal}.`,
          phase: "combine",
        },
      ],
      finalAnswer: String(finalVal),
    },
  };
}

function buildBridgingNumberLine(a: number, b: number, op: "+" | "−"): VisualWorkingPlan {
  if (op === "+") {
    const nextTen = Math.ceil((a + 1) / 10) * 10;
    const toTen = nextTen - a;
    if (toTen > 0 && toTen < b) {
      const rem = b - toTen;
      const finalVal = a + b;
      return {
        methodTitle: "Number Line — Bridging Through 10",
        methodTag: "Number Line",
        payload: {
          kind: "number-line",
          mode: "jumps",
          startLabel: String(a),
          jumps: [
            {
              fromLabel: String(a),
              jumpLabel: `+${toTen}`,
              toLabel: String(nextTen),
              title: `Bridge to ${nextTen}`,
              caption: `Start at ${a}. Jump +${toTen} to reach the friendly ten (${nextTen}).`,
              direction: "forward",
            },
            {
              fromLabel: String(nextTen),
              jumpLabel: `+${rem}`,
              toLabel: String(finalVal),
              title: `Jump the remaining +${rem}`,
              caption: `We split ${b} into ${toTen} and ${rem}. Now jump +${rem} from ${nextTen} to land on ${finalVal}.`,
              direction: "forward",
            },
          ],
          finalAnswer: String(finalVal),
        },
      };
    }
    // Single clean mental jump (or tens + ones jump)
    const tens = Math.floor(b / 10) * 10;
    const ones = b % 10;
    if (tens > 0 && ones > 0) {
      return {
        methodTitle: "Number Line — Jump Tens then Ones",
        methodTag: "Number Line",
        payload: {
          kind: "number-line",
          mode: "jumps",
          startLabel: String(a),
          jumps: [
            {
              fromLabel: String(a),
              jumpLabel: `+${tens}`,
              toLabel: String(a + tens),
              title: `Add the tens (+${tens})`,
              caption: `Start at ${a} and jump forward ${tens} to land on ${a + tens}.`,
              direction: "forward",
            },
            {
              fromLabel: String(a + tens),
              jumpLabel: `+${ones}`,
              toLabel: String(a + b),
              title: `Add the ones (+${ones})`,
              caption: `Jump forward ${ones} more to reach ${a + b}.`,
              direction: "forward",
            },
          ],
          finalAnswer: String(a + b),
        },
      };
    }
    return {
      methodTitle: "Number Line Jump",
      methodTag: "Number Line",
      payload: {
        kind: "number-line",
        mode: "jumps",
        startLabel: String(a),
        jumps: [
          {
            fromLabel: String(a),
            jumpLabel: `+${b}`,
            toLabel: String(a + b),
            title: `Count on +${b}`,
            caption: `Start at ${a} and jump forward ${b} to land on ${a + b}.`,
            direction: "forward",
          },
        ],
        finalAnswer: String(a + b),
      },
    };
  }

  // Subtraction on number line (bridge back through ten)
  const prevTen = Math.floor((a - 1) / 10) * 10;
  const downToTen = a - prevTen;
  if (downToTen > 0 && downToTen < b) {
    const rem = b - downToTen;
    const finalVal = a - b;
    return {
      methodTitle: "Number Line — Bridging Back Through 10",
      methodTag: "Number Line",
      payload: {
        kind: "number-line",
        mode: "jumps",
        startLabel: String(a),
        jumps: [
          {
            fromLabel: String(a),
            jumpLabel: `−${downToTen}`,
            toLabel: String(prevTen),
            title: `Bridge back to ${prevTen}`,
            caption: `Start at ${a}. Jump back −${downToTen} to reach ${prevTen}.`,
            direction: "back",
          },
          {
            fromLabel: String(prevTen),
            jumpLabel: `−${rem}`,
            toLabel: String(finalVal),
            title: `Jump back the remaining −${rem}`,
            caption: `Jump back ${rem} more from ${prevTen} to land on ${finalVal}.`,
            direction: "back",
          },
        ],
        finalAnswer: String(finalVal),
      },
    };
  }

  return {
    methodTitle: "Number Line — Counting Back",
    methodTag: "Number Line",
    payload: {
      kind: "number-line",
      mode: "jumps",
      startLabel: String(a),
      jumps: [
        {
          fromLabel: String(a),
          jumpLabel: `−${b}`,
          toLabel: String(a - b),
          title: `Count back −${b}`,
          caption: `Start at ${a} and jump back ${b} to reach ${a - b}.`,
          direction: "back",
        },
      ],
      finalAnswer: String(a - b),
    },
  };
}

function buildFractionOfAmountBarModel(
  num: number,
  den: number,
  whole: number,
  unitPrefix = ""
): VisualWorkingPlan {
  const onePart = whole / den;
  const result = onePart * num;
  const fmt = (v: number) =>
    `${unitPrefix}${Number.isInteger(v) ? v : v.toFixed(2)}`;

  return {
    methodTitle: `Bar Model — Finding ${num}/${den} of ${fmt(whole)}`,
    methodTag: "Bar Model",
    payload: {
      kind: "bar-model",
      wholeLabel: fmt(whole),
      parts: Array.from({ length: den }, (_, idx) => ({
        unitValue: fmt(onePart),
        shaded: idx < num,
      })),
      steps: [
        {
          title: `Split the bar into ${den} equal parts`,
          caption: `The denominator is ${den}, so draw a bar representing ${fmt(whole)} split into ${den} equal boxes.`,
          phase: "setup",
        },
        {
          title: `Find 1/${den} (one equal part)`,
          caption: `Divide the whole by ${den}: ${fmt(whole)} ÷ ${den} = ${fmt(onePart)} in each box.`,
          equation: `${fmt(whole)} ÷ ${den} = ${fmt(onePart)}`,
          phase: "unit",
        },
        {
          title:
            num === 1
              ? `Read the shaded part`
              : `Shade ${num} parts to find ${num}/${den}`,
          caption:
            num === 1
              ? `1 part is ${fmt(result)}.`
              : `Count ${num} equal parts of ${fmt(onePart)}: ${num} × ${fmt(onePart)} = ${fmt(result)}.`,
          equation: num === 1 ? `1/${den} of ${fmt(whole)} = ${fmt(result)}` : `${num} × ${fmt(onePart)} = ${fmt(result)}`,
          phase: "answer",
        },
      ],
      finalAnswer: fmt(result),
    },
  };
}

function buildPartitionMultiplication(big: number, small: number): VisualWorkingPlan {
  const parts = partitionPositiveInteger(big);
  const products = parts.map((p) => p * small);
  const total = big * small;
  return {
    methodTitle: `Partitioning Multiplication (${big} × ${small})`,
    methodTag: "Partitioning",
    payload: {
      kind: "partition-branch",
      rootValue: String(big),
      rootSubLabel: `× ${small}`,
      branches: parts.map((p, idx) => ({
        part: String(p),
        operationNote: `× ${small}`,
        transformed: String(products[idx]),
      })),
      combineEquation: `${products.join(" + ")} = ${total}`,
      steps: [
        {
          title: `Partition ${big}`,
          caption: `Break ${big} into ${parts.join(" + ")}.`,
          phase: "split",
        },
        {
          title: `Multiply each part by ${small}`,
          caption: parts.map((p, i) => `${p} × ${small} = ${products[i]}`).join(" · "),
          phase: "transform",
        },
        {
          title: "Add the partial products",
          caption: `${products.join(" + ")} = ${total}.`,
          phase: "combine",
        },
      ],
      finalAnswer: String(total),
    },
  };
}

function buildArrayMultiplicationOrDivision(
  rows: number,
  cols: number,
  operation: "×" | "÷"
): VisualWorkingPlan {
  const total = rows * cols;
  const skipCounts = Array.from({ length: rows }, (_, i) => (i + 1) * cols);

  if (operation === "×") {
    return {
      methodTitle: `Array Model (${rows} × ${cols})`,
      methodTag: "Array",
      payload: {
        kind: "array-groups",
        rows,
        cols,
        operation: "×",
        skipCounts,
        steps: [
          {
            title: `Build ${rows} equal rows of ${cols}`,
            caption: `Each row has ${cols} counters, repeated ${rows} times.`,
            phase: "grid",
          },
          {
            title: `Skip-count in ${cols}s`,
            caption: `Count down the rows: ${skipCounts.join(", ")}.`,
            equation: skipCounts.join(" → "),
            phase: "skip",
          },
          {
            title: "Read the total product",
            caption: `${rows} groups of ${cols} equals ${total}.`,
            equation: `${rows} × ${cols} = ${total}`,
            phase: "answer",
          },
        ],
        finalAnswer: String(total),
      },
    };
  }

  return {
    methodTitle: `Equal Groups for Division (${total} ÷ ${cols})`,
    methodTag: "Equal Groups",
    payload: {
      kind: "array-groups",
      rows,
      cols,
      operation: "÷",
      skipCounts,
      steps: [
        {
          title: `Share ${total} into groups of ${cols}`,
          caption: `Arrange ${total} counters into neat rows of ${cols}.`,
          phase: "grid",
        },
        {
          title: `Count in ${cols}s up to ${total}`,
          caption: `Skip-count: ${skipCounts.join(", ")} (${rows} jumps).`,
          equation: `${rows} groups of ${cols} = ${total}`,
          phase: "skip",
        },
        {
          title: "Count the number of full groups",
          caption: `There are ${rows} equal rows of ${cols}, so ${total} ÷ ${cols} = ${rows}.`,
          equation: `${total} ÷ ${cols} = ${rows}`,
          phase: "answer",
        },
      ],
      finalAnswer: String(rows),
    },
  };
}

/**
 * Generates a structured, step-by-step Visual Working explanation matched to any SpiralQuestion.
 */
export function buildVisualWorkingPlan(
  question: SpiralQuestion,
  resolvedVisual?: SpiralQuestionVisual
): VisualWorkingPlan {
  const prompt = question.prompt.trim();
  const lower = prompt.toLowerCase();
  const answer = question.answer.trim();
  const visual = resolvedVisual ?? question.visual;

  // 1. DOUBLING / HALVING (Partitioning Branch Diagram)
  const doubleMatch = lower.match(/\bdouble\s+(\d{2,4})\b/);
  if (doubleMatch) {
    return buildDoublingOrHalving(Number(doubleMatch[1]), "double");
  }
  const halfMatch = lower.match(/\bhalf\s+of\s+(\d{2,4})\b/);
  if (halfMatch && Number(halfMatch[1]) % 2 === 0) {
    return buildDoublingOrHalving(Number(halfMatch[1]), "half");
  }

  // 2. FRACTION OF AN AMOUNT (Bar Model)
  const fracOfMatch = prompt.match(/\b(\d)\/(\d{1,2})\s+of\s+(£?)(\d{1,4})\b/i);
  if (fracOfMatch) {
    const num = Number(fracOfMatch[1]);
    const den = Number(fracOfMatch[2]);
    const prefix = fracOfMatch[3] || "";
    const whole = Number(fracOfMatch[4]);
    if (den >= 2 && den <= 12 && num >= 1 && num <= den && whole % den === 0) {
      return buildFractionOfAmountBarModel(num, den, whole, prefix);
    }
  }

  // 3. ROUNDING (Number Line Rounding Model)
  const roundMatch = prompt.match(/round\s+(\d{2,5})\s+to\s+the\s+nearest\s+(10|100|1000)/i);
  if (roundMatch) {
    const target = Number(roundMatch[1]);
    const step = Number(roundMatch[2]);
    const low = Math.floor(target / step) * step;
    const high = low + step;
    const mid = low + step / 2;
    const goesUp = target >= mid;
    const res = goesUp ? high : low;
    return {
      methodTitle: `Number Line — Rounding to the Nearest ${step}`,
      methodTag: "Number Line",
      payload: {
        kind: "number-line",
        mode: "rounding",
        startLabel: String(low),
        jumps: [],
        rounding: {
          low,
          mid,
          high,
          target,
          result: res,
          steps: [
            {
              title: `Find the two multiples of ${step}`,
              caption: `${target} sits between ${low} and ${high}.`,
            },
            {
              title: `Check the halfway mark (${mid})`,
              caption: `${target} is ${goesUp ? "at or past" : "before"} the halfway mark ${mid}.`,
            },
            {
              title: `Round ${goesUp ? "up" : "down"} to ${res}`,
              caption: `So ${target} rounds to ${res} to the nearest ${step}.`,
            },
          ],
        },
        finalAnswer: String(res),
      },
    };
  }

  // 4. PLACE VALUE DIGIT / PARTITIONING (Partition Branch)
  const digitValMatch = prompt.match(/value\s+of\s+the\s+digit\s+(\d)\s+in\s+(\d{2,5})/i);
  if (digitValMatch) {
    const targetDigit = digitValMatch[1];
    const fullStr = digitValMatch[2];
    const parts: PartitionBranchNode[] = fullStr.split("").map((ch, idx) => {
      const placePow = Math.pow(10, fullStr.length - 1 - idx);
      const val = Number(ch) * placePow;
      const labelMap: Record<number, string> = {
        1: "Ones",
        10: "Tens",
        100: "Hundreds",
        1000: "Thousands",
        10000: "Ten-Thousands",
      };
      return {
        part: String(val),
        operationNote: labelMap[placePow] ?? "",
        highlight: ch === targetDigit,
      };
    });
    const matched = parts.find((p) => p.highlight);
    return {
      methodTitle: `Place-Value Partitioning of ${fullStr}`,
      methodTag: "Partitioning",
      payload: {
        kind: "partition-branch",
        rootValue: fullStr,
        rootSubLabel: `Find digit ${targetDigit}`,
        branches: parts,
        steps: [
          {
            title: `Partition ${fullStr} into place-value parts`,
            caption: `${fullStr} = ${parts.map((p) => p.part).join(" + ")}.`,
            phase: "split",
          },
          {
            title: `Spot the ${targetDigit} column`,
            caption: `The digit ${targetDigit} sits in the ${matched?.operationNote ?? "target"} place, so its value is ${matched?.part ?? answer}.`,
            phase: "transform",
          },
        ],
        finalAnswer: matched?.part ?? answer,
      },
    };
  }

  // 5. EXPLICIT ADDITION OR SUBTRACTION EXPRESSIONS (Column Method vs Number Line Bridging)
  const decSubMatch = prompt.match(/(\d+\.\d{1,2})\s*[−\-]\s*(\d+\.\d{1,2})/);
  if (decSubMatch) {
    const a = parseFloat(decSubMatch[1]);
    const b = parseFloat(decSubMatch[2]);
    if (a > b) {
      const decPlaces = Math.max(
        decSubMatch[1].split(".")[1]?.length ?? 0,
        decSubMatch[2].split(".")[1]?.length ?? 0
      );
      return buildColumnSubtraction(a, b, decPlaces);
    }
  }

  const decAddMatch = prompt.match(/(\d+\.\d{1,2})\s*\+\s*(\d+\.\d{1,2})/);
  if (decAddMatch) {
    const a = parseFloat(decAddMatch[1]);
    const b = parseFloat(decAddMatch[2]);
    const decPlaces = Math.max(
      decAddMatch[1].split(".")[1]?.length ?? 0,
      decAddMatch[2].split(".")[1]?.length ?? 0
    );
    return buildColumnAddition(a, b, decPlaces);
  }

  const intSubMatch = prompt.match(/\b(\d{2,4})\s*[−\-]\s*(\d{1,4})\b/);
  if (intSubMatch && !prompt.includes("/")) {
    const a = Number(intSubMatch[1]);
    const b = Number(intSubMatch[2]);
    if (a > b) {
      // Use Column Subtraction for 2+ digit subtraction >= 20, or Number Line for small mental bridging
      if (a >= 30 && b >= 12) {
        return buildColumnSubtraction(a, b, 0);
      }
      return buildBridgingNumberLine(a, b, "−");
    }
  }

  const intAddMatch = prompt.match(/\b(\d{1,4})\s*\+\s*(\d{1,4})\b/);
  if (intAddMatch && !prompt.includes("/") && !prompt.includes("p +")) {
    const a = Number(intAddMatch[1]);
    const b = Number(intAddMatch[2]);
    // Small bridging through 10 (e.g. 8 + 5, 17 + 6) -> Number Line; 2+/3-digit -> Column Addition
    if (a >= 25 && b >= 12) {
      return buildColumnAddition(a, b, 0);
    }
    return buildBridgingNumberLine(a, b, "+");
  }

  // "100 more than 245" / "10 less than 402"
  const moreLessMatch = lower.match(/\b(1|10|100|1000)\s+(more|less)\s+than\s+(\d{2,5})\b/);
  if (moreLessMatch) {
    const delta = Number(moreLessMatch[1]);
    const isMore = moreLessMatch[2] === "more";
    const base = Number(moreLessMatch[3]);
    const res = isMore ? base + delta : base - delta;
    return {
      methodTitle: `Number Line — ${delta} ${isMore ? "More" : "Less"}`,
      methodTag: "Number Line",
      payload: {
        kind: "number-line",
        mode: "jumps",
        startLabel: String(base),
        jumps: [
          {
            fromLabel: String(base),
            jumpLabel: isMore ? `+${delta}` : `−${delta}`,
            toLabel: String(res),
            title: `Jump ${isMore ? "forward" : "back"} by ${delta}`,
            caption: `Start at ${base} and adjust the ${delta === 1 ? "ones" : delta === 10 ? "tens" : delta === 100 ? "hundreds" : "thousands"} place by ${isMore ? "+" : "−"}${delta} to land on ${res}.`,
            direction: isMore ? "forward" : "back",
          },
        ],
        finalAnswer: String(res),
      },
    };
  }

  // 6. MULTIPLICATION & DIVISION (Array for small tables, Partitioning for 2+/3-digit × 1-digit)
  const multMatch = prompt.match(/\b(\d{1,3})\s*[×x]\s*(\d{1,2})\b/i);
  if (multMatch) {
    const a = Number(multMatch[1]);
    const b = Number(multMatch[2]);
    if (a >= 13 && b >= 2 && b <= 9) {
      return buildPartitionMultiplication(a, b);
    }
    if (b >= 13 && a >= 2 && a <= 9) {
      return buildPartitionMultiplication(b, a);
    }
    if (a >= 2 && a <= 12 && b >= 2 && b <= 12) {
      return buildArrayMultiplicationOrDivision(a, b, "×");
    }
  }

  const divMatch = prompt.match(/\b(\d{2,4})\s*÷\s*(\d{1,3})\b/);
  if (divMatch) {
    const total = Number(divMatch[1]);
    const divisor = Number(divMatch[2]);
    if (divisor === 10 || divisor === 100) {
      const shift = divisor === 10 ? 1 : 2;
      return {
        methodTitle: `Place-Value Shift (÷ ${divisor})`,
        methodTag: "Place Value",
        payload: {
          kind: "diagram-spotlight",
          spotlightType: "generic",
          summaryChips: [
            { label: "Start", value: String(total) },
            { label: "Shift Right", value: `${shift} place${shift > 1 ? "s" : ""}` },
            { label: "Answer", value: String(total / divisor) },
          ],
          steps: [
            {
              title: `Dividing by ${divisor} moves digits right`,
              caption: `Move every digit ${shift} place${shift > 1 ? "s" : ""} to the right on the place-value grid.`,
              equation: `${total} ÷ ${divisor} = ${total / divisor}`,
            },
            {
              title: "Check by multiplying back",
              caption: `${total / divisor} × ${divisor} = ${total}.`,
              equation: `${total / divisor} × ${divisor} = ${total}`,
            },
          ],
          finalAnswer: String(total / divisor),
        },
      };
    }
    if (divisor >= 2 && divisor <= 12 && total % divisor === 0) {
      const quotient = total / divisor;
      if (quotient <= 12) {
        return buildArrayMultiplicationOrDivision(quotient, divisor, "÷");
      }
      // Partition division (e.g. 426 ÷ 3 -> 300 ÷ 3 + 120 ÷ 3 + 6 ÷ 3)
      const parts = partitionPositiveInteger(total);
      const cleanSplit = parts.every((p) => p % divisor === 0)
        ? parts
        : [
            Math.floor(total / (divisor * 100)) * divisor * 100,
            Math.floor((total % (divisor * 100)) / (divisor * 10)) * divisor * 10,
            total % (divisor * 10),
          ].filter((x) => x > 0);
      const quotParts = cleanSplit.map((p) => p / divisor);
      if (cleanSplit.length >= 2 && quotParts.every((q) => Number.isInteger(q))) {
        return {
          methodTitle: `Partitioning Division (${total} ÷ ${divisor})`,
          methodTag: "Partitioning",
          payload: {
            kind: "partition-branch",
            rootValue: String(total),
            rootSubLabel: `÷ ${divisor}`,
            branches: cleanSplit.map((p, i) => ({
              part: String(p),
              operationNote: `÷ ${divisor}`,
              transformed: String(quotParts[i]),
            })),
            combineEquation: `${quotParts.join(" + ")} = ${quotient}`,
            steps: [
              {
                title: `Split ${total} into friendly multiples of ${divisor}`,
                caption: `Partition ${total} into ${cleanSplit.join(" + ")}.`,
                phase: "split",
              },
              {
                title: `Divide each chunk by ${divisor}`,
                caption: cleanSplit
                  .map((p, i) => `${p} ÷ ${divisor} = ${quotParts[i]}`)
                  .join(" · "),
                phase: "transform",
              },
              {
                title: "Add the quotients together",
                caption: `${quotParts.join(" + ")} = ${quotient}.`,
                phase: "combine",
              },
            ],
            finalAnswer: String(quotient),
          },
        };
      }
    }
  }

  // 7. VISUAL-BACKED QUESTIONS (Bar Model, Number Line, Pictogram, Bar Chart, Clock, UK Coins, Shape, Ten-Frame)
  if (visual?.type === "bar-model") {
    const knownParts = visual.parts.filter((p): p is number => typeof p === "number");
    const sumKnown = knownParts.reduce((s, v) => s + v, 0);
    const wholeIsUnknown = visual.whole === "?";
    const computedAnswer = wholeIsUnknown
      ? String(sumKnown)
      : String(Number(visual.whole) - sumKnown);

    return {
      methodTitle: "Bar Model — Part-Whole Method",
      methodTag: "Bar Model",
      payload: {
        kind: "bar-model",
        wholeLabel: wholeIsUnknown ? computedAnswer : String(visual.whole),
        parts: visual.parts.map((p) => ({
          unitValue: p === "?" ? computedAnswer : String(p),
          shaded: p === "?",
          isUnknown: p === "?",
        })),
        steps: wholeIsUnknown
          ? [
              {
                title: "Look at the known parts",
                caption: `The parts along the bottom bar are ${knownParts.join(" and ")}.`,
                phase: "setup",
              },
              {
                title: "Add the parts to find the whole",
                caption: `Combine all parts: ${knownParts.join(" + ")} = ${computedAnswer}.`,
                equation: `${knownParts.join(" + ")} = ${computedAnswer}`,
                phase: "answer",
              },
            ]
          : [
              {
                title: "Identify the whole and known parts",
                caption: `The whole bar is ${visual.whole}. The known ${knownParts.length > 1 ? `parts add up to ${knownParts.join(" + ")} = ${sumKnown}` : `part is ${sumKnown}`}.`,
                equation: knownParts.length > 1 ? `${knownParts.join(" + ")} = ${sumKnown}` : undefined,
                phase: "unit",
              },
              {
                title: "Subtract from the whole to find ?",
                caption: `Take the known total away from the whole: ${visual.whole} − ${sumKnown} = ${computedAnswer}.`,
                equation: `${visual.whole} − ${sumKnown} = ${computedAnswer}`,
                phase: "answer",
              },
            ],
        finalAnswer: answer || computedAnswer,
      },
    };
  }

  if (visual?.type === "number-line" && visual.jump !== undefined) {
    const dest = visual.start + visual.jump;
    return {
      methodTitle: "Number Line — Step-by-Step Jump",
      methodTag: "Number Line",
      payload: {
        kind: "number-line",
        mode: "jumps",
        startLabel: String(visual.start),
        jumps: [
          {
            fromLabel: String(visual.start),
            jumpLabel: visual.jump > 0 ? `+${visual.jump}` : String(visual.jump),
            toLabel: String(dest),
            title: `Start at ${visual.start} and jump ${visual.jump > 0 ? `+${visual.jump}` : visual.jump}`,
            caption: `Follow the jump arrow from ${visual.start} (${visual.jump > 0 ? "counting forward" : "counting back"} by ${Math.abs(visual.jump)}) to land on ${dest}.`,
            direction: visual.jump >= 0 ? "forward" : "back",
          },
        ],
        finalAnswer: answer || String(dest),
      },
    };
  }

  if (visual?.type === "pictogram") {
    const rowSteps = visual.rows.map((r) => {
      const full = Math.floor(r.value / visual.keyVal);
      const half = r.value % visual.keyVal >= visual.keyVal / 2;
      return {
        label: r.label,
        value: `${r.value} (${full} full${half ? " + ½" : ""})`,
      };
    });
    return {
      methodTitle: `Pictogram Key Working (1 symbol = ${visual.keyVal})`,
      methodTag: "Pictogram",
      payload: {
        kind: "diagram-spotlight",
        spotlightType: "pictogram",
        summaryChips: rowSteps,
        steps: [
          {
            title: `Check the Key first`,
            caption: `1 full symbol = ${visual.keyVal}${visual.keyVal % 2 === 0 ? `, so a half symbol = ${visual.keyVal / 2}` : ""}.`,
            equation: `1 symbol = ${visual.keyVal}`,
          },
          {
            title: "Count each row using the key",
            caption: rowSteps.map((r) => `${r.label}: ${r.value}`).join(" · "),
          },
          {
            title: "Answer the question",
            caption: `Use the row totals to give the final answer: ${answer}.`,
            equation: answer,
          },
        ],
        finalAnswer: answer,
      },
    };
  }

  if (visual?.type === "bar-chart") {
    return {
      methodTitle: "Reading the Bar Chart Scale",
      methodTag: "Bar Chart",
      payload: {
        kind: "diagram-spotlight",
        spotlightType: "bar-chart",
        summaryChips: visual.bars.map((b) => ({
          label: b.label,
          value: `${b.value} ${visual.unit}`,
        })),
        steps: [
          {
            title: "Read each bar carefully against the scaled axis",
            caption: visual.bars.map((b) => `${b.label} = ${b.value}`).join(" · "),
          },
          {
            title: "Calculate or compare the needed bars",
            caption: `Use the bar heights to solve the prompt: ${answer}.`,
            equation: answer,
          },
        ],
        finalAnswer: answer,
      },
    };
  }

  if (visual?.type === "venn") {
    const regionText =
      visual.targetRegion === "both"
        ? `the middle overlap (${visual.leftLabel} AND ${visual.rightLabel})`
        : visual.targetRegion === "left"
        ? `the left circle only (${visual.leftLabel})`
        : visual.targetRegion === "right"
        ? `the right circle only (${visual.rightLabel})`
        : `outside both circles (${visual.neitherLabel ?? "Neither"})`;
    return {
      methodTitle: "Sorting on a Venn Diagram",
      methodTag: "Venn Diagram",
      payload: {
        kind: "diagram-spotlight",
        spotlightType: "bar-chart",
        summaryChips: [
          { label: "Left Circle", value: visual.leftLabel },
          { label: "Right Circle", value: visual.rightLabel },
          ...(visual.targetItem ? [{ label: "Card", value: visual.targetItem }] : []),
        ],
        steps: [
          {
            title: `Test "${visual.targetItem ?? "the item"}" against "${visual.leftLabel}"`,
            caption: `Check if it satisfies the left circle rule first.`,
          },
          {
            title: `Test "${visual.targetItem ?? "the item"}" against "${visual.rightLabel}"`,
            caption: `Check if it satisfies the right circle rule too.`,
          },
          {
            title: "Place in the matching region",
            caption: visual.targetRegion
              ? `It belongs in ${regionText}.`
              : `Use both rules together: ${answer}.`,
            equation: answer,
          },
        ],
        finalAnswer: answer,
      },
    };
  }

  if (visual?.type === "tally-chart") {
    return {
      methodTitle: "Counting 5-Gates on a Tally Chart",
      methodTag: "Tally Chart",
      payload: {
        kind: "diagram-spotlight",
        spotlightType: "bar-chart",
        summaryChips: visual.rows.map((r) => ({
          label: r.label,
          value: String(r.count),
        })),
        steps: [
          {
            title: "Count each full 5-gate in 5s, then count on the extra strokes",
            caption: visual.rows
              .map((r) => `${r.label} = ${r.count} (${Math.floor(r.count / 5)} × 5 + ${r.count % 5})`)
              .join(" · "),
          },
          {
            title: "Use the totals to answer the question",
            caption: `Final answer: ${answer}.`,
            equation: answer,
          },
        ],
        finalAnswer: answer,
      },
    };
  }

  if (visual?.type === "clock") {
    const min = visual.minute;
    const hr = visual.hour;
    const minPos = Math.round(min / 5) || 12;
    const minsLabel =
      min === 0
        ? "pointing straight up at 12 (o'clock)"
        : min === 15
        ? "pointing at 3 (quarter past / 15 minutes)"
        : min === 30
        ? "pointing at 6 (half past / 30 minutes)"
        : min === 45
        ? "pointing at 9 (quarter to / 45 minutes)"
        : `at ${min} minutes (count in 5s to ${minPos})`;
    return {
      methodTitle: "Reading the Analogue Clock",
      methodTag: "Clock Guide",
      payload: {
        kind: "diagram-spotlight",
        spotlightType: "clock",
        clockHint: { hour: hr, minute: min },
        summaryChips: [
          { label: "Hour Hand", value: min >= 45 ? `Approaching ${(hr % 12) + 1}` : `Past ${hr}` },
          { label: "Minute Hand", value: `${min} mins` },
        ],
        steps: [
          {
            title: "Check the shorter Hour Hand",
            caption: `The dark hour hand shows the hour is ${min === 0 ? `on ${hr}` : min >= 45 ? `nearly ${(hr % 12) + 1}` : `just past ${hr}`}.`,
          },
          {
            title: "Count around the Minute Hand in 5s",
            caption: `The teal minute hand is ${minsLabel}.`,
          },
          {
            title: "Write or adjust the time",
            caption: `Final answer: ${answer}.`,
            equation: answer,
          },
        ],
        finalAnswer: answer,
      },
    };
  }

  if (visual?.type === "uk-coins") {
    const sorted = [...visual.coins].sort((a, b) => coinToPence(b) - coinToPence(a));
    let running = 0;
    const coinProgression = sorted.map((c) => {
      running += coinToPence(c);
      return { coin: c, runningTotal: formatPence(running) };
    });
    return {
      methodTitle: "Counting UK Coins (Largest to Smallest)",
      methodTag: "UK Money",
      payload: {
        kind: "diagram-spotlight",
        spotlightType: "uk-coins",
        coinProgression,
        summaryChips: [
          { label: "Coins", value: `${sorted.length}` },
          { label: "Total", value: formatPence(running) },
        ],
        steps: [
          {
            title: "Order the coins from largest to smallest",
            caption: `Start with the biggest value first: ${sorted.join(" + ")}.`,
          },
          {
            title: "Keep a running total as you count on",
            caption: coinProgression
              .map((c) => `${c.coin} → ${c.runningTotal}`)
              .join(" · "),
            equation: `${sorted.join(" + ")} = ${formatPence(running)}`,
          },
          {
            title: "Check the final answer",
            caption: `Answer: ${answer}.`,
            equation: answer,
          },
        ],
        finalAnswer: answer,
      },
    };
  }

  if (visual?.type === "ten-frame") {
    const red = visual.red;
    const yellow = visual.yellow ?? 0;
    const toTen = Math.max(0, 10 - red);
    const overflow = Math.max(0, red + yellow - 10);
    return {
      methodTitle: "Ten-Frame — Make 10 Strategy",
      methodTag: "Ten-Frame",
      payload: {
        kind: "diagram-spotlight",
        spotlightType: "ten-frame",
        summaryChips: [
          { label: "Red", value: String(red) },
          ...(yellow > 0 ? [{ label: "Yellow", value: String(yellow) }] : []),
          { label: "To Fill 10", value: String(toTen) },
        ],
        steps:
          yellow > 0 && red + yellow > 10
            ? [
                {
                  title: "Fill the first ten-frame to make 10",
                  caption: `Start with ${red} red counters. Add ${toTen} yellow counters to make a full 10.`,
                  equation: `${red} + ${toTen} = 10`,
                },
                {
                  title: "Add the remaining counters in the second frame",
                  caption: `There are ${overflow} more counters left: 10 + ${overflow} = ${red + yellow}.`,
                  equation: `10 + ${overflow} = ${red + yellow}`,
                },
              ]
            : [
                {
                  title: "Count the filled spaces on the ten-frame",
                  caption: `There are ${red + yellow} counters shown and ${Math.max(0, 10 - (red + yellow))} empty spaces to make 10.`,
                  equation: answer,
                },
              ],
        finalAnswer: answer,
      },
    };
  }

  // 8. UK MONEY CHANGE (Number Line Counting On!)
  const changeMatch = prompt.match(/(?:costs?|buys?.*?for)\s+(\d{1,2})p.*?(?:from|with)\s+(£1|£2|£5|50p)/i);
  if (changeMatch) {
    const costP = Number(changeMatch[1]);
    const paidP = coinToPence(changeMatch[2]);
    if (paidP > costP) {
      const nextTen = Math.ceil((costP + 1) / 10) * 10;
      const j1 = nextTen - costP;
      const j2 = paidP - nextTen;
      const changeP = paidP - costP;
      const jumps: NumberLineJumpStep[] =
        j1 > 0 && j2 > 0
          ? [
              {
                fromLabel: `${costP}p`,
                jumpLabel: `+${j1}p`,
                toLabel: `${nextTen}p`,
                title: `Count on to the next 10p (${nextTen}p)`,
                caption: `From ${costP}p, add ${j1}p to reach ${nextTen}p.`,
                direction: "forward",
              },
              {
                fromLabel: `${nextTen}p`,
                jumpLabel: `+${formatPence(j2)}`,
                toLabel: formatPence(paidP),
                title: `Count on to ${formatPence(paidP)}`,
                caption: `From ${nextTen}p, add ${formatPence(j2)} to reach ${formatPence(paidP)}. Total change = ${formatPence(changeP)}.`,
                direction: "forward",
              },
            ]
          : [
              {
                fromLabel: `${costP}p`,
                jumpLabel: `+${formatPence(changeP)}`,
                toLabel: formatPence(paidP),
                title: `Count on from ${costP}p to ${formatPence(paidP)}`,
                caption: `The difference is ${formatPence(changeP)}.`,
                direction: "forward",
              },
            ];
      return {
        methodTitle: "Number Line — Shopkeeper's Counting-On Method",
        methodTag: "Number Line",
        payload: {
          kind: "number-line",
          mode: "jumps",
          startLabel: `${costP}p`,
          jumps,
          finalAnswer: answer || formatPence(changeP),
        },
      };
    }
  }

  // 9. RECTANGLE PERIMETER / AREA
  const rectMatch = prompt.match(/(\d+)\s*(cm|m)\s*(?:by|long and)\s*(\d+)\s*(cm|m)/i);
  if (rectMatch && /perimeter|area/i.test(lower)) {
    const l = Number(rectMatch[1]);
    const unit = rectMatch[2];
    const w = Number(rectMatch[3]);
    const isPerimeter = /perimeter/i.test(lower);
    return {
      methodTitle: isPerimeter
        ? "Rectangle Perimeter — Add All 4 Sides"
        : "Rectangle Area — Length × Width",
      methodTag: isPerimeter ? "Perimeter" : "Area",
      payload: {
        kind: "diagram-spotlight",
        spotlightType: "shape",
        summaryChips: [
          { label: "Length", value: `${l} ${unit}` },
          { label: "Width", value: `${w} ${unit}` },
          {
            label: isPerimeter ? "Perimeter" : "Area",
            value: isPerimeter ? `${2 * (l + w)} ${unit}` : `${l * w} ${unit}²`,
          },
        ],
        steps: isPerimeter
          ? [
              {
                title: "Label opposite equal sides",
                caption: `A rectangle has two sides of ${l} ${unit} and two sides of ${w} ${unit}.`,
              },
              {
                title: "Add all 4 sides around the outside",
                caption: `${l} + ${w} + ${l} + ${w} = ${2 * (l + w)} ${unit}.`,
                equation: `${l} + ${w} + ${l} + ${w} = ${2 * (l + w)} ${unit}`,
              },
            ]
          : [
              {
                title: "Multiply length by width",
                caption: `Area counts the squares inside: ${l} × ${w} = ${l * w} ${unit}².`,
                equation: `${l} × ${w} = ${l * w} ${unit}²`,
              },
              ...(answer && !answer.includes(`${l * w} ${unit}²`)
                ? [
                    {
                      title: "Finish the problem step",
                      caption: `Use the area (${l * w} ${unit}²) to finish: ${answer}.`,
                      equation: answer,
                    },
                  ]
                : []),
            ],
        finalAnswer: answer,
      },
    };
  }

  // 10. SMART DOMAIN-AWARE STRUCTURED FALLBACK (never a blank or raw wall of text)
  const domain = detectMathDomain(prompt);
  const hintMap: Record<string, { title: string; step1: string; step2: string }> = {
    time: {
      title: "Time Strategy",
      step1: "Identify the starting time and whether we are counting forward or back in minutes/hours.",
      step2: "Bridge to the next whole hour first, then add any remaining minutes.",
    },
    money: {
      title: "UK Money Strategy",
      step1: "Remember £1 = 100p. Group pounds and pence separately or convert to pence.",
      step2: "Check the total or count on to find change cleanly.",
    },
    fractions: {
      title: "Fraction & Decimal Strategy",
      step1: "Check the denominator (how many equal parts make the whole) and numerator (how many parts are shaded).",
      step2: "Use equivalent bars or tenths/hundredths to compare accurately.",
    },
    "shape-2d": {
      title: "2D Shape Properties",
      step1: "Count the straight sides, corners (vertices), and check for right angles or parallel sides.",
      step2: "Match the counted properties to the shape name.",
    },
    "shape-3d": {
      title: "3D Shape Properties",
      step1: "Count flat/curved faces, straight edges where faces meet, and pointed vertices.",
      step2: "Visualise the 3D solid from front, top, and sides.",
    },
    "data-tally": {
      title: "Tally & Frequency Check",
      step1: "Remember each full tally gate represents 5.",
      step2: "Count in 5s first, then add the single marks left over.",
    },
  };

  const guide = hintMap[domain] ?? {
    title: "Step-by-Step Strategy",
    step1: "Spot the key numbers and mathematical words in the question.",
    step2: "Model the calculation step by step and check that the answer makes sense.",
  };

  return {
    methodTitle: guide.title,
    methodTag: "Visual Guide",
    payload: {
      kind: "diagram-spotlight",
      spotlightType: "generic",
      summaryChips: [{ label: "Target Answer", value: answer }],
      steps: [
        {
          title: "1. Understand the clue",
          caption: guide.step1,
        },
        {
          title: "2. Work through the method",
          caption: guide.step2,
        },
        {
          title: "3. Confirm the answer",
          caption: `Final result: ${answer}.`,
          equation: answer,
        },
      ],
      finalAnswer: answer,
    },
  };
}
