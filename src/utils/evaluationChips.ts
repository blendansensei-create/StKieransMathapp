import {
  LessonEvaluationChips,
  LessonPlan,
  ManipulativeTool,
  NIStrand,
  POSITIVE_PROCESS_CHIPS,
  SupportGroup,
  YearGroup,
} from "../types";

export type GroupYearBand = "lower" | "upper";

export type EvaluationTopicKey =
  | "coordinates-compass"
  | "symmetry"
  | "angles"
  | "shape-properties"
  | "ratio-percent"
  | "fractions-decimals"
  | "handling-data"
  | "time-clocks"
  | "uk-money"
  | "area-perimeter"
  | "metric-measures"
  | "mult-div"
  | "column-add-sub"
  | "place-value"
  | "early-number";

const LOWER_YEARS = new Set<YearGroup>(["P2", "P3", "P4"]);

const YEAR_RANK: Record<YearGroup, number> = {
  P2: 2,
  P3: 3,
  P4: 4,
  P5: 5,
  P6: 6,
  P7: 7,
};

/**
 * Classifies a support group into Lower Primary (P2/P3/P4) vs Upper Primary (P5/P6/P7)
 * so early-number manipulative chips never bleed into KS2 upper-primary evaluations.
 */
export function resolveGroupYearBand(
  group: Pick<SupportGroup, "name" | "pupils">
): {
  band: GroupYearBand;
  label: string;
  primaryYear: YearGroup;
} {
  if (group.pupils.length === 0) {
    const upperFromName = /\bP[567]\b/i.test(group.name);
    return {
      band: upperFromName ? "upper" : "lower",
      label: upperFromName ? "P5–P7" : "P3–P4",
      primaryYear: upperFromName ? "P5" : "P4",
    };
  }

  let upperCount = 0;
  let lowerCount = 0;
  let highestYear: YearGroup = group.pupils[0].yearGroup;
  const distinctYears = new Set<YearGroup>();

  for (const p of group.pupils) {
    distinctYears.add(p.yearGroup);
    if (LOWER_YEARS.has(p.yearGroup)) lowerCount += 1;
    else upperCount += 1;
    if (YEAR_RANK[p.yearGroup] > YEAR_RANK[highestYear]) {
      highestYear = p.yearGroup;
    }
  }

  const band: GroupYearBand = upperCount >= lowerCount ? "upper" : "lower";
  const sortedYears = Array.from(distinctYears).sort(
    (a, b) => YEAR_RANK[a] - YEAR_RANK[b]
  );
  const label =
    sortedYears.length === 1
      ? sortedYears[0]
      : `${sortedYears[0]}–${sortedYears[sortedYears.length - 1]}`;

  return { band, label, primaryYear: highestYear };
}

function matchEvaluationTopicFromText(
  text: string,
  band: GroupYearBand
): EvaluationTopicKey | null {
  const t = text.toLowerCase();
  if (!t.trim()) return null;

  // Shape & Space sub-topics
  if (/coordinate|quadrant|compass|clockwise|anticlockwise|anti-clockwise|grid ref|\bturns?\b/.test(t)) {
    return "coordinates-compass";
  }
  if (/symmetr|mirror line|reflect/.test(t)) {
    return "symmetry";
  }
  if (/\bangles?\b|\bacute\b|\bobtuse\b|\breflex\b|protractor|degrees|90°|right angle/.test(t)) {
    return "angles";
  }
  if (/\b2d\b|\b3d\b|polygon|\bvertex\b|\bvertices\b|\bfaces\b|\bedges\b|\bnets?\b|triangle|quadrilateral|pentagon|hexagon|cuboid|\bprisms?\b|\bpyramids?\b|\bshapes?\b/.test(t)) {
    return "shape-properties";
  }

  // Handling Data (strict word boundaries so "mentally" NEVER matches "tally", "meaning" never matches "mean", "arrange" never matches "range")
  if (/\bmean\b|\baverage\b|\brange\b|bar chart|pictogram|\btally\b|\btallies\b|\bfrequency\b|\bvenn\b|\bcarroll\b|\bgraphs?\b|\baxis\b|\bdata\b|survey|line graph|pie chart/.test(t)) {
    return "handling-data";
  }

  // Ratio & Percentages
  if (/\bratio\b|\bproportion\b|percent|%|\bscale\s+factor|\bscaling\b/.test(t)) {
    return "ratio-percent";
  }

  // Fractions & Decimals
  if (/fraction|decimal|tenth|hundredth|equivalent|mixed number|improper|numerator|denominator|\b\d+\/\d+\b/.test(t)) {
    return "fractions-decimals";
  }

  // Measures sub-topics
  if (/\btime\b|\bclocks?\b|o['’]clock|half past|quarter past|quarter to|elapsed|timetable|24-hour|\bminutes?\b|\bhours?\b/.test(t)) {
    return "time-clocks";
  }
  if (/\bmoney\b|\bcoins?\b|\bpence\b|\bpounds?\b|£|change from|\bbudget\b|\bshop\b|\bcosts?\b/.test(t)) {
    return "uk-money";
  }
  if (/\barea\b|\bperimeter\b|cm²|m²/.test(t)) {
    return "area-perimeter";
  }
  if (/\blength\b|\bruler\b|\bcm\b|\bmm\b|\bmetres?\b|\bkm\b|\bmass\b|\bweight\b|\bweighing\b|\bgrams?\b|\bkg\b|\bscales?\b|\bcapacity\b|\bjug\b|\bml\b|\blitres?\b|\bmeasure\w*\b|\bconvert\w*\b/.test(t)) {
    return "metric-measures";
  }

  // Number sub-topics
  if (/multipl|divis|times table|\bfactors?\b|\bmultiples?\b|grid method|bus stop|short division|\barray\b|\bproduct\b|share equally|remainder/.test(t)) {
    return "mult-div";
  }
  if (/\bcolumn\b|exchange|regroup|carry|written add|written sub|subtract|addition|difference|mental calc/.test(t)) {
    return "column-add-sub";
  }
  if (/place value|hundred|thousand|partition|\bround\w*\b|100 more|10 more|base-10|dienes|\bdigit\b/.test(t)) {
    return "place-value";
  }
  if (/bridge|bond|ten-frame|10-frame|counter|subitis|number line|double|halv|count on/.test(t)) {
    return band === "lower" ? "early-number" : "column-add-sub";
  }

  return null;
}

/**
 * Detects the active evaluation topic from the lesson title, objective, strand, and tool.
 * Always checks the lesson title first so secondary mentions in objectives never hijack the topic.
 */
export function detectEvaluationTopic(
  lessonTitle: string,
  targetStrand?: NIStrand,
  recommendedTool?: ManipulativeTool,
  niObjective?: string,
  band: GroupYearBand = "lower"
): EvaluationTopicKey {
  const fromTitle = matchEvaluationTopicFromText(lessonTitle, band);
  if (fromTitle) return fromTitle;

  const fromObjective = matchEvaluationTopicFromText(niObjective ?? "", band);
  if (fromObjective) return fromObjective;

  // Tool & strand fallbacks
  if (recommendedTool === "coord-compass") return "coordinates-compass";
  if (recommendedTool === "symmetry-grid") return "symmetry";
  if (recommendedTool === "angle-comparer") return "angles";
  if (recommendedTool === "shape-explorer") return "shape-properties";
  if (recommendedTool === "data-visualizer" || targetStrand === "Handling Data") {
    return "handling-data";
  }
  if (recommendedTool === "fraction-visual") return "fractions-decimals";
  if (recommendedTool === "clock") return "time-clocks";
  if (recommendedTool === "uk-money") return "uk-money";
  if (recommendedTool === "ruler" || recommendedTool === "jug-scales" || targetStrand === "Measures") {
    return "metric-measures";
  }
  if (targetStrand === "Shape & Space") return "shape-properties";
  if (recommendedTool === "ten-frames" || recommendedTool === "hundred-square") {
    return band === "lower" ? "early-number" : "place-value";
  }
  if (recommendedTool === "base-10") return "place-value";

  return band === "lower" ? "early-number" : "column-add-sub";
}

const FALLBACK_CHIP_LIBRARY: Record<
  EvaluationTopicKey,
  { lower: LessonEvaluationChips; upper: LessonEvaluationChips }
> = {
  "coordinates-compass": {
    lower: {
      canDo: [
        "Followed compass turns accurately",
        "Plotted simple (x, y) grid points",
        "Used directional vocabulary clearly",
      ],
      needsSupport: [
        "Needed support with quarter/half turns",
        "Needed prompt to read along before up",
        "Unsure linking N/E/S/W to turns",
      ],
      commonMistakes: [
        "Swapped x and y axes",
        "Confused clockwise / anticlockwise",
        "Counted squares instead of grid lines",
      ],
    },
    upper: {
      canDo: [
        "Plotted (x, y) accurately",
        "Identified polygon vertices",
        "Described compass & grid translations",
      ],
      needsSupport: [
        "Needed support with compass turns",
        "Couldn't complete diagonal reflection",
        "Needed scaffold to find missing vertex",
      ],
      commonMistakes: [
        "Swapped x and y axes",
        "Confused clockwise / anticlockwise",
        "Missed a vertex when counting sides",
      ],
    },
  },
  symmetry: {
    lower: {
      canDo: [
        "Spotted vertical lines of symmetry",
        "Reflected simple shapes accurately",
        "Checked symmetry with mirror cleanly",
      ],
      needsSupport: [
        "Needed support with horizontal mirror lines",
        "Needed grid counting help to reflect",
        "Unsure how many lines of symmetry",
      ],
      commonMistakes: [
        "Translated instead of reflecting",
        "Miscounted squares from mirror line",
        "Assumed every rectangle has diagonal symmetry",
      ],
    },
    upper: {
      canDo: [
        "Completed vertical & horizontal reflections",
        "Identified all lines of symmetry accurately",
        "Reflected across a diagonal mirror line",
      ],
      needsSupport: [
        "Couldn't complete diagonal reflection",
        "Needed support checking rotational symmetry",
        "Needed scaffold plotting reflected vertices",
      ],
      commonMistakes: [
        "Translated shape instead of reflecting",
        "Miscounted perpendicular distance to mirror line",
        "Assumed parallelogram has 2 lines of symmetry",
      ],
    },
  },
  angles: {
    lower: {
      canDo: [
        "Identified right angles accurately",
        "Sorted turns smaller/larger than 90°",
        "Used right-angle tester confidently",
      ],
      needsSupport: [
        "Needed support testing rotated right angles",
        "Unsure comparing acute and obtuse turns",
        "Needed prompt linking 1/4 turn to right angle",
      ],
      commonMistakes: [
        "Judged angle size by arm length",
        "Missed right angles not aligned horizontally",
        "Confused acute and obtuse labels",
      ],
    },
    upper: {
      canDo: [
        "Classified acute, obtuse & reflex angles",
        "Calculated missing angles on a straight line",
        "Estimated & measured angles accurately",
      ],
      needsSupport: [
        "Needed support reading inner/outer protractor scale",
        "Needed prompt for angles around a point (360°)",
        "Struggled with multi-step angle reasoning",
      ],
      commonMistakes: [
        "Read wrong protractor scale (e.g. 130° for 50°)",
        "Confused acute and obtuse categories",
        "Subtracted from 100° instead of 180°",
      ],
    },
  },
  "shape-properties": {
    lower: {
      canDo: [
        "Named 2D & 3D shapes accurately",
        "Counted sides, corners & flat faces",
        "Sorted shapes by simple properties",
      ],
      needsSupport: [
        "Needed support counting 3D edges/vertices",
        "Unsure naming pentagon, hexagon & octagon",
        "Needed concrete models to inspect faces",
      ],
      commonMistakes: [
        "Confused faces, edges and vertices",
        "Missed a vertex when counting sides",
        "Called a 3D cube a square",
      ],
    },
    upper: {
      canDo: [
        "Identified polygon vertices & parallel sides",
        "Matched 3D shapes to their nets accurately",
        "Classified triangles & quadrilaterals accurately",
      ],
      needsSupport: [
        "Needed support visualising 3D nets",
        "Needed prompt for parallel vs perpendicular",
        "Couldn't distinguish regular vs irregular polygons",
      ],
      commonMistakes: [
        "Confused faces, edges and vertices",
        "Missed a vertex when counting sides",
        "Assumed all triangles are equilateral",
      ],
    },
  },
  "ratio-percent": {
    lower: {
      canDo: [
        "Found 50% (half) and 25% (quarter) accurately",
        "Used bar model to share quantities",
        "Scaled simple recipes cleanly",
      ],
      needsSupport: [
        "Needed support linking 50% to half",
        "Needed scaffold setting out equal groups",
        "Unsure how to scale up a pattern",
      ],
      commonMistakes: [
        "Added instead of multiplying when scaling",
        "Confused 25% with dividing by 25",
        "Missed unequal parts on bar model",
      ],
    },
    upper: {
      canDo: [
        "Found 10%/50% benchmark accurately",
        "Used bar model effectively",
        "Scaled ratios accurately in word problems",
      ],
      needsSupport: [
        "Couldn't connect % to fraction/decimal",
        "Needed support scaling ratio",
        "Struggled with multi-step percentage discounts",
      ],
      commonMistakes: [
        "Added instead of multiplying when scaling",
        "Confused 1/5 with 15%",
        "Divided by 100 wrong when finding 1%",
      ],
    },
  },
  "fractions-decimals": {
    lower: {
      canDo: [
        "Identified halves, quarters & thirds accurately",
        "Found unit fractions of amounts with bars",
        "Recognised simple equivalent fractions (1/2 = 2/4)",
      ],
      needsSupport: [
        "Needed bar model to find fraction of an amount",
        "Needed support comparing different denominators",
        "Unsure dividing whole into equal parts",
      ],
      commonMistakes: [
        "Assumed larger denominator means larger fraction",
        "Counted unshaded parts instead of total parts",
        "Added denominators when adding fractions",
      ],
    },
    upper: {
      canDo: [
        "Found non-unit fractions of amounts accurately",
        "Generated equivalent fractions & simplified",
        "Converted between fractions & decimals cleanly",
      ],
      needsSupport: [
        "Couldn't find common denominator independently",
        "Needed bar model scaffold for multi-step fractions",
        "Needed support ordering tenths & hundredths",
      ],
      commonMistakes: [
        "Added denominators when adding fractions",
        "Thought 0.45 > 0.6 because 45 > 6",
        "Multiplied numerator without multiplying denominator",
      ],
    },
  },
  "handling-data": {
    lower: {
      canDo: [
        "Read pictogram key & half-symbols accurately",
        "Read bar chart scale accurately",
        "Counted tally gates in 5s cleanly",
      ],
      needsSupport: [
        "Needed support with half-symbol values",
        "Needed help finding difference between two bars",
        "Needed prompt sorting into Venn / Carroll overlap",
      ],
      commonMistakes: [
        "Counted pictogram symbols as 1 instead of key",
        "Misread intervals on the scale",
        "Placed overlap items in only one Venn circle",
      ],
    },
    upper: {
      canDo: [
        "Read scaled axis accurately",
        "Calculated mean accurately",
        "Interpreted multi-step chart comparisons",
      ],
      needsSupport: [
        "Needed help finding range",
        "Struggled with multi-step word problem",
        "Needed scaffold reading values between axis ticks",
      ],
      commonMistakes: [
        "Confused mean and range",
        "Misread intervals on the scale",
        "Forgot to divide when finding the mean",
      ],
    },
  },
  "time-clocks": {
    lower: {
      canDo: [
        "Read o'clock, half past & quarter times accurately",
        "Matched analogue and digital clock times",
        "Counted around clock face in 5-minute steps",
      ],
      needsSupport: [
        "Needed support telling quarter to the hour",
        "Needed geared clock to model elapsed time",
        "Unsure how many minutes past vs to the hour",
      ],
      commonMistakes: [
        "Swapped hour hand and minute hand",
        "Read quarter to 4 as 4:45 instead of 3:45",
        "Counted 100 minutes in an hour instead of 60",
      ],
    },
    upper: {
      canDo: [
        "Read 12-hour & 24-hour times accurately",
        "Bridged the hour on a time number line",
        "Interpreted real-life timetables accurately",
      ],
      needsSupport: [
        "Needed support calculating duration across hours",
        "Needed prompt converting pm times to 24-hour",
        "Struggled with multi-step timetable intervals",
      ],
      commonMistakes: [
        "Treated 1 hour as 100 minutes in column working",
        "Added 10 instead of 12 for 24-hour pm conversion",
        "Read quarter to 7 as 7:45",
      ],
    },
  },
  "uk-money": {
    lower: {
      canDo: [
        "Combined UK coins largest-to-smallest accurately",
        "Made target amounts in more than one way",
        "Counted on accurately to find change from £1",
      ],
      needsSupport: [
        "Needed support counting mixed silver & bronze coins",
        "Needed number line to find change",
        "Unsure converting 100p to £1",
      ],
      commonMistakes: [
        "Counted number of coins instead of coin value",
        "Wrote £1.5 instead of £1.05",
        "Subtracted wrong way when calculating change",
      ],
    },
    upper: {
      canDo: [
        "Aligned decimal points cleanly in £/p calculations",
        "Calculated multi-item totals & change accurately",
        "Converted fluently between pence and pounds",
      ],
      needsSupport: [
        "Needed support with multi-step shopping problems",
        "Needed scaffold finding change from £10 / £20",
        "Needed prompt aligning pounds and pence",
      ],
      commonMistakes: [
        "Wrote £2.5 meaning £2.05 instead of £2.50",
        "Forgot to convert pence to pounds before adding",
        "Misaligned decimal points in column working",
      ],
    },
  },
  "area-perimeter": {
    lower: {
      canDo: [
        "Measured & added all sides for perimeter",
        "Counted unit squares accurately for area",
        "Included correct cm / cm² units",
      ],
      needsSupport: [
        "Needed prompt to label opposite equal sides",
        "Needed grid squares to model area",
        "Unsure which measurement is inside vs outside",
      ],
      commonMistakes: [
        "Confused area and perimeter",
        "Added only 2 sides of the rectangle",
        "Forgot units (cm vs cm²)",
      ],
    },
    upper: {
      canDo: [
        "Calculated rectangle & compound perimeters accurately",
        "Used length × width fluently for area",
        "Found missing side lengths from area/perimeter",
      ],
      needsSupport: [
        "Needed support splitting compound shapes",
        "Couldn't deduce unlabelled missing edges",
        "Needed scaffold for area word problems",
      ],
      commonMistakes: [
        "Confused area and perimeter formulas",
        "Added only 2 sides instead of all 4",
        "Multiplied perimeter sides or omitted cm²/m² units",
      ],
    },
  },
  "metric-measures": {
    lower: {
      canDo: [
        "Read ruler, jug & scale markings accurately",
        "Chose appropriate metric units (cm/g/ml)",
        "Estimated & compared measures sensibly",
      ],
      needsSupport: [
        "Needed support reading halfway marks on scales",
        "Needed reminder to align object at 0 cm",
        "Unsure linking 1000 g to 1 kg / 1000 ml to 1 l",
      ],
      commonMistakes: [
        "Measured from 1 cm mark instead of 0 cm",
        "Misread unlabelled scale intervals",
        "Confused cm and m (or g and kg)",
      ],
    },
    upper: {
      canDo: [
        "Converted accurately between mm/cm/m/km & g/kg/ml/l",
        "Read complex decimal & stepped scales accurately",
        "Solved multi-step metric measure problems",
      ],
      needsSupport: [
        "Needed place-value grid to multiply/divide by 1000",
        "Needed help reading unlabelled divisions on scales",
        "Struggled mixing units in one word problem",
      ],
      commonMistakes: [
        "Multiplied instead of dividing when converting units",
        "Used ×100 instead of ×1000 for g/kg or ml/l",
        "Misread interval value between marked ticks",
      ],
    },
  },
  "mult-div": {
    lower: {
      canDo: [
        "Recalled target times tables fluently",
        "Used arrays & skip-counting accurately",
        "Connected multiplication facts to division",
      ],
      needsSupport: [
        "Needed array / equal groups to model division",
        "Needed support partitioning 2-digit × 1-digit",
        "Hesitant on 6×, 7×, 8× or 9× facts",
      ],
      commonMistakes: [
        "Added instead of multiplying groups",
        "Dropped a zero when multiplying tens",
        "Ignored remainder in division problem",
      ],
    },
    upper: {
      canDo: [
        "Used partitioning / formal multiplication accurately",
        "Completed short division with remainders cleanly",
        "Applied inverse operations to check answers",
      ],
      needsSupport: [
        "Needed scaffold setting out long/grid multiplication",
        "Needed support carrying remainders in short division",
        "Needed prompt interpreting remainders in context",
      ],
      commonMistakes: [
        "Forgot zero placeholder in 2-digit multiplication",
        "Dropped carried digit when multiplying tens/hundreds",
        "Misinterpreted remainder in word problem context",
      ],
    },
  },
  "column-add-sub": {
    lower: {
      canDo: [
        "Aligned H / T / U columns accurately",
        "Exchanged 1 ten for 10 ones accurately",
        "Bridged cleanly through 10 and 100",
      ],
      needsSupport: [
        "Needed Base-10 to model exchanging tens",
        "Needed support crossing zero in subtraction",
        "Needed scaffold setting out column sums",
      ],
      commonMistakes: [
        "Subtracted smaller digit from larger (top-bottom flip)",
        "Forgot to cross out & reduce exchanged ten",
        "Forgot to add the carried ten",
      ],
    },
    upper: {
      canDo: [
        "Completed multi-digit exchange accurately",
        "Aligned decimal places cleanly in column +/-",
        "Selected efficient mental strategies (compensating/bridging)",
      ],
      needsSupport: [
        "Needed support exchanging across zero placeholders",
        "Needed prompt adding trailing zeros in decimals",
        "Struggled choosing operation in 2-step problems",
      ],
      commonMistakes: [
        "Subtracted top from bottom instead of exchanging",
        "Misaligned decimal points (e.g. 14.6 − 6.85)",
        "Forgot to add carried digit or reduce exchanged column",
      ],
    },
  },
  "place-value": {
    lower: {
      canDo: [
        "Successfully built number with Base-10",
        "Partitioned 3-digit numbers accurately",
        "Found 10 / 100 more or less cleanly",
      ],
      needsSupport: [
        "Needed support grouping tens into hundreds",
        "Relied heavily on 100-square",
        "Needed support crossing 100 boundaries",
      ],
      commonMistakes: [
        "Reversed digits",
        "Omitted zero placeholder (e.g. wrote 34 for 304)",
        "Stated face value instead of place value of digit",
      ],
    },
    upper: {
      canDo: [
        "Identified digit value up to 10,000+ & decimals",
        "Rounded accurately to nearest 10, 100 & 1,000",
        "Multiplied & divided fluently by 10, 100 & 1,000",
      ],
      needsSupport: [
        "Needed place-value chart for ×/÷ 100",
        "Needed number line to round halfway numbers",
        "Needed support ordering decimals with different lengths",
      ],
      commonMistakes: [
        "Added a zero to decimals when multiplying by 10",
        "Rounded the wrong place-value column",
        "Ignored zero placeholders when reading large numbers",
      ],
    },
  },
  "early-number": {
    lower: {
      canDo: [
        "Used counters accurately 1:1",
        "Ready to move from 10-frame to abstract",
        "Clear number formation",
      ],
      needsSupport: [
        "Needed support grouping tens",
        "Relied heavily on 100-square",
        "Struggled to bridge through 10",
      ],
      commonMistakes: [
        "Reversed digits",
        "Counted starting number when counting on",
        "Confused teen and -ty numbers (e.g. 14 vs 40)",
      ],
    },
    upper: {
      canDo: [
        "Used mental partitioning & number bonds fluently",
        "Doubled & halved 2-/3-digit numbers accurately",
        "Explained mental calculation strategy clearly",
      ],
      needsSupport: [
        "Needed number line scaffold for mental bridging",
        "Needed support partitioning into tens & ones",
        "Hesitant recalling key number facts at pace",
      ],
      commonMistakes: [
        "Dropped tens when partitioning mentally",
        "Doubled tens accurately but forgot to double ones",
        "Counted on including the starting number",
      ],
    },
  },
};

const ALL_FALLBACK_CAN_DO = new Set<string>(
  Object.values(FALLBACK_CHIP_LIBRARY).flatMap((entry) => [
    ...entry.lower.canDo,
    ...entry.upper.canDo,
  ])
);

const TOPIC_DISPLAY_NAMES: Record<EvaluationTopicKey, string> = {
  "coordinates-compass": "Coordinates & Compass",
  symmetry: "Symmetry & Reflection",
  angles: "Angles",
  "shape-properties": "2D & 3D Shapes",
  "ratio-percent": "Ratio & Percentages",
  "fractions-decimals": "Fractions & Decimals",
  "handling-data": "Handling Data",
  "time-clocks": "Time & Clocks",
  "uk-money": "UK Money (£/p)",
  "area-perimeter": "Area & Perimeter",
  "metric-measures": "Metric Measures",
  "mult-div": "Multiplication & Division",
  "column-add-sub": "Addition & Subtraction",
  "place-value": "Place Value & Rounding",
  "early-number": "Number Sense & Bridging",
};

/**
 * Resolves the lesson-specific Evaluation chips for the active group + lesson.
 * - Uses saved AI-generated lesson.evaluationChips when available and the lesson title still matches.
 * - Otherwise uses our age- and topic-matched fallback library (keeping early-number chips strictly for P3/P4 or early-number lessons).
 */
export function resolveLessonEvaluationChips(
  group: SupportGroup,
  activeLesson: LessonPlan | null,
  editedLessonTitle: string
): {
  chips: LessonEvaluationChips;
  source: "lesson" | "fallback";
  contextLabel: string;
  topicKey: EvaluationTopicKey;
  band: GroupYearBand;
  yearLabel: string;
} {
  const { band, label: yearLabel } = resolveGroupYearBand(group);
  const cleanEdited = editedLessonTitle.trim();
  const cleanOriginal = (activeLesson?.title ?? "").trim();

  const titleMatchesSavedLesson =
    Boolean(activeLesson) &&
    (!cleanEdited ||
      cleanEdited.toLowerCase() === cleanOriginal.toLowerCase());

  const topicKey = detectEvaluationTopic(
    cleanEdited || cleanOriginal || group.currentFocus,
    activeLesson?.targetStrand,
    activeLesson?.recommendedTool,
    titleMatchesSavedLesson ? activeLesson?.niObjective : undefined,
    band
  );

  const saved = activeLesson?.evaluationChips;
  if (
    titleMatchesSavedLesson &&
    saved &&
    saved.canDo.length > 0 &&
    saved.needsSupport.length > 0 &&
    saved.commonMistakes.length > 0
  ) {
    return {
      chips: saved,
      source: "lesson",
      contextLabel: `${yearLabel} · ${TOPIC_DISPLAY_NAMES[topicKey]} (Matched to Lesson)`,
      topicKey,
      band,
      yearLabel,
    };
  }

  return {
    chips: FALLBACK_CHIP_LIBRARY[topicKey][band],
    source: "fallback",
    contextLabel: `${yearLabel} · ${TOPIC_DISPLAY_NAMES[topicKey]}`,
    topicKey,
    band,
    yearLabel,
  };
}

/**
 * Returns an age- and topic-appropriate Teacher Note placeholder matching the pupil's year and active lesson.
 */
export function getTeacherNotePlaceholder(
  yearGroup: YearGroup,
  topicKey: EvaluationTopicKey,
  band: GroupYearBand
): string {
  const isLower = LOWER_YEARS.has(yearGroup) && band === "lower";

  switch (topicKey) {
    case "coordinates-compass":
      return isLower
        ? "e.g., Followed quarter/half turns accurately; needed prompt to read along before up on the grid..."
        : "e.g., Plotted first-quadrant coordinates accurately; double-check x-axis before y-axis on reflections...";
    case "symmetry":
      return isLower
        ? "e.g., Confident spotting vertical symmetry lines; needed help counting squares from the mirror line..."
        : "e.g., Reflected shapes accurately across vertical/horizontal lines; still pausing on diagonal mirror lines...";
    case "angles":
      return isLower
        ? "e.g., Spotted right angles around the classroom; needed prompt comparing acute vs obtuse turns..."
        : "e.g., Classified acute/obtuse angles confidently; check inner vs outer protractor scale next session...";
    case "shape-properties":
      return isLower
        ? "e.g., Named 2D shapes accurately; still mixing up edges and vertices on 3D cuboids..."
        : "e.g., Matched 3D solids to their nets accurately; consolidate parallel vs perpendicular sides next time...";
    case "ratio-percent":
      return "e.g., Found 10% and 50% benchmarks confidently; needed reminder to multiply rather than add when scaling ratio...";
    case "fractions-decimals":
      return isLower
        ? "e.g., Shaded 3/4 on fraction bars accurately; needed prompt dividing 20 into 4 equal groups..."
        : "e.g., Used bar model cleanly for fractions of amounts; revisit comparing 0.45 vs 0.6 using tenths/hundredths...";
    case "handling-data":
      return isLower
        ? "e.g., Counted pictogram key in 2s accurately; needed reminder that a half-symbol equals 1..."
        : "e.g., Read scaled bar chart accurately; needed prompt to divide by the count when calculating the mean...";
    case "time-clocks":
      return isLower
        ? "e.g., Confident with o'clock and half past; still pausing on quarter to the next hour..."
        : "e.g., Converted 24-hour times accurately; consolidate bridging the hour on timetable duration problems...";
    case "uk-money":
      return isLower
        ? "e.g., Combined 20p and 10p coins accurately; needed number line support finding change from £1..."
        : "e.g., Calculated multi-item totals accurately; watch decimal alignment when writing £2.05 vs £2.50...";
    case "area-perimeter":
      return isLower
        ? "e.g., Counted area squares accurately; needed reminder to add all 4 sides for perimeter..."
        : "e.g., Found area of rectangles fluently; consolidate finding unlabelled missing edges on compound shapes...";
    case "metric-measures":
      return isLower
        ? "e.g., Read ruler accurately from 0 cm; needed support estimating halfway marks on the 1000 ml jug..."
        : "e.g., Converted cm/m accurately; revisit dividing by 1,000 when converting grams to kilograms...";
    case "mult-div":
      return isLower
        ? "e.g., Used arrays cleanly for 4× and 5× tables; needed support linking multiplication to equal sharing..."
        : "e.g., Partitioned 234 × 4 accurately; consolidate carrying remainders cleanly in short division...";
    case "column-add-sub":
      return isLower
        ? "e.g., Exchanged 1 ten for 10 ones with Base-10; remember to cross out and reduce the tens digit..."
        : "e.g., Completed 3-digit column subtraction accurately; practise exchanging across zero placeholders next lesson...";
    case "place-value":
      return isLower
        ? "e.g., Built 3-digit numbers accurately with Base-10; still pausing when crossing 100 or writing zero placeholders..."
        : "e.g., Rounded 4-digit numbers accurately to nearest 100; consolidate dividing decimals by 10 and 100...";
    case "early-number":
    default:
      return isLower
        ? "e.g., Confident bridging through 10 on the ten-frame; still checking teen vs -ty numbers aloud..."
        : "e.g., Explained mental partitioning strategy clearly; build speed doubling and halving 3-digit numbers...";
  }
}

/**
 * Determines whether a recorded evaluation chip represents a strength/positive observation
 * (covering legacy chips, fallback Can Do chips, and AI-generated lesson Can Do chips).
 */
export function isPositiveEvaluationChip(
  chip: string,
  group?: SupportGroup
): boolean {
  if (POSITIVE_PROCESS_CHIPS.has(chip)) return true;
  if (ALL_FALLBACK_CAN_DO.has(chip)) return true;

  if (group) {
    const lessonsToCheck: LessonPlan[] = [
      group.nextLesson,
      ...Object.values(group.weeklyLessons).filter((l): l is LessonPlan => Boolean(l)),
      ...(group.weeklyArchives ?? []).flatMap((a) =>
        Object.values(a.weeklyLessons).filter((l): l is LessonPlan => Boolean(l))
      ),
    ];
    for (const lesson of lessonsToCheck) {
      if (lesson.evaluationChips?.canDo?.includes(chip)) {
        return true;
      }
      if (
        lesson.evaluationChips?.needsSupport?.includes(chip) ||
        lesson.evaluationChips?.commonMistakes?.includes(chip)
      ) {
        return false;
      }
    }
  }

  return false;
}
