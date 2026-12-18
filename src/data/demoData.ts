import {
  HubState,
  LessonPlan,
  PTMAssessmentRecord,
  SCHEDULE_DAYS,
  SessionLogEntry,
  SupportGroup,
} from "../types";

export const EMPTY_HUB_STATE: HubState = {
  version: 1,
  schoolName: "St Kieran's Primary School",
  termLabel: "Autumn Term 2026",
  teacherName: "Mrs. McAllister (Numeracy Support)",
  principalSummary: "",
  groups: [],
  assessments: [],
  sessionLogs: [],
};

export function createDemoHubState(): HubState {
  // =========================================================================
  // 1. P4 TRIANGLES (TARGET SUPPORT — 5 PUPILS, SAS 78–88, STANINE 2–3)
  // =========================================================================
  const p4Mon: LessonPlan = {
    day: "Mon",
    title: "3-Digit Place Value & Zero Placeholders with Base-10",
    status: "Repeat with Scaffolding",
    statusReason:
      "Rory G. (SAS 78) and Callum R. (SAS 80) paused on empty tens columns (e.g. 205) last week; Monday re-anchors H|T|O concretely before bridging 100.",
    niObjective:
      "CCEA KS1 Number: Read, write and partition 3-digit numbers using Base-10 blocks, recognising zero as a placeholder.",
    targetStrand: "Number",
    recommendedTool: "base-10",
    visualSummary: "Base-10 H|T|O Mat · Building 206 & exchanging 10 tens for 100",
    visualConfig: {
      caption:
        "Build 206 on the H|T|O mat: 2 flats, 0 rods, 6 cubes. Ask why writing 26 changes the value.",
      base10: { hundreds: 2, tens: 0, ones: 6 },
    },
    focusReminder:
      "Place a physical '0' placeholder card on empty tens columns for Rory G. and Callum R. Challenge Niamh K. and Aoife D. to predict +10 boundary swaps.",
    warmUp:
      "5-min Build It Fast: Call out 134, 206, and 109. Rory G. and Callum R. stamp flats/cubes on H|T|O mats; Aoife D., Ollie T., and Niamh K. record expanded form (200 + 0 + 6) on mini whiteboards.",
    handsOnActivity:
      "15-min Zero-Hero Place Value Exchange: Build 96, 108, and 205 with Base-10. Pupils add 10 physically, trading 10 ten-rods for 1 hundred-flat whenever crossing a hundred boundary.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Projector shows 2 flats and 4 cubes. Pupils write the 3-digit number, then write 10 more on 3-2-1.",
    warmUpItems: [
      {
        id: "wu-p4-mon-1",
        prompt: "What number is shown? Write it in expanded form.",
        visual: { type: "base-10", hundreds: 2, tens: 0, ones: 6 },
        answer: "206  (200 + 0 + 6)",
        hint: "Count the hundreds flats, tens rods, and ones cubes separately. Remember 0 in the tens column.",
      },
      {
        id: "wu-p4-mon-2",
        prompt: "Write the number shown in digits and in expanded form.",
        visual: { type: "base-10", hundreds: 1, tens: 3, ones: 4 },
        answer: "134  (100 + 30 + 4)",
        hint: "1 hundred = 100, 3 tens = 30, 4 ones = 4.",
      },
      {
        id: "wu-p4-mon-3",
        prompt: "What 3-digit number is made from 1 hundred, 0 tens, and 9 ones?",
        visual: { type: "base-10", hundreds: 1, tens: 0, ones: 9 },
        answer: "109  (100 + 0 + 9)",
        hint: "Use 0 as a placeholder in the tens column so 109 does not look like 19.",
      },
      {
        id: "wu-p4-mon-4",
        prompt: "Which number is larger: 206 or 260? What is the value of the 6 in each?",
        answer: "260 is larger  (6 tens = 60 vs 6 ones = 6)",
        hint: "Compare the tens column first: 6 tens beats 0 tens.",
      },
    ],
    structuredShowMe: {
      question: "What 3-digit number is shown? Write the number, then write 10 more.",
      visual: { type: "base-10", hundreds: 2, tens: 0, ones: 4 },
      answer: "204  ·  10 more is 214",
      topicTag: "Place Value",
      workingMethodHint: "2 flats = 200, 0 rods = 0, 4 cubes = 4 → 204. Adding 1 ten-rod gives 214.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Aoife D.",
        scaffold: "Link Base-10 builds straight to H|T|O column jottings and +10/−10 jumps.",
        targetNumbers: "194 + 10, 206 − 10, 305 + 20",
        manipulative: "Base-10 blocks + H|T|O whiteboard grid",
      },
      {
        pupilName: "Ollie T.",
        scaffold: "Say each column value aloud ('two hundreds, zero tens, six ones') before writing digits.",
        targetNumbers: "105, 208, 195 + 10",
        manipulative: "Base-10 + place value arrow cards",
      },
      {
        pupilName: "Rory G.",
        scaffold: "Use colour-coded H|T|O mat with a physical '0' card whenever a column has no rods.",
        targetNumbers: "95 + 10, 104, 109, 203",
        manipulative: "Colour-coded H|T|O mat + zero card",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Explain why 206 and 260 differ and solve missing-digit place value riddles.",
        targetNumbers: "206 vs 260, 294 + 10, 302 − 10",
        manipulative: "Place value arrow cards & whiteboard",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Keep digit formation strip visible; trade 10 ten-rods for 1 flat with partner verification.",
        targetNumbers: "92 + 10, 106, 114 − 10",
        manipulative: "Base-10 set & digit-formation strip",
      },
    ],
    resourcesNeeded: [
      "Base-10 flats, rods & unit cubes",
      "Colour-coded H|T|O mats & zero cards",
      "Place value arrow cards & mini whiteboards",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p4Tue: LessonPlan = {
    day: "Tue",
    title: "Bridging Through 100 on Bar Models & Number Lines",
    status: "Consolidate",
    statusReason:
      "Builds on Monday's 10-tens-make-100 trade by visualising two-hop additions across 100 (e.g., 86 + 24).",
    niObjective:
      "CCEA KS1 Number: Add and subtract 2-digit numbers by bridging through 100 using part-whole models and number lines.",
    targetStrand: "Number",
    recommendedTool: "part-whole-number-line",
    visualSummary: "Bar Model & Number Line · Bridging 85 + 25 across 100",
    visualConfig: {
      caption: "Split 25 into +15 to reach 100 cleanly, then +10 to land on 110.",
      partWhole: {
        viewMode: "bar-model",
        whole: 110,
        partA: 85,
        partB: 25,
        startVal: 85,
        jump1: 15,
        jump2: 10,
        minRange: 80,
        maxRange: 120,
      },
    },
    focusReminder:
      "Model landing on 100 first for Rory G. and Callum R. before adding the leftover jump. Ask Ollie T. and Aoife D. to check complements to 100.",
    warmUp:
      "5-min Complements to 100 Snap: Teacher calls 70, 85, 92, 65; pupils hold up the partner needed to reach 100.",
    handsOnActivity:
      "15-min Stop at 100 Jumps: Pupils draw two-hop bridges for 85 + 25, 94 + 18, and 86 + 24 using laminated number lines and bar model strips.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Solve 92 + 15 (Rory G. & Callum R.) or 87 + 26 (Aoife D., Ollie T., Niamh K.), circling the 100 landing mark.",
    warmUpItems: [
      {
        id: "wu-p4-tue-1",
        prompt: "What number goes with 70 to make 100?",
        visual: { type: "bar-model", whole: 100, parts: [70, "?"], label: "Make 100" },
        answer: "30  (70 + 30 = 100)",
        hint: "Count on in tens from 70 to 100.",
      },
      {
        id: "wu-p4-tue-2",
        prompt: "Find the missing partner: 85 + ___ = 100",
        answer: "15",
        hint: "Jump +5 to reach 90, then +10 to reach 100.",
      },
      {
        id: "wu-p4-tue-3",
        prompt: "Find the missing partner: 92 + ___ = 100",
        answer: "8",
        hint: "Use your bond to 10: 2 + 8 = 10.",
      },
      {
        id: "wu-p4-tue-4",
        prompt: "Find the missing partner: 65 + ___ = 100",
        visual: { type: "bar-model", whole: 100, parts: [65, "?"], label: "Complement to 100" },
        answer: "35",
        hint: "65 + 5 = 70, then 70 + 30 = 100.",
      },
    ],
    structuredShowMe: {
      question: "Solve 87 + 26 by bridging through 100.",
      visual: { type: "number-line", min: 80, max: 120, step: 10, start: 87, jump: 26, mystery: true },
      answer: "113  (87 + 13 = 100, then + 13 = 113)",
      topicTag: "Bridging 100",
      workingMethodHint: "First jump +13 from 87 to land on 100; 13 remains from 26, so 100 + 13 = 113.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Aoife D.",
        scaffold: "Partition the second addend independently into 'to 100' + 'remainder'.",
        targetNumbers: "87 + 26, 78 + 34, 112 − 25",
        manipulative: "Open number line on mini whiteboard",
      },
      {
        pupilName: "Ollie T.",
        scaffold: "Use a 100-square complement strip to verify the first hop to 100.",
        targetNumbers: "85 + 23, 93 + 18, 108 − 15",
        manipulative: "Bar model strip + 100-square",
      },
      {
        pupilName: "Rory G.",
        scaffold: "Jump by tens first then ones on a pre-marked 80–120 track with teacher prompt.",
        targetNumbers: "90 + 16, 95 + 12, 92 + 15",
        manipulative: "Pre-marked 80–120 track & Base-10",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Solve inverse missing-part bar models bridging 100 (e.g. 84 + ___ = 112).",
        targetNumbers: "84 + ? = 112, 125 − 38",
        manipulative: "Bar model whiteboard",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Use colour-coded arcs (green to 100, blue for extras) paired with Base-10 ten-rods.",
        targetNumbers: "94 + 12, 95 + 15, 92 + 15",
        manipulative: "Two-colour pens & Base-10 rods",
      },
    ],
    resourcesNeeded: [
      "Laminated 80–120 number tracks",
      "Bar model strips & two-colour dry-wipe pens",
      "Base-10 ten-rods",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p4Thu: LessonPlan = {
    day: "Thu",
    title: "Telling Time: Half-Past, Quarter-Past & Quarter-To",
    status: "Consolidate",
    statusReason:
      "Targets practical Measures time goals for all 5 P4 Triangles, linking quarter-turns directly to 15, 30, and 45 minutes.",
    niObjective:
      "CCEA KS1 Measures: Read and set analogue and digital clocks to o'clock, half-past, quarter-past, and quarter-to.",
    targetStrand: "Measures",
    recommendedTool: "clock",
    visualSummary: "Analogue & Digital Clock · Quarter-past & quarter-to school timetable",
    visualConfig: {
      caption:
        "Show 10:45 (quarter to 11) with the Past/To colour overlay and step forward 15 minutes to break end.",
      clock: {
        hours: 10,
        minutes: 45,
        stepMode: 5,
        showDigital: true,
        showPastTo: true,
        elapsedPrompt: "Break starts at quarter to 11 (10:45) and lasts 15 minutes. When does it end?",
      },
    },
    focusReminder:
      "Keep the Past (right) / To (left) colour-coded face visible while Rory G. and Callum R. practise reading the approaching hour on quarter-to.",
    warmUp:
      "5-min Quarter-Turn Clocks: Pupils point minute hands to 12, 3, 6, and 9 in rhythm, chanting o'clock, quarter past, half past, quarter to.",
    handsOnActivity:
      "15-min St Kieran's School Day Clocks: Set geared clocks for Assembly (09:15), Break (10:45), Lunch (12:30), and Home Time (14:45). Pupils match analogue faces to digital cards.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Hide the digital display on 2:45. Pupils write both the words ('quarter to 3') and digital time ('2:45').",
    warmUpItems: [
      {
        id: "wu-p4-thu-1",
        prompt: "What time is shown on this clock? Write it in words and digital time.",
        visual: { type: "clock", hour: 9, minute: 15 },
        answer: "Quarter past 9  (9:15)",
        hint: "When the minute hand points to 3, 15 minutes have passed the hour.",
      },
      {
        id: "wu-p4-thu-2",
        prompt: "What time is shown on this clock?",
        visual: { type: "clock", hour: 12, minute: 30 },
        answer: "Half past 12  (12:30)",
        hint: "The minute hand on 6 is halfway around the 60-minute clock face.",
      },
      {
        id: "wu-p4-thu-3",
        prompt: "Read this clock face carefully. Which hour is the hour hand approaching?",
        visual: { type: "clock", hour: 10, minute: 45 },
        answer: "Quarter to 11  (10:45)",
        hint: "Minute hand on 9 means 15 minutes to the next hour (45 minutes past 10).",
      },
      {
        id: "wu-p4-thu-4",
        prompt: "How many minutes are in a quarter of an hour, half an hour, and three-quarters of an hour?",
        answer: "15 mins, 30 mins, and 45 mins",
        hint: "Count in 5s around the clock to 3, 6, and 9.",
      },
    ],
    structuredShowMe: {
      question: "Write the time shown on this clock in BOTH words and digital format.",
      visual: { type: "clock", hour: 2, minute: 45 },
      answer: "Quarter to 3  (2:45)",
      topicTag: "Time & Clocks",
      workingMethodHint: "The minute hand is at 9 (45 minutes) and the hour hand is nearly at 3, so it is 2:45.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Aoife D.",
        scaffold: "Match quarter-to times to digital equivalents and add 15-minute durations.",
        targetNumbers: "9:45, 2:45, 10:30 + 15m",
        manipulative: "Geared clock & matching digital cards",
      },
      {
        pupilName: "Ollie T.",
        scaffold: "Check whether the hour hand is almost at the next number on quarter-to times.",
        targetNumbers: "10:15, 10:45, 1:45",
        manipulative: "Two-tone Past/To teaching clock",
      },
      {
        pupilName: "Rory G.",
        scaffold: "Secure o'clock, half-past, and quarter-past first before guided quarter-to matches.",
        targetNumbers: "9:00, 9:30, 9:15, 10:45",
        manipulative: "Geared student clock + picture schedule",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Calculate 30-minute and 45-minute durations crossing the hour.",
        targetNumbers: "10:45 + 30m, 1:30 + 45m",
        manipulative: "Empty time number line",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Trace the 5-minute jumps around the clock face to verify 15, 30, and 45.",
        targetNumbers: "8:30, 9:15, 11:45",
        manipulative: "Numbered-minute geared clock",
      },
    ],
    resourcesNeeded: [
      "Geared student analogue clocks",
      "Analogue/digital matching cards",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p4Fri: LessonPlan = {
    day: "Fri",
    title: "Decoding Pictograms (Key = 2 & Half-Symbols)",
    status: "Consolidate",
    statusReason:
      "Directly addresses Handling Data priority gaps across all 5 P4 Triangles (44%–62% on September/November check-ins).",
    niObjective:
      "CCEA KS1 Handling Data: Interpret pictograms where one symbol represents 2 items (including half-symbols) to find totals and differences.",
    targetStrand: "Handling Data",
    recommendedTool: "data-visualizer",
    visualSummary: "Pictogram (Key: 1 apple = 2) · P4 Healthy Break Survey with half-symbols",
    visualConfig: {
      caption:
        "Use the key (1 apple = 2 pupils, half apple = 1 pupil) to count each row and find 'how many more' chose Apples than Pears.",
      dataVisualizer: {
        chartType: "pictogram",
        title: "P4 Healthy Break Favourite Fruit",
        pictogramKey: 2,
        pictogramSymbol: "apple",
        axisStep: 2,
        categories: [
          { label: "Apples", value: 11, color: "#DC2626" },
          { label: "Bananas", value: 8, color: "#D97706" },
          { label: "Grapes", value: 14, color: "#7C3AED" },
          { label: "Pears", value: 5, color: "#059669" },
        ],
      },
    },
    focusReminder:
      "Have Rory G. and Callum R. write '2' above every full symbol and '1' above every half-symbol before totalling.",
    warmUp:
      "5-min Count in 2s & Add 1: Flash 3 full apples + 1 half apple on the board; pupils chant 2, 4, 6 + 1 = 7.",
    handsOnActivity:
      "15-min Healthy Break Data Detectives: Pupils decode the P4 Pictogram (Key = 2), record the frequency beside each row, and answer 'most popular', 'least popular', and 'how many more' questions.",
    showMeCheck:
      "5-min Whiteboard Show-Me: How many more pupils chose Grapes (14) than Pears (5)? Hold up both the subtraction and answer.",
    warmUpItems: [
      {
        id: "wu-p4-fri-1",
        prompt: "How many pupils chose Apples?",
        visual: {
          type: "pictogram",
          title: "Favourite Healthy Break",
          keyVal: 2,
          keyUnit: "pupils",
          symbol: "apple",
          rows: [
            { label: "Apples", value: 7 },
            { label: "Pears", value: 4 },
          ],
        },
        answer: "7 pupils  (3 full apples = 6, plus 1 half apple = 1)",
        hint: "Use the key (1 apple = 2 pupils). Count in 2s for each full apple, then add 1 for the half apple.",
      },
      {
        id: "wu-p4-fri-2",
        prompt: "How many house points do these stars show?",
        visual: {
          type: "pictogram",
          title: "House Points Earned",
          keyVal: 2,
          keyUnit: "points",
          symbol: "star",
          rows: [
            { label: "Blue House", value: 11 },
            { label: "Green House", value: 6 },
          ],
        },
        answer: "11 points for Blue House  (5 full stars = 10, plus 1 half star = 1)",
        hint: "1 star = 2 points, so 1 half star = 1 point.",
      },
      {
        id: "wu-p4-fri-3",
        prompt: "How many more pupils chose Apples than Pears?",
        visual: {
          type: "pictogram",
          title: "Favourite Healthy Break",
          keyVal: 2,
          keyUnit: "pupils",
          symbol: "apple",
          rows: [
            { label: "Apples", value: 11 },
            { label: "Pears", value: 5 },
          ],
        },
        answer: "6 more pupils  (11 − 5 = 6)",
        hint: "Use the pictogram key (1 apple = 2 pupils) to find each row's total first, then subtract.",
      },
      {
        id: "wu-p4-fri-4",
        prompt: "How many smiley symbols do you need to draw to show 9 pupils?",
        visual: {
          type: "pictogram",
          title: "Club Sign-Ups (Target: 9 pupils)",
          keyVal: 2,
          keyUnit: "pupils",
          symbol: "smiley",
          rows: [
            { label: "Art Club", value: 4 },
            { label: "Chess Club", value: 6 },
          ],
        },
        answer: "4 full smileys and 1 half smiley",
        hint: "4 × 2 = 8 pupils, plus 1 half symbol (1 pupil) makes 9.",
      },
    ],
    structuredShowMe: {
      question: "How many more pupils chose Grapes than Pears?",
      visual: {
        type: "pictogram",
        title: "P4 Healthy Break Favourite Fruit",
        keyVal: 2,
        keyUnit: "pupils",
        symbol: "apple",
        rows: [
          { label: "Grapes", value: 14 },
          { label: "Pears", value: 5 },
        ],
      },
      answer: "9 pupils  (14 − 5 = 9)",
      topicTag: "Pictograms",
      workingMethodHint: "Grapes = 7 full symbols (14); Pears = 2 full + 1 half (5). 14 − 5 = 9.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Aoife D.",
        scaffold: "Solve two-category totals (Apples + Pears) and 'how many fewer' differences.",
        targetNumbers: "11 + 5, 14 − 5, total pupils",
        manipulative: "Pictogram card & whiteboard",
      },
      {
        pupilName: "Ollie T.",
        scaffold: "Double-check half-symbols represent 1 (not 0.5) when the key is 2.",
        targetNumbers: "5 full + 1 half = 11, 14 − 8",
        manipulative: "Counters in pairs + pictogram",
      },
      {
        pupilName: "Rory G.",
        scaffold: "Place 2 counters on each full apple and 1 counter on each half apple, then count in 2s.",
        targetNumbers: "8, 5, 11, 8 − 5",
        manipulative: "2-counter stacks & 100-square",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Switch the projector key to 5 and predict how the chart changes.",
        targetNumbers: "Total 38 pupils, 14 − 5, key = 5 test",
        manipulative: "Mini whiteboard",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Tap each symbol counting in 2s with a partner and write the row total beside the label first.",
        targetNumbers: "11, 8, 14, 5",
        manipulative: "Counting-in-2s strip & counters",
      },
    ],
    resourcesNeeded: [
      "Printed P4 Healthy Break pictogram cards",
      "Counters & 100-squares",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  // =========================================================================
  // 2. P5 PENTAGONS (BELOW POTENTIAL — 5 PUPILS, SAS 92–102, STANINE 4–5)
  // =========================================================================
  const p5Mon: LessonPlan = {
    day: "Mon",
    title: "Unmarked Metric Jug Scales & Two-Step Capacity Reasoning",
    status: "Advance",
    statusReason:
      "Capable P5 group (SAS 92–102 vs 108+ potential) with strong procedural calculation; Monday sharpens unmarked scale reasoning and ml/l conversion fluency.",
    niObjective:
      "CCEA KS2 Measures & Processes: Read unmarked metric divisions (ml/l) and solve two-step capacity reasoning problems mentally.",
    targetStrand: "Measures",
    recommendedTool: "jug-scales",
    visualSummary: "Measuring Jug (1 l) · Mystery 650 ml unmarked scale & 2-step complement",
    visualConfig: {
      caption:
        "Hide/Reveal Mystery Reading: Count the gaps between labelled 100 ml marks, read the level (650 ml), and find how many 50 ml cups fill the remaining space to 1 litre.",
      jugScales: {
        mode: "jug",
        capacityMax: 1000,
        value: 650,
        step: 50,
        hideReading: true,
      },
    },
    focusReminder:
      "Push all 5 pupils to justify their mental strategy aloud rather than rushing to an estimate; require unit labels (ml / l) on every whiteboard.",
    warmUp:
      "5-min Rapid Mental Metric Complements: Quick-fire complements to 1000 (1000 − 650, 1000 − 375, 2.4 l = ___ ml) with zero written scaffolding.",
    handsOnActivity:
      "15-min Mystery Jug Reasoning Challenges: Reveal unmarked jug levels (350 ml, 650 ml, 1.45 l) on the projector. Pairs calculate multi-step pours (e.g. 'Pour three 175 ml glasses from 1.2 l — how much remains?').",
    showMeCheck:
      "5-min Whiteboard Show-Me: A 2 litre bottle is 650 ml empty, then 475 ml more is poured out. How many ml are left? Show your mental partition.",
    warmUpItems: [
      {
        id: "wu-p5-mon-1",
        prompt: "Calculate mentally: 1,000 − 650 = ?",
        answer: "350",
        hint: "Count on from 650: +50 to 700, then +300 to 1,000.",
      },
      {
        id: "wu-p5-mon-2",
        prompt: "Calculate mentally: 1,000 − 375 = ?",
        answer: "625",
        hint: "375 + 25 = 400, then 400 + 600 = 1,000.",
      },
      {
        id: "wu-p5-mon-3",
        prompt: "Convert 2.4 l into millilitres (ml).",
        answer: "2,400 ml",
        hint: "1 litre = 1,000 ml, so multiply by 1,000.",
      },
      {
        id: "wu-p5-mon-4",
        prompt: "Read the measuring jug. How much more water is needed to reach 1 litre (1,000 ml)?",
        visual: { type: "measure", kind: "jug", value: 650, max: 1000, unit: "ml", hideReading: true },
        answer: "350 ml  (jug shows 650 ml)",
        hint: "Check the unmarked step between 600 ml and 700 ml first.",
      },
    ],
    structuredShowMe: {
      question: "A 2 l bottle already has 650 ml missing, then 475 ml more is poured out. How many ml remain?",
      answer: "875 ml",
      topicTag: "Capacity (ml / l)",
      workingMethodHint: "2 l = 2,000 ml. Total poured = 650 + 475 = 1,125 ml. 2,000 − 1,125 = 875 ml.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Grace H.",
        scaffold: "Articulate 'interval ÷ gaps = step size' before calculating two-step capacity differences.",
        targetNumbers: "1 l − 650 ml, 1.5 l − (3 × 225 ml)",
        manipulative: "Projector mystery jug & mental jotting",
      },
      {
        pupilName: "Jude P.",
        scaffold: "Use decimal-to-ml anchor (0.1 l = 100 ml) to stop place-value slip-ups on 1.4 l vs 1.04 l.",
        targetNumbers: "1.4 l − 650 ml, 2 l − 1.35 l",
        manipulative: "Metric conversion strip & open number line",
      },
      {
        pupilName: "Fionn C.",
        scaffold: "Slow down reading with a 2-step underline check; attempt inverse reasoning ('What was poured in?').",
        targetNumbers: "2 l − (650 ml + 475 ml), 3 × 375 ml",
        manipulative: "2-step bar model sketch",
      },
      {
        pupilName: "Erin L.",
        scaffold: "Bridge mentally to the next hundred (650 -> 700 -> 1000) to build speed and confidence.",
        targetNumbers: "1000 − 650, 1000 − 425, 1.5 l − 750 ml",
        manipulative: "Open number line & jug card",
      },
      {
        pupilName: "Cormac B.",
        scaffold: "Challenge with multi-unit comparison problems (mixing 1.25 l, 850 ml, and 0.4 l) and verbal proof.",
        targetNumbers: "1.25 l + 850 ml − 0.4 l",
        manipulative: "Mental working & reasoning justification",
      },
    ],
    resourcesNeeded: [
      "Mini whiteboards & pens",
      "Metric conversion strips (ml/l, g/kg)",
      "Multi-step capacity reasoning cards",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p5Tue: LessonPlan = {
    day: "Tue",
    title: "Equivalent Fractions & Mental Fractions of 3-Digit Amounts",
    status: "Consolidate",
    statusReason:
      "Links times-table fluency (x3, x4, x6, x8) to visual fraction bars so pupils stop relying on slow repeated subtraction.",
    niObjective:
      "CCEA KS2 Number: Recognise equivalent fractions and calculate unit and non-unit fractions of 2- and 3-digit quantities mentally.",
    targetStrand: "Number",
    recommendedTool: "fraction-visual",
    visualSummary: "Fraction Bars · Equivalence (3/4 = 6/8) & fractions of £120",
    visualConfig: {
      caption:
        "Compare 3/4 and 6/8 on the Fraction Bars, then connect bar parts to finding 3/4 of 120 and 5/8 of 160.",
      fractions: {
        mode: "bars",
        numeratorA: 3,
        denominatorA: 4,
        numeratorB: 6,
        denominatorB: 8,
        compareMode: true,
      },
    },
    focusReminder:
      "Connect 'divide by the denominator, multiply by the numerator' directly to the shaded bar parts; check Jude P. and Erin L. on 6x/8x table recall.",
    warmUp:
      "5-min Mental Tables Sprint: 48 ÷ 4, 72 ÷ 8, 120 ÷ 4, 180 ÷ 6 — pupils write answers and the linked multiplication fact.",
    handsOnActivity:
      "15-min Bar-to-Mental Fraction Challenge: Use projector Fraction Bars to verify 3/4 = 6/8, then connect shaded bar parts to solve 'Which is larger: 3/4 of £120 or 5/8 of £160?'",
    showMeCheck:
      "5-min Whiteboard Show-Me: Find 3/5 of 150 g and explain your two mental steps in one sentence.",
    warmUpItems: [
      {
        id: "wu-p5-tue-1",
        prompt: "Calculate mentally: 48 ÷ 4 = ?",
        answer: "12",
        hint: "Use the linked multiplication fact: 4 × 12 = 48.",
      },
      {
        id: "wu-p5-tue-2",
        prompt: "Calculate mentally: 72 ÷ 8 = ?",
        answer: "9",
        hint: "Use the linked multiplication fact: 8 × 9 = 72.",
      },
      {
        id: "wu-p5-tue-3",
        prompt: "Calculate mentally: 120 ÷ 4 = ?",
        answer: "30",
        hint: "12 ÷ 4 = 3, so 120 ÷ 4 is 10 times bigger.",
      },
      {
        id: "wu-p5-tue-4",
        prompt: "Calculate mentally: 180 ÷ 6 = ?",
        answer: "30",
        hint: "18 ÷ 6 = 3, so 180 ÷ 6 = 30.",
      },
    ],
    structuredShowMe: {
      question: "Find 3/5 of 150 g.",
      visual: { type: "fraction-bar", totalParts: 5, shadedParts: 3, label: "Whole bar = 150 g" },
      answer: "90 g  (1/5 = 30 g, then 3 × 30 g = 90 g)",
      topicTag: "Fractions",
      workingMethodHint: "Divide 150 g by 5 to find 1/5 (30 g), then multiply by 3 to get 90 g.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Grace H.",
        scaffold: "Sketch a quick bar split into denominator parts before computing non-unit fractions.",
        targetNumbers: "3/4 of 120, 3/5 of 150, 2/3 of 90",
        manipulative: "Fraction bar sketch on whiteboard",
      },
      {
        pupilName: "Jude P.",
        scaffold: "Keep a 6x/7x/8x key facts card visible while tackling 5/8 and 5/6 calculations.",
        targetNumbers: "3/4 of 80, 5/8 of 160, 2/6 of 120",
        manipulative: "Times-table anchor strip & bar model",
      },
      {
        pupilName: "Fionn C.",
        scaffold: "Solve comparison reasoning ('How much larger is 5/8 of 160 than 3/4 of 120?') with full working.",
        targetNumbers: "5/8 of 160 vs 3/4 of 120, 4/7 of 140",
        manipulative: "Mini whiteboard",
      },
      {
        pupilName: "Erin L.",
        scaffold: "Find the unit fraction first (1/5 of 150 = 30), circle it, then multiply for 3/5.",
        targetNumbers: "1/4 -> 3/4 of 100, 1/5 -> 3/5 of 150",
        manipulative: "Two-step fraction frame",
      },
      {
        pupilName: "Cormac B.",
        scaffold: "Work backwards from a non-unit fraction ('3/4 of a number is 90 — what is the whole?').",
        targetNumbers: "3/4 of ? = 90, 2/5 of ? = 48",
        manipulative: "Bar model inverse reasoning",
      },
    ],
    resourcesNeeded: [
      "Fraction wall reference cards",
      "Mini whiteboards & pens",
      "Comparison reasoning cards",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p5Thu: LessonPlan = {
    day: "Thu",
    title: "Weighing Scales (g / kg) & Mental Multiplication Scaling",
    status: "Advance",
    statusReason:
      "Targets P5 Pentagons' Measures & Mental Maths gaps by combining mystery scale readings with scaling recipes (×3, ×4, ÷2).",
    niObjective:
      "CCEA KS2 Measures & Number: Read mass on metric scales (g/kg) and use mental multiplication/division to scale quantities.",
    targetStrand: "Measures",
    recommendedTool: "jug-scales",
    visualSummary: "Weighing Scales (1 kg) · Mystery 750 g dial & recipe scaling",
    visualConfig: {
      caption:
        "Reveal the mystery mass on the 1 kg dial (750 g), convert to kg (0.75 kg), and scale mentally for 3 batches.",
      jugScales: {
        mode: "scales",
        capacityMax: 1000,
        value: 750,
        step: 50,
        hideReading: true,
      },
    },
    focusReminder:
      "Encourage mental partitioning for 3-digit × 1-digit (e.g. 750 × 3 = 700 × 3 + 50 × 3) rather than falling back to repeated addition.",
    warmUp:
      "5-min Partition & Multiply: Mentally calculate 240 × 3, 350 × 4, and 125 × 6 using hundred-ten-one splits.",
    handsOnActivity:
      "15-min St Kieran's Bakery Scaling: Read mystery masses on the projector weighing scales (350 g, 750 g, 425 g) and scale ingredients for 2, 3, and 4 trays, expressing totals in kg and g.",
    showMeCheck:
      "5-min Whiteboard Show-Me: One cake needs 375 g of flour. How much flour is needed for 4 cakes? Give your answer in kg.",
    warmUpItems: [
      {
        id: "wu-p5-thu-1",
        prompt: "Calculate mentally: 240 × 3 = ?",
        answer: "720",
        hint: "Partition into 200 × 3 = 600 and 40 × 3 = 120, then add them together.",
      },
      {
        id: "wu-p5-thu-2",
        prompt: "Calculate mentally: 350 × 4 = ?",
        answer: "1,400",
        hint: "Double 350 to get 700, then double again.",
      },
      {
        id: "wu-p5-thu-3",
        prompt: "Calculate mentally: 125 × 6 = ?",
        answer: "750",
        hint: "100 × 6 = 600 and 25 × 6 = 150.",
      },
      {
        id: "wu-p5-thu-4",
        prompt: "Read the weighing scales and write the mass in BOTH grams and kilograms.",
        visual: { type: "measure", kind: "scale", value: 750, max: 1000, unit: "g", label: "Flour", hideReading: true },
        answer: "750 g  (0.75 kg)",
        hint: "1 kg = 1,000 g, so 750 g is three-quarters of a kilogram.",
      },
    ],
    structuredShowMe: {
      question: "One cake needs 375 g of flour. How much flour is needed for 4 cakes? Give your answer in kg.",
      answer: "1.5 kg  (1,500 g)",
      topicTag: "Mass (g / kg)",
      workingMethodHint: "Double 375 g = 750 g; double again = 1,500 g = 1.5 kg.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Grace H.",
        scaffold: "Partition 375 into 300 + 70 + 5, multiply each by 4, and convert 1500 g to 1.5 kg.",
        targetNumbers: "350 g × 3, 375 g × 4, 750 g × 2",
        manipulative: "Grid-method mental jotting",
      },
      {
        pupilName: "Jude P.",
        scaffold: "Use doubling twice (×2 then ×2) for ×4 scaling and check g-to-kg conversion.",
        targetNumbers: "250 g × 4, 375 g × 4, 450 g × 3",
        manipulative: "Doubling chain whiteboard",
      },
      {
        pupilName: "Fionn C.",
        scaffold: "Calculate total mass of 3 ingredients and find how much remains from a 2.5 kg sack.",
        targetNumbers: "2.5 kg − (375 g × 4 + 450 g)",
        manipulative: "2-step reasoning grid",
      },
      {
        pupilName: "Erin L.",
        scaffold: "Double-check dial step size (50 g per tick) before multiplying.",
        targetNumbers: "300 g × 4, 350 g × 3, 750 g × 2",
        manipulative: "Projector dial + conversion strip",
      },
      {
        pupilName: "Cormac B.",
        scaffold: "Solve inverse scaling ('4 identical parcels weigh 1.8 kg — what does 1 parcel weigh in grams?').",
        targetNumbers: "1.8 kg ÷ 4, 2.25 kg ÷ 3",
        manipulative: "Mental halving & reasoning",
      },
    ],
    resourcesNeeded: [
      "Bakery scaling challenge cards",
      "Mini whiteboards & pens",
      "Metric g/kg conversion strips",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p5Fri: LessonPlan = {
    day: "Fri",
    title: "Broken-Ruler Precision (cm / mm) & Mental Difference Fluency",
    status: "Advance",
    statusReason:
      "Exposes the classic PTM trap of reading the right-hand ruler mark instead of subtracting the starting offset.",
    niObjective:
      "CCEA KS2 Measures: Measure and calculate lengths in cm and mm accurately, including non-zero starting points and perimeter reasoning.",
    targetStrand: "Measures",
    recommendedTool: "ruler",
    visualSummary: "30 cm Interactive Ruler · Broken-ruler 4.0 cm offset challenge (cm & mm)",
    visualConfig: {
      caption:
        "The pencil starts at 4.0 cm instead of 0 cm! Calculate its true length in both cm and mm before revealing the answer.",
      ruler: {
        objectType: "pencil",
        lengthCm: 13.5,
        startOffsetCm: 4,
        hideReading: true,
      },
    },
    focusReminder:
      "Ask Cormac B. and Fionn C. to spot the common PTM mistake (reading 17.5 cm directly) and explain the subtraction check.",
    warmUp:
      "5-min Mental cm ↔ mm Conversions: 13.5 cm = ___ mm, 84 mm = ___ cm, 1.45 m = ___ cm.",
    handsOnActivity:
      "15-min Broken Ruler & Perimeter Fluency: Use the projector ruler at varied offsets (3 cm, 4.5 cm, 6 cm) to find true lengths in cm/mm, then compute perimeters of rectangles using mental doubling.",
    showMeCheck:
      "5-min Whiteboard Show-Me: A ribbon runs from 3.5 cm to 16.0 cm on a ruler. Write its true length in cm AND mm.",
    warmUpItems: [
      {
        id: "wu-p5-fri-1",
        prompt: "Convert 13.5 cm into millimetres (mm).",
        answer: "135 mm",
        hint: "1 cm = 10 mm, so multiply by 10.",
      },
      {
        id: "wu-p5-fri-2",
        prompt: "Convert 84 mm into centimetres (cm).",
        answer: "8.4 cm",
        hint: "10 mm = 1 cm, so divide by 10.",
      },
      {
        id: "wu-p5-fri-3",
        prompt: "Convert 1.45 m into centimetres (cm).",
        answer: "145 cm",
        hint: "1 m = 100 cm, so multiply by 100.",
      },
      {
        id: "wu-p5-fri-4",
        prompt: "Measure the ribbon shown on this ruler in cm and mm.",
        visual: { type: "measure", kind: "ruler", value: 11, max: 15, unit: "cm", label: "Ribbon", hideReading: true },
        answer: "11 cm  (110 mm)",
        hint: "Check where the ribbon starts and read the exact cm mark where it ends.",
      },
    ],
    structuredShowMe: {
      question: "A ribbon runs from 3.5 cm to 16.0 cm on a ruler. Write its true length in cm AND mm.",
      answer: "12.5 cm  (125 mm)",
      topicTag: "Length (cm / m)",
      workingMethodHint: "Subtract the starting mark: 16.0 − 3.5 = 12.5 cm, then × 10 = 125 mm.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Grace H.",
        scaffold: "Record 'End − Start' explicitly and convert 0.5 cm steps into 5 mm.",
        targetNumbers: "17.5 − 4.0, 16.0 − 3.5",
        manipulative: "Projector ruler & number line",
      },
      {
        pupilName: "Jude P.",
        scaffold: "Count on from 3.5 to 4.0 (+0.5) then to 16.0 (+12.0) to build mental subtraction fluency.",
        targetNumbers: "3.5 -> 16.0, 4.5 -> 13.0",
        manipulative: "Count-on number line",
      },
      {
        pupilName: "Fionn C.",
        scaffold: "Calculate the perimeter of a rectangle with sides 13.5 cm and 8.5 cm in both cm and mm.",
        targetNumbers: "2 × (13.5 + 8.5) cm",
        manipulative: "Mini whiteboard",
      },
      {
        pupilName: "Erin L.",
        scaffold: "Use the projector zoom ticks to count whole cm jumps first, then half-cm / mm ticks.",
        targetNumbers: "4.0 -> 17.5, 2.0 -> 11.5",
        manipulative: "Ruler visual & whiteboard",
      },
      {
        pupilName: "Cormac B.",
        scaffold: "Work backwards: 'A rectangle has perimeter 46 cm and length 14.5 cm — find its width in mm.'",
        targetNumbers: "(46 − 29) ÷ 2 = 8.5 cm (85 mm)",
        manipulative: "Mental algebra sketch",
      },
    ],
    resourcesNeeded: [
      "30 cm classroom rulers",
      "Mini whiteboards & pens",
      "Perimeter reasoning cards",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  // =========================================================================
  // 3. P6 HEXAGONS (TARGETED SUPPORT — 5 PUPILS, SAS 80–89, STANINE 3)
  // =========================================================================
  const p6Mon: LessonPlan = {
    day: "Mon",
    title: "Linking Fractions, Decimals & Percentages with Visual Bars",
    status: "Consolidate",
    statusReason:
      "Targets P6 Hexagons' primary GL PTM gap (Fractions & Decimals, SAS 80–89) by anchoring 1/4, 1/5, 3/4, and tenths visually before abstract conversion.",
    niObjective:
      "CCEA KS2 Number: Understand equivalence between simple fractions, decimals (tenths/hundredths), and percentages (25%, 50%, 75%, 20%, 10%).",
    targetStrand: "Number",
    recommendedTool: "fraction-visual",
    visualSummary: "Fraction Bars & Circles · 3/5 vs 5/8 & FDP equivalence (60% = 0.6)",
    visualConfig: {
      caption:
        "Compare 3/5 (0.6 = 60%) against 5/8 (0.625) visually on the Fraction Bars to prove why comparing numerators alone misleads.",
      fractions: {
        mode: "both",
        numeratorA: 3,
        denominatorA: 5,
        numeratorB: 5,
        denominatorB: 8,
        compareMode: true,
      },
    },
    focusReminder:
      "Keep a benchmark FDP card (1/2 = 0.5 = 50%, 1/4 = 0.25 = 25%, 1/5 = 0.2 = 20%) on desk for Tiernan W. and Dara O. Watch for the '0.45 > 0.6' misconception.",
    warmUp:
      "5-min FDP Benchmark Flash: Call 1/4, 3/4, 1/5, 3/10; pupils hold up both decimal and percentage equivalents on whiteboards.",
    handsOnActivity:
      "15-min FDP Matching & Ordering: Using the projector Fraction Bars and Circles, pupils compare 3/5 vs 5/8 and order mixed sets (0.4, 3/4, 50%, 0.65) on a 0–1 line.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Which is larger, 0.45 or 3/5? Write both as percentages to prove your answer.",
    warmUpItems: [
      {
        id: "wu-p6-mon-1",
        prompt: "Write 1/4 as a decimal and as a percentage.",
        visual: { type: "fraction-bar", totalParts: 4, shadedParts: 1, label: "1/4" },
        answer: "0.25  and  25%",
        hint: "Half of 50% is 25%.",
      },
      {
        id: "wu-p6-mon-2",
        prompt: "Write 3/4 as a decimal and as a percentage.",
        visual: { type: "fraction-bar", totalParts: 4, shadedParts: 3, label: "3/4" },
        answer: "0.75  and  75%",
        hint: "3 × 25% = 75%.",
      },
      {
        id: "wu-p6-mon-3",
        prompt: "Write 1/5 as a decimal and as a percentage.",
        visual: { type: "fraction-bar", totalParts: 5, shadedParts: 1, label: "1/5" },
        answer: "0.2  and  20%",
        hint: "100% ÷ 5 = 20%.",
      },
      {
        id: "wu-p6-mon-4",
        prompt: "Write 3/10 as a decimal and as a percentage.",
        answer: "0.3  and  30%",
        hint: "3 tenths = 30 hundredths = 30%.",
      },
    ],
    structuredShowMe: {
      question: "Which is larger: 0.45 or 3/5? Write both as percentages to prove your answer.",
      visual: { type: "fraction-bar", totalParts: 5, shadedParts: 3, label: "3/5" },
      answer: "3/5 is larger  (3/5 = 60%, 0.45 = 45%)",
      topicTag: "Fractions & Decimals",
      workingMethodHint: "1/5 = 20%, so 3/5 = 60%. 0.45 = 45%, and 60% > 45%.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Clodagh M.",
        scaffold: "Convert fifths and quarters into hundredths/percentages to compare mixed FDP sets.",
        targetNumbers: "3/5 = 60%, 3/4 = 75%, 0.65 vs 3/5",
        manipulative: "100-square decimal/percentage grid",
      },
      {
        pupilName: "Dara O.",
        scaffold: "Shade tenths and hundredths on a 100-square to see why 0.6 (60/100) beats 0.45 (45/100).",
        targetNumbers: "0.6 vs 0.45, 2/5 = 40%, 1/4 = 25%",
        manipulative: "100-square grid & fraction bars",
      },
      {
        pupilName: "Maeve S.",
        scaffold: "Calculate 20%, 25%, and 75% of £80 and £120 using linked fraction division.",
        targetNumbers: "25% of £80, 20% of £150, 75% of 60",
        manipulative: "Bar model sketch on whiteboard",
      },
      {
        pupilName: "Tiernan W.",
        scaffold: "Use colour-coded FDP anchor strips for halves, quarters, and tenths before ordering.",
        targetNumbers: "1/2, 1/4, 3/4, 0.5, 0.25, 50%",
        manipulative: "FDP anchor strip & fraction bars",
      },
      {
        pupilName: "Cara L.",
        scaffold: "Pair each fraction bar with its decimal and percentage card and explain one comparison aloud.",
        targetNumbers: "1/5 = 0.2 = 20%, 3/5 = 0.6 = 60%",
        manipulative: "Fraction bars & FDP sorting cards",
      },
    ],
    resourcesNeeded: [
      "Laminated 100-square percentage grids",
      "FDP matching & sorting cards",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p6Wed: LessonPlan = {
    day: "Wed",
    title: "2D/3D Shape Properties, Faces/Edges & Unfolding 3D Nets",
    status: "Consolidate",
    statusReason:
      "Addresses Shape & Space gaps across P6 Hexagons (48%–62% on check-ins) using interactive 3D solids and live net unfolding.",
    niObjective:
      "CCEA KS2 Shape & Space: Identify properties of 2D polygons and 3D prisms/pyramids (faces, edges, vertices) and match 3D solids to their nets.",
    targetStrand: "Shape & Space",
    recommendedTool: "shape-explorer",
    visualSummary: "3D Shape Explorer · Triangular Prism faces, edges, vertices & unfolded net",
    visualConfig: {
      caption:
        "Inspect the Triangular Prism (5 faces, 9 edges, 6 vertices), then toggle 'Show 3D Net' to count the 2 triangular and 3 rectangular faces.",
      shapeExplorer: {
        dimension: "3D",
        shapeId: "triangular-prism",
        showLabels: true,
        showRightAngles: true,
        showNet: true,
      },
    },
    focusReminder:
      "Have Tiernan W. and Cara L. count faces physically on wooden 3D solids alongside the unfolded projector net so flat shapes map to 3D faces.",
    warmUp:
      "5-min Property Riddle: 'I have 5 faces, 9 edges, and 6 vertices. Two faces are triangles.' Pupils sketch or name the solid on whiteboards.",
    handsOnActivity:
      "15-min Net-to-Solid Detective: Switch between Cube, Cuboid, Triangular Prism, and Square-Based Pyramid on the projector Shape Explorer. Pupils record F, E, V tables and spot invalid nets.",
    showMeCheck:
      "5-min Whiteboard Show-Me: How many edges and vertices does a square-based pyramid have? Sketch the base shape and side triangles.",
    warmUpItems: [
      {
        id: "wu-p6-wed-1",
        prompt: "I am a 3D shape with 5 faces, 9 edges, and 6 vertices. Two of my faces are triangles. Which shape am I?",
        answer: "Triangular prism",
        hint: "A prism has two identical end faces joined by rectangular faces.",
      },
      {
        id: "wu-p6-wed-2",
        prompt: "How many faces, edges, and vertices does a cube have?",
        visual: { type: "shape", shape: "cube" },
        answer: "6 faces, 12 edges, 8 vertices",
        hint: "Count 4 edges on top, 4 on the bottom, and 4 vertical edges.",
      },
      {
        id: "wu-p6-wed-3",
        prompt: "How many flat circular faces and curved surfaces does a cylinder have?",
        visual: { type: "shape", shape: "cylinder" },
        answer: "2 flat circular faces and 1 curved surface",
        hint: "Picture a tin of soup: top circle, bottom circle, and wrap-around side.",
      },
      {
        id: "wu-p6-wed-4",
        prompt: "Name this 2D polygon and state how many sides and vertices it has.",
        visual: { type: "shape", shape: "hexagon" },
        answer: "Hexagon  (6 sides, 6 vertices)",
        hint: "Hex means six.",
      },
    ],
    structuredShowMe: {
      question: "How many faces, edges, and vertices does a square-based pyramid have?",
      visual: { type: "shape", shape: "square-pyramid" },
      answer: "5 faces, 8 edges, 5 vertices  (1 square base + 4 triangles)",
      topicTag: "3D Shapes",
      workingMethodHint: "4 base edges + 4 sloping edges = 8 edges; 4 base corners + 1 apex = 5 vertices.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Clodagh M.",
        scaffold: "Compare prism vs pyramid face patterns (rectangular vs triangular lateral faces).",
        targetNumbers: "Triangular prism, pentagonal prism, pyramid",
        manipulative: "3D wooden solids + net cards",
      },
      {
        pupilName: "Dara O.",
        scaffold: "Mark counted edges with a dry-wipe dot on plastic solids so no edge is double-counted.",
        targetNumbers: "Cube, cuboid, triangular prism (F/E/V)",
        manipulative: "Dry-wipe 3D solids & checklist table",
      },
      {
        pupilName: "Maeve S.",
        scaffold: "Test Euler's pattern (F + V − E = 2) across 4 solids and predict a hexagonal prism's edges.",
        targetNumbers: "Hexagonal prism (8 F, 18 E, 12 V)",
        manipulative: "Property table on whiteboard",
      },
      {
        pupilName: "Tiernan W.",
        scaffold: "Match physical fold-out Polydron nets to the projector 3D Net view step-by-step.",
        targetNumbers: "Cube, cuboid, square-based pyramid",
        manipulative: "Polydron magnetic nets",
      },
      {
        pupilName: "Cara L.",
        scaffold: "Use a vocabulary prompt card (Face = flat surface, Edge = line, Vertex = corner).",
        targetNumbers: "Triangular prism & square-based pyramid",
        manipulative: "Vocabulary card + 3D solids",
      },
    ],
    resourcesNeeded: [
      "Wooden/plastic 3D geometric solids",
      "Polydron fold-out net pieces",
      "Mini whiteboards & F/E/V tables",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p6Fri: LessonPlan = {
    day: "Fri",
    title: "Classifying Angles & 2-Digit Division with Remainders",
    status: "Consolidate",
    statusReason:
      "Pairs Shape & Space angle estimation (acute/right/obtuse) with P6 core calculation fluency (2-digit multiplication & division with remainders).",
    niObjective:
      "CCEA KS2 Shape & Space / Number: Estimate and classify acute, right, and obtuse angles; multiply and divide 2-digit numbers interpreting remainders in context.",
    targetStrand: "Shape & Space",
    recommendedTool: "angle-comparer",
    visualSummary: "Angle Comparer · 135° obtuse mystery angle + 90° right-angle corner tester",
    visualConfig: {
      caption:
        "Use the 90° Right-Angle Corner Tester to decide whether the mystery angle is acute or obtuse, then estimate to the nearest 10° before revealing.",
      angleComparer: {
        angleDeg: 135,
        showRightAngleTester: true,
        hideReading: true,
      },
    },
    focusReminder:
      "Reinforce interpreting remainders in context (round up for minibuses vs round down for full packs) during the final 10-minute numeracy fluency bridge.",
    warmUp:
      "5-min Right-Angle Benchmark Flash: Flash 45°, 90°, 120°, 155° with reading hidden; pupils show 'Acute / Right / Obtuse' + closest 10° estimate.",
    handsOnActivity:
      "15-min Angle Tester + Remainder Context Problems: First classify 5 mystery angles using the 90° tester; then solve 2-digit × 1-digit and division-with-remainder trip problems (e.g. '74 pupils in 6-seat cars — how many cars?').",
    showMeCheck:
      "5-min Whiteboard Show-Me: Solve 75 ÷ 4 showing the remainder, then write what answer you need if 75 pupils are sharing 4-seat tables.",
    warmUpItems: [
      {
        id: "wu-p6-fri-1",
        prompt: "Is a 45° angle acute, right, or obtuse? How does it compare to a right angle?",
        answer: "Acute  (half of a 90° right angle)",
        hint: "Any angle smaller than 90° is acute.",
      },
      {
        id: "wu-p6-fri-2",
        prompt: "Is a 120° angle acute, right, or obtuse? How many degrees bigger than 90° is it?",
        answer: "Obtuse  (30° bigger than 90°)",
        hint: "Obtuse angles sit between 90° and 180°.",
      },
      {
        id: "wu-p6-fri-3",
        prompt: "Classify a 155° angle and find how many degrees it needs to reach a 180° straight line.",
        answer: "Obtuse  (25° short of 180°)",
        hint: "155° + 25° = 180°.",
      },
      {
        id: "wu-p6-fri-4",
        prompt: "Calculate 50 ÷ 4 and write the remainder.",
        answer: "12 remainder 2  (12 r2)",
        hint: "4 × 12 = 48, leaving 2 left over.",
      },
    ],
    structuredShowMe: {
      question: "Calculate 75 ÷ 4 with the remainder. How many 4-seat tables are needed so all 75 pupils have a seat?",
      answer: "18 r3  ·  19 tables needed",
      topicTag: "Division",
      workingMethodHint: "4 × 18 = 72 with 3 pupils left over, so round UP to 19 tables.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Clodagh M.",
        scaffold: "Estimate obtuse angles by adding onto 90° (e.g. 90° + 45° = 135°) and solve 2-digit × 14.",
        targetNumbers: "135°, 75 ÷ 4, 24 × 13",
        manipulative: "Grid multiplication frame & whiteboard",
      },
      {
        pupilName: "Dara O.",
        scaffold: "Use a multiples-of-4/6 ladder on the margin of his whiteboard for short division.",
        targetNumbers: "65 ÷ 4, 75 ÷ 4, 23 × 12",
        manipulative: "Multiples ladder strip & whiteboard",
      },
      {
        pupilName: "Maeve S.",
        scaffold: "Express remainders both as a remainder AND as a fraction/decimal (75 ÷ 4 = 18 r3 = 18.75).",
        targetNumbers: "75 ÷ 4 = 18.75, 34 × 16",
        manipulative: "Mini whiteboard",
      },
      {
        pupilName: "Tiernan W.",
        scaffold: "Hold a paper right-angle corner tester to check acute vs obtuse; chunk division in 10× steps.",
        targetNumbers: "50 ÷ 4, 75 ÷ 4, 18 × 6",
        manipulative: "Cardboard 90° corner tester & chunking frame",
      },
      {
        pupilName: "Cara L.",
        scaffold: "Check whether the word problem asks to round the remainder UP or DOWN before writing final answer.",
        targetNumbers: "74 ÷ 6 cars, 50p ÷ 8p sweets",
        manipulative: "Remainder context prompt card",
      },
    ],
    resourcesNeeded: [
      "Cardboard 90° corner testers & protractors",
      "Grid multiplication & chunking frames",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  // =========================================================================
  // 4. P7 OCTAGONS (UPPER-POTENTIAL / POST-PRIMARY BRIDGING — 5 PUPILS, SAS 98–106)
  // =========================================================================
  const p7Mon: LessonPlan = {
    day: "Mon",
    title: "1st-Quadrant Coordinates, Polygon Vertices & 8-Point Compass Turns",
    status: "Advance",
    statusReason:
      "High-potential P7 group (SAS 98–106, target 112+ for Post-Primary transition); Monday sharpens spatial reasoning and clockwise/anticlockwise turns.",
    niObjective:
      "CCEA KS2→KS3 Shape & Space: Plot and deduce missing polygon vertices in the 1st quadrant and execute 45°/90°/135°/180° compass turns accurately.",
    targetStrand: "Shape & Space",
    recommendedTool: "coord-compass",
    visualSummary: "Coordinate & 8-Point Compass Grid · Parallelogram vertices & 135° CW turns",
    visualConfig: {
      caption:
        "Plot A(1,1), B(5,1), C(6,4) on the 0–8 grid and deduce vertex D to complete a parallelogram, then switch to 8-Point Compass for 135° turns.",
      coordCompass: {
        mode: "coordinates",
        gridMax: 8,
        points: [
          { x: 1, y: 1, label: "A" },
          { x: 5, y: 1, label: "B" },
          { x: 6, y: 4, label: "C" },
        ],
        connectPolygon: true,
        startFacing: "NE",
        targetInstruction: "Facing NE, turn 135° clockwise. Which compass point do you face?",
      },
    },
    focusReminder:
      "Challenge all 5 pupils to verify missing coordinates algebraically (x-shift / y-shift) before plotting; watch Eoin G. and Conall H. on CW vs ACW.",
    warmUp:
      "5-min Rapid Compass Turns: Start facing SW; turn 135° clockwise, then 90° anticlockwise. Hold up final bearing on whiteboards.",
    handsOnActivity:
      "15-min Missing-Vertex & Translation Proofs: Given three vertices of a parallelogram/isosceles trapezium on the projector grid, pupils deduce the 4th coordinate, translate the shape (+2 right, −1 down), and prove side lengths.",
    showMeCheck:
      "5-min Whiteboard Show-Me: A square has opposite corners at (2, 1) and (6, 5). Write the other two vertices and the centre coordinate.",
    warmUpItems: [
      {
        id: "wu-p7-mon-1",
        prompt: "Start facing South-West (SW). Turn 135° clockwise, then 90° anticlockwise. Which compass direction are you facing?",
        answer: "West  (SW → North → West)",
        hint: "Each 45° is one step on an 8-point compass: 135° = 3 steps CW, 90° = 2 steps ACW.",
      },
      {
        id: "wu-p7-mon-2",
        prompt: "How many degrees are in a clockwise turn from North to South-East?",
        answer: "135°  (90° + 45°)",
        hint: "North to East is 90°, then East to South-East is another 45°.",
      },
      {
        id: "wu-p7-mon-3",
        prompt: "Point A is at (2, 3) and translates 3 squares right and 2 squares up. What are its new coordinates?",
        answer: "(5, 5)",
        hint: "Add 3 to the x-coordinate and 2 to the y-coordinate.",
      },
      {
        id: "wu-p7-mon-4",
        prompt: "Three vertices of a rectangle are (1, 2), (6, 2), and (6, 5). What is the 4th vertex?",
        answer: "(1, 5)",
        hint: "Match the x-coordinate of (1, 2) and the y-coordinate of (6, 5).",
      },
    ],
    structuredShowMe: {
      question: "A square has opposite corners at (2, 1) and (6, 5). Write the other two vertices and the centre coordinate.",
      answer: "(6, 1) and (2, 5)  ·  Centre: (4, 3)",
      topicTag: "Coordinates",
      workingMethodHint: "Swap x/y pairings for the missing corners; find the midpoint of 2 & 6 (4) and 1 & 5 (3).",
    },
    pupilDifferentiation: [
      {
        pupilName: "Orlaith F.",
        scaffold: "Deduce the midpoint and translate the completed polygon by (−1, +2) without plotting intermediate steps.",
        targetNumbers: "Opposite corners (2,1) & (6,5) -> midpoint (4,3)",
        manipulative: "Mini whiteboard coordinate sketch",
      },
      {
        pupilName: "Conall H.",
        scaffold: "Write the (x, y) horizontal-then-vertical check and trace 45° compass sectors explicitly.",
        targetNumbers: "NE + 135° CW = S, 4th vertex (2,4)",
        manipulative: "8-point compass dial & 0–8 grid",
      },
      {
        pupilName: "Ciara N.",
        scaffold: "Calculate the area and perimeter of the plotted parallelogram/rectangle and justify both.",
        targetNumbers: "Base 4 × height 3 = 12 sq units",
        manipulative: "Coordinate grid & algebraic working",
      },
      {
        pupilName: "Eoin G.",
        scaffold: "Sketch a quick CW arrow loop beside every turn question to stop CW/ACW reversals under time pressure.",
        targetNumbers: "NW + 135° ACW, 225° CW turns",
        manipulative: "Compass prompt card & whiteboard",
      },
      {
        pupilName: "Bláithín R.",
        scaffold: "Verify symmetry of plotted shapes and explain how coordinates shift under horizontal translation.",
        targetNumbers: "Translate A(1,1), B(5,1), C(6,4) by (+2, +2)",
        manipulative: "0–8 coordinate grid",
      },
    ],
    resourcesNeeded: [
      "Laminated 0–8 coordinate grids",
      "8-point compass rose cards",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p7Wed: LessonPlan = {
    day: "Wed",
    title: "Diagonal Mirror Symmetry & Ratio / Percentage Transition Challenges",
    status: "Advance",
    statusReason:
      "Diagonal symmetry and percentage-change word problems are classic P7 Post-Primary transition differentiators where capable pupils drop marks.",
    niObjective:
      "CCEA KS2→KS3 Shape & Space / Number: Reflect complex patterns across vertical, horizontal, and diagonal mirror lines; apply percentages and simple ratios.",
    targetStrand: "Shape & Space",
    recommendedTool: "symmetry-grid",
    visualSummary: "Symmetry Mirror Grid · Diagonal reflection challenge (8×8 grid)",
    visualConfig: {
      caption:
        "Pupil Challenge Mode: Reflect the coloured pattern accurately across the diagonal mirror line, checking perpendicular distance from the mirror.",
      symmetry: {
        gridSize: 8,
        axis: "diagonal",
        challengeMode: true,
        cells: [
          { r: 0, c: 2, color: "#0D9488" },
          { r: 1, c: 3, color: "#0D9488" },
          { r: 1, c: 4, color: "#2563EB" },
          { r: 2, c: 4, color: "#2563EB" },
          { r: 2, c: 5, color: "#D97706" },
        ],
      },
    },
    focusReminder:
      "Warn pupils against sliding horizontally across a diagonal mirror — model swapping (row, col) → (col, row) coordinates!",
    warmUp:
      "5-min Mental Percentage & Ratio Blitz: 15% of £240, 35% of £80, and share £72 in the ratio 5 : 3.",
    handsOnActivity:
      "15-min Diagonal Symmetry Proof + Post-Primary Ratio Trail: Complete the diagonal reflection challenge on the projector Symmetry Mirror Grid (checking with Check Symmetry), then solve 4 timed percentage-discount & ratio cards.",
    showMeCheck:
      "5-min Whiteboard Show-Me: A jacket costs £64 and is reduced by 15% in a Belfast sale. Show your 10% + 5% mental split and sale price.",
    warmUpItems: [
      {
        id: "wu-p7-wed-1",
        prompt: "Calculate 15% of £240 mentally.",
        answer: "£36",
        hint: "10% = £24 and 5% = £12; £24 + £12 = £36.",
      },
      {
        id: "wu-p7-wed-2",
        prompt: "Calculate 35% of £80 mentally.",
        answer: "£28",
        hint: "10% = £8 (so 30% = £24) and 5% = £4.",
      },
      {
        id: "wu-p7-wed-3",
        prompt: "Share £72 in the ratio 5 : 3.",
        answer: "£45 : £27",
        hint: "5 + 3 = 8 equal parts; £72 ÷ 8 = £9 per part.",
      },
      {
        id: "wu-p7-wed-4",
        prompt: "On a grid, point A(2, 5) is reflected across the diagonal mirror line y = x. Where does its reflection land?",
        answer: "(5, 2)",
        hint: "Reflecting across the diagonal y = x swaps the x and y coordinates.",
      },
    ],
    structuredShowMe: {
      question: "A jacket costs £64 and has 15% off in a sale. What is the new sale price?",
      answer: "£54.40  (15% = £9.60)",
      topicTag: "Percentages",
      workingMethodHint: "10% = £6.40, 5% = £3.20 → 15% = £9.60. £64.00 − £9.60 = £54.40.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Orlaith F.",
        scaffold: "Connect diagonal reflection to swapping (r, c) coordinates and solve reverse-percentage problems.",
        targetNumbers: "£64 − 15% = £54.40, 20% off -> £48 original?",
        manipulative: "Mini whiteboard",
      },
      {
        pupilName: "Conall H.",
        scaffold: "Count perpendicular diagonal half-squares to the mirror line; show 10% and 5% steps clearly.",
        targetNumbers: "15% of £64, £72 in ratio 5 : 3",
        manipulative: "Mirror grid & percentage bar",
      },
      {
        pupilName: "Ciara N.",
        scaffold: "Solve multi-step ratio & percentage combos (e.g. 'After a 15% discount, apply a £5 voucher').",
        targetNumbers: "15% of £64, 17.5% of £120, ratio 4 : 3 : 2",
        manipulative: "Algebraic bar model",
      },
      {
        pupilName: "Eoin G.",
        scaffold: "Check every reflected cell by rotating the paper 45° so the diagonal mirror runs vertically.",
        targetNumbers: "Diagonal reflection + 15% of £80 & £64",
        manipulative: "Rotatable mirror grid sheet",
      },
      {
        pupilName: "Bláithín R.",
        scaffold: "Draw a 8-part ratio bar for 5 : 3 (£72) to verify unit value (£9) before multiplying.",
        targetNumbers: "£72 in 5 : 3, 15% of £64",
        manipulative: "Bar model whiteboard",
      },
    ],
    resourcesNeeded: [
      "Squared symmetry grids & mirrors",
      "Post-Primary transition ratio/percentage cards",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  const p7Fri: LessonPlan = {
    day: "Fri",
    title: "Multi-Step Scaled Data Interpretation: Mean, Range & Percentage Share",
    status: "Advance",
    statusReason:
      "Bridges Handling Data and Number fluency for KS3 readiness — calculating mean, range, and fractional/percentage differences from scaled bar charts.",
    niObjective:
      "CCEA KS2→KS3 Handling Data & Processes: Interpret scaled bar charts (steps of 20) to compute totals, mean average, range, and multi-step comparisons.",
    targetStrand: "Handling Data",
    recommendedTool: "data-visualizer",
    visualSummary: "Scaled Bar Chart (step 20) · St Kieran's Sponsored Walk (km) — Mean & Range",
    visualConfig: {
      caption:
        "Use the draggable horizontal ruler guide (y-axis in 20s) to read each year group's Sponsored Walk distance (km), then calculate the Mean and Range.",
      dataVisualizer: {
        chartType: "bar",
        title: "St Kieran's Sponsored Walk Distance (km)",
        yAxisLabel: "Distance (km)",
        axisStep: 20,
        guideValue: 95,
        categories: [
          { label: "P4", value: 65, color: "#0D9488" },
          { label: "P5", value: 85, color: "#2563EB" },
          { label: "P6", value: 115, color: "#D97706" },
          { label: "P7", value: 135, color: "#7C3AED" },
        ],
      },
    },
    focusReminder:
      "Insist pupils verify the total (400 km) before dividing by 4 for the Mean (100 km), and show how P7's 135 km compares as a percentage/difference.",
    warmUp:
      "5-min Mean & Range Rapid Check: Find the mean and range of {18, 24, 30, 28} and {65, 85, 115, 135} mentally.",
    handsOnActivity:
      "15-min Post-Primary Data Briefing: Slide the horizontal ruler guide on the Sponsored Walk chart to verify values (65, 85, 115, 135). Groups calculate total distance (400 km), Mean (100 km), Range (70 km), and 'What % of total did P7 walk?'",
    showMeCheck:
      "5-min Whiteboard Show-Me: If P3 joins the Sponsored Walk so the 5-year Mean drops to 90 km, how many km did P3 walk? Show your inverse working!",
    warmUpItems: [
      {
        id: "wu-p7-fri-1",
        prompt: "Find the Mean and Range of this set: 18, 24, 30, 28.",
        answer: "Mean = 25  ·  Range = 12",
        hint: "Total = 100 ÷ 4 = 25; Range = 30 − 18 = 12.",
      },
      {
        id: "wu-p7-fri-2",
        prompt: "Find the Mean and Range of this set: 65, 85, 115, 135.",
        answer: "Mean = 100  ·  Range = 70",
        hint: "Pair 65 + 135 = 200 and 85 + 115 = 200 → total 400 ÷ 4.",
      },
      {
        id: "wu-p7-fri-3",
        prompt: "Look at the Sponsored Walk chart. What is the total distance walked by P4 and P6 together?",
        visual: {
          type: "bar-chart",
          title: "Sponsored Walk Distance",
          unit: "km",
          axisStep: 20,
          bars: [
            { label: "P4", value: 65 },
            { label: "P5", value: 85 },
            { label: "P6", value: 115 },
            { label: "P7", value: 135 },
          ],
          hideValues: true,
        },
        answer: "180 km  (65 + 115)",
        hint: "Read P4 (65 km) and P6 (115 km) carefully against the scale.",
      },
      {
        id: "wu-p7-fri-4",
        prompt: "Out of 400 km total, one group walked 100 km. What percentage of the total did they walk?",
        answer: "25%  (100/400 = 1/4)",
        hint: "Divide 100 by 400 to simplify to a unit fraction first.",
      },
    ],
    structuredShowMe: {
      question: "Four classes walked a total of 400 km (Mean = 100 km). When P3 joins, the 5-class Mean becomes 90 km. How many km did P3 walk?",
      answer: "50 km",
      topicTag: "Mean & Range",
      workingMethodHint: "5 classes × 90 km = 450 km total needed. 450 − 400 = 50 km.",
    },
    pupilDifferentiation: [
      {
        pupilName: "Orlaith F.",
        scaffold: "Solve the inverse mean problem (5 × 90 − 400 = 50 km) and write a general algebraic rule.",
        targetNumbers: "Mean 100 km, new 5-group mean 90 km -> 50 km",
        manipulative: "Mini whiteboard algebraic working",
      },
      {
        pupilName: "Conall H.",
        scaffold: "Check unmarked 5-km intervals between 20-step grid lines carefully using the ruler guide.",
        targetNumbers: "Total 400 km, Mean 100 km, Range 70 km",
        manipulative: "Projector ruler guide & whiteboard",
      },
      {
        pupilName: "Ciara N.",
        scaffold: "Calculate P7's percentage share of 400 km (135 ÷ 4 = 33.75%) and compare against P4+P5.",
        targetNumbers: "135/400 = 33.75%, inverse mean = 50 km",
        manipulative: "Mental division & percentage conversion",
      },
      {
        pupilName: "Eoin G.",
        scaffold: "Write 'Total ÷ Count = Mean' and 'Max − Min = Range' explicitly to avoid mixing up Mean and Range.",
        targetNumbers: "Total 400, Mean 100, Range 135 − 65 = 70",
        manipulative: "Formula check card & whiteboard",
      },
      {
        pupilName: "Bláithín R.",
        scaffold: "Solve the inverse mean problem step-by-step: '5 classes × 90 km = 450 km total needed'.",
        targetNumbers: "450 − 400 = 50 km, P6+P7 vs P4+P5",
        manipulative: "2-step bar model",
      },
    ],
    resourcesNeeded: [
      "Sponsored Walk data briefing cards",
      "Mini whiteboards & pens",
      "Rulers",
    ],
    updatedAt: "2026-11-24T15:00:00.000Z",
    updatedByAI: false,
  };

  // =========================================================================
  // 4 DISTINCT DEMO GROUPS (20 PUPILS TOTAL ACROSS P4, P5, P6, P7)
  // =========================================================================
  const groups: SupportGroup[] = [
    {
      id: "grp-p4-triangles",
      name: "P4 Triangles (Target Support)",
      schedule: "4x",
      timeSlot: "09:15 – 09:45",
      currentFocus:
        "Fundamental 3-Digit Place Value, Bridging 100, Quarter-Hour Time & Pictograms",
      pupils: [
        {
          id: "pup-p4-1",
          name: "Aoife D.",
          yearGroup: "P4",
          profileNote:
            "Builds 3-digit numbers accurately with Base-10; consolidating bridging 100 and decoding key-of-2 pictograms.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 86,
            stanine: 3,
            weakStrands: [
              "Number — Place Value",
              "Handling Data — Charts & Graphs",
            ],
            notes:
              "Accurate concrete setup; dropped marks on 3-digit bridging and half-symbol pictogram questions.",
            recordedDate: "2026-09-10",
          },
          currentSnapshot: {
            narrative:
              "Aoife D. entered P4 with a GL Assessment PTM 8 SAS of 86 (Stanine 3), flagging Number place value and Handling Data charts as priorities. Across three adaptive check-ins her accuracy improved from 50% (6/12) to 75% (9/12), lifting Number to 78%. Teacher logs confirm neat H|T|O working and strong focus when transitioning from Base-10 to number-line jumps.",
            currentStrength: "Builds 3-digit numbers cleanly with Base-10 and shows clear working.",
            keyStickingPoint: "Handling Data half-symbols (60%) and quarter-to digital conversions.",
            nextSessionFocus:
              "Bridge through 100 on open number lines and practise 'how many more' pictogram differences.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p4-2",
          name: "Ollie T.",
          yearGroup: "P4",
          profileNote:
            "Good practical engagement; needs verbal check on zero placeholders (205) and reading clock 'to' times.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 82,
            stanine: 3,
            weakStrands: [
              "Number — Place Value",
              "Number — Addition & Subtraction",
            ],
            notes:
              "Confuses empty tens columns (writes 25 for 205) and needs scaffolding bridging across 100.",
            recordedDate: "2026-09-10",
          },
          currentSnapshot: {
            narrative:
              "Ollie T. recorded an Autumn 2026 GL Assessment PTM 8 SAS of 82 (Stanine 3), with place value and bridging through 100 identified as target areas. His adaptive check-in accuracy rose from 42% (5/12) to 67% (8/12), though Number (58%) and Handling Data (56%) remain developing. Classroom logs show he self-corrects quickly once a physical zero placeholder card or 100-square is on his desk.",
            currentStrength: "Strong Shape & Space intuition (78%) and self-corrects happily after prompting.",
            keyStickingPoint: "Zero placeholders (205) and bridging across 100 without reverting to counting in 1s.",
            nextSessionFocus:
              "Use arrow cards for 3-digit zero placeholders and a 100-square complement strip for bridging.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p4-3",
          name: "Rory G.",
          yearGroup: "P4",
          profileNote:
            "Benefits hugely from colour-coded H|T|O mats and geared student clocks. Keep steps chunked.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 78,
            stanine: 2,
            weakStrands: [
              "Number — Place Value",
              "Handling Data — Charts & Graphs",
              "Measures — Time & Clocks",
            ],
            notes:
              "Lowest baseline in group; needs concrete Base-10 rods and guided 2-counter stacks on pictograms.",
            recordedDate: "2026-09-10",
          },
          currentSnapshot: {
            narrative:
              "Rory G. began Autumn 2026 with a GL Assessment PTM 8 SAS of 78 (Stanine 2), requiring targeted concrete support across Number, Time, and Handling Data. His 12-question check-ins moved positively from 33% (4/12) to 58% (7/12), showing steady growth in structured routines. Teacher logs highlight much improved focus when using colour-coded H|T|O mats and pre-marked 80–120 tracks.",
            currentStrength: "Enthusiastic with concrete manipulatives and steady attendance (100%).",
            keyStickingPoint: "Handling Data (44%) and quarter-to analogue clock readings.",
            nextSessionFocus:
              "Keep a physical zero card on H|T|O mats and pair 2-counter stacks onto key-of-2 pictograms.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p4-4",
          name: "Niamh K.",
          yearGroup: "P4",
          profileNote:
            "Articulate explaining place value aloud; stretches well onto two-step time durations and key-of-5 pictograms.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 88,
            stanine: 3,
            weakStrands: [
              "Handling Data — Charts & Graphs",
              "Measures — Time & Clocks",
            ],
            notes:
              "Sound mental recall to 20; missed scaled pictogram comparisons and quarter-to digital times.",
            recordedDate: "2026-09-10",
          },
          currentSnapshot: {
            narrative:
              "Niamh K. started with a GL Assessment PTM 8 SAS of 88 (Stanine 3), close to national average in fluency but needing support on Handling Data and Time. Her check-in accuracy climbed from 58% (7/12) to 83% (10/12), reaching 82% in Number. Logs consistently note confident verbal explanations and readiness to model bridging 100 for peers.",
            currentStrength: "Confident explaining aloud; 82% Secure in Number.",
            keyStickingPoint: "Two-step 'how many fewer' pictogram questions and crossing-hour time jumps.",
            nextSessionFocus:
              "Extend with missing-part bar models bridging 100 and 30-minute time durations.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p4-5",
          name: "Callum R.",
          yearGroup: "P4",
          profileNote:
            "Keep digit-formation strip to hand; thrives when trading 10 ten-rods for a 100-flat with a partner.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 80,
            stanine: 2,
            weakStrands: [
              "Number — Addition & Subtraction",
              "Handling Data — Charts & Graphs",
            ],
            notes:
              "Hesitant bridging 100 independently; occasional digit reversals when hurried on whiteboards.",
            recordedDate: "2026-09-10",
          },
          currentSnapshot: {
            narrative:
              "Callum R. posted an Autumn 2026 GL Assessment PTM 8 SAS of 80 (Stanine 2), flagging Number bridging and Handling Data as priority gaps. His adaptive check-in score progressed from 42% (5/12) to 58% (7/12), with noticeable confidence gains in Base-10 builds. Teacher logs show he succeeds reliably when using colour-coded arcs to stop at 100 before adding extras.",
            currentStrength: "Accurate 1:1 Base-10 builds and positive partner collaboration.",
            keyStickingPoint: "Bridging 100 mentally (52% Number) and counting in 2s across pictogram rows.",
            nextSessionFocus:
              "Use two-colour 'Stop at 100' jump arcs and a counting-in-2s strip on pictograms.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
      ],
      nextLesson: p4Mon,
      weeklyLessons: { Mon: p4Mon, Tue: p4Tue, Thu: p4Thu, Fri: p4Fri },
    },

    {
      id: "grp-p5-pentagons",
      name: "P5 Pentagons (Below Potential)",
      schedule: "4x",
      timeSlot: "10:45 – 11:15",
      currentFocus:
        "Under-Potential Stretch: 3/4-Digit Mental Fluency, Unmarked Metric Scales & Multi-Step Reasoning",
      pupils: [
        {
          id: "pup-p5-1",
          name: "Grace H.",
          yearGroup: "P5",
          profileNote:
            "High ability in class discussion (CAT/expected SAS 110+); drops marks on unmarked ml/g scales under timed conditions.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 96,
            stanine: 4,
            weakStrands: [
              "Measures — Metric Units (cm/m/g/kg/ml/l)",
              "Processes — Mathematical Reasoning",
            ],
            notes:
              "Working below expected potential (SAS 108+). Solid procedural Number, but misreads 50 ml / 50 g unmarked ticks.",
            recordedDate: "2026-09-11",
          },
          currentSnapshot: {
            narrative:
              "Grace H. achieved SAS 96 (Stanine 4) on GL Assessment PTM 9 — roughly 12 points below her expected potential of 108+ due to unmarked scale errors and rushed reasoning. Her adaptive check-ins rose strongly from 67% (8/12) to 83% (10/12), lifting Number to 88%. Teacher logs note that once she pauses to calculate interval step sizes, she solves two-step metric problems with ease.",
            currentStrength: "Strong 3-digit/4-digit procedural fluency (88% Number) and crisp bar sketches.",
            keyStickingPoint: "Unmarked metric divisions (Measures 68%) and rushing multi-step prompts.",
            nextSessionFocus:
              "Practise 'interval ÷ gaps' on mystery jugs/scales and mental 3-digit × 1-digit scaling.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p5-2",
          name: "Jude P.",
          yearGroup: "P5",
          profileNote:
            "Capable problem-solver (expected SAS 108+); inconsistent 6x/8x recall and decimal metric shifts hold back scores.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 92,
            stanine: 4,
            weakStrands: [
              "Number — Mental Calculation",
              "Measures — Metric Units (cm/m/g/kg/ml/l)",
            ],
            notes:
              "Working below potential (expected 108+). Writes 1.4 m as 104 cm and slows down on 6x/8x fraction divisions.",
            recordedDate: "2026-09-11",
          },
          currentSnapshot: {
            narrative:
              "Jude P. scored SAS 92 (Stanine 4) on Autumn 2026 GL PTM 9, underperforming his classroom reasoning potential (108+) because of mental multiplication hesitation and metric place-value slips. His check-in accuracy improved from 58% (7/12) to 75% (9/12), with Handling Data and Shape already Secure. Classroom logs confirm rapid gains when using mental doubling chains and decimal-to-ml anchors.",
            currentStrength: "Strong verbal reasoning and 80% mastery in Shape & Space.",
            keyStickingPoint: "6x/8x mental speed and decimal metric conversions (1.4 l vs 1.04 l).",
            nextSessionFocus:
              "Anchor 0.1 l = 100 ml conversions and use doubling chains for mental ×4 recipe scaling.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p5-3",
          name: "Fionn C.",
          yearGroup: "P5",
          profileNote:
            "Fast mental calculator (expected SAS 112+); loses avoidable marks by stopping after Step 1 in two-step problems.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 101,
            stanine: 5,
            weakStrands: [
              "Processes — Mathematical Reasoning",
              "Measures — Metric Units (cm/m/g/kg/ml/l)",
            ],
            notes:
              "Capable of SAS 112+; answers Step 1 accurately then forgets the final subtraction or unit conversion.",
            recordedDate: "2026-09-11",
          },
          currentSnapshot: {
            narrative:
              "Fionn C. posted SAS 101 (Stanine 5) on GL PTM 9, working noticeably below his 112+ potential due to skipping the second step in worded Measures problems. His adaptive check-in score rose from 67% (8/12) to 83% (10/12), with 90% in Number Fluency. Teacher logs confirm that underlining units and ticking a 2-step checklist immediately eliminates his careless errors.",
            currentStrength: "Fastest mental arithmetic in group (90% Fluency).",
            keyStickingPoint: "Stopping after Step 1 on two-step reasoning questions (68% Reasoning).",
            nextSessionFocus:
              "Use a 2-step underline checklist on broken-ruler perimeters and multi-step capacity problems.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p5-4",
          name: "Erin L.",
          yearGroup: "P5",
          profileNote:
            "Methodical and accurate once confident (expected SAS 108+); hesitant trusting mental partitions without writing columns.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 94,
            stanine: 4,
            weakStrands: [
              "Number — Mental Calculation",
              "Measures — Metric Units (cm/m/g/kg/ml/l)",
            ],
            notes:
              "Working below potential (108+); defaults to slow written columns even for simple mental complements to 1000.",
            recordedDate: "2026-09-11",
          },
          currentSnapshot: {
            narrative:
              "Erin L. recorded SAS 94 (Stanine 4) on GL Assessment PTM 9 — below her expected potential of 108+ mainly due to slow pace when over-relying on written algorithms. Her check-in accuracy progressed from 58% (7/12) to 75% (9/12), with high accuracy whenever unhurried. Teacher logs highlight growing confidence bridging mentally to 1000 and finding unit fractions first.",
            currentStrength: "Careful, methodical accuracy and strong written presentation.",
            keyStickingPoint: "Mental calculation speed (64% Fluency) and trusting mental partitions.",
            nextSessionFocus:
              "Practise mental complements to 1000 and two-step unit-to-non-unit fraction jumps.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p5-5",
          name: "Cormac B.",
          yearGroup: "P5",
          profileNote:
            "Very sharp conceptual grasp (expected SAS 114+); disengaged by routine drills, thrives on inverse reasoning challenges.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 102,
            stanine: 5,
            weakStrands: [
              "Measures — Metric Units (cm/m/g/kg/ml/l)",
              "Processes — Mathematical Reasoning",
            ],
            notes:
              "Capable of SAS 114+; misread broken-ruler and mixed-unit (l/ml) questions when rushing through PTM.",
            recordedDate: "2026-09-11",
          },
          currentSnapshot: {
            narrative:
              "Cormac B. achieved SAS 102 (Stanine 5) on Autumn 2026 GL PTM 9, underachieving relative to his high mathematical potential (114+). His adaptive check-in climbed from 75% (9/12) to 92% (11/12) once challenged with non-routine problems. Teacher logs note he engages deeply with inverse fraction and broken-ruler proofs when asked to justify solutions aloud.",
            currentStrength: "High conceptual insight; 92% overall on November check-in.",
            keyStickingPoint: "Careless unit slips on mixed metric scales when not challenged.",
            nextSessionFocus:
              "Stretch with inverse fraction-of-amount puzzles and reverse-perimeter cm/mm challenges.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
      ],
      nextLesson: p5Mon,
      weeklyLessons: { Mon: p5Mon, Tue: p5Tue, Thu: p5Thu, Fri: p5Fri },
    },

    {
      id: "grp-p6-hexagons",
      name: "P6 Hexagons (Targeted Concepts)",
      schedule: "3x",
      timeSlot: "11:30 – 12:00",
      currentFocus:
        "2-Digit Multiplication, Division with Remainders, Fractions/Decimals/Percentages & 3D Shape/Angles",
      pupils: [
        {
          id: "pup-p6-1",
          name: "Clodagh M.",
          yearGroup: "P6",
          profileNote:
            "Solid grid multiplication; consolidating FDP conversions (fifths/quarters) and 3D prism nets.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 88,
            stanine: 3,
            weakStrands: [
              "Number — Fractions & Decimals",
              "Shape & Space — 2D/3D Properties & Symmetry",
            ],
            notes:
              "Reliable column addition/subtraction; struggled comparing decimals (0.45 vs 0.6) and visualising 3D nets.",
            recordedDate: "2026-09-12",
          },
          currentSnapshot: {
            narrative:
              "Clodagh M. recorded an Autumn 2026 GL Assessment PTM 10 SAS of 88 (Stanine 3), with Fractions/Decimals and Shape & Space highlighted as key targets. Her adaptive check-in improved from 50% (6/12) to 75% (9/12), driven by steady gains in Number. Classroom logs show she excels when converting fifths and quarters onto a 100-square percentage grid.",
            currentStrength: "Accurate grid multiplication and conscientious whiteboard working.",
            keyStickingPoint: "Comparing mixed FDP values and distinguishing prism vs pyramid nets (62% Shape).",
            nextSessionFocus:
              "Anchor fifths/quarters on 100-square grids and estimate obtuse angles from 90°.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p6-2",
          name: "Dara O.",
          yearGroup: "P6",
          profileNote:
            "Benefits from a multiples ladder for short division with remainders and shading 100-squares for tenths/hundredths.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 84,
            stanine: 3,
            weakStrands: [
              "Number — Fractions & Decimals",
              "Number — Multiplication & Division",
              "Shape & Space — 2D/3D Properties & Symmetry",
            ],
            notes:
              "Thinks 0.45 > 0.6; double-counts edges on 3D solids unless marked systematically.",
            recordedDate: "2026-09-12",
          },
          currentSnapshot: {
            narrative:
              "Dara O. began P6 with a GL Assessment PTM 10 SAS of 84 (Stanine 3), identifying decimals, division with remainders, and 3D shape properties as priorities. His check-in accuracy rose from 42% (5/12) to 67% (8/12), though Shape & Space (55%) remains developing. Teacher logs show strong improvement when he writes a quick multiples ladder in the margin and dots counted edges on 3D solids.",
            currentStrength: "Strong effort (3/3) and steady improvement on division with remainders.",
            keyStickingPoint: "Decimal place value (0.6 vs 0.45) and systematic 3D edge counting.",
            nextSessionFocus:
              "Shade tenths/hundredths on 100-squares and use multiples ladders for 75 ÷ 4.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p6-3",
          name: "Maeve S.",
          yearGroup: "P6",
          profileNote:
            "Strongest fluency in P6 Hexagons; ready to link remainders to decimals (r3 ÷ 4 = .75) and test Euler's F+V−E=2.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 89,
            stanine: 3,
            weakStrands: [
              "Number — Fractions & Decimals",
              "Shape & Space — Angles & Direction",
            ],
            notes:
              "Accurate arithmetic; missed percentage-of-amount and obtuse angle estimation questions on PTM 10.",
            recordedDate: "2026-09-12",
          },
          currentSnapshot: {
            narrative:
              "Maeve S. started Autumn 2026 with a GL Assessment PTM 10 SAS of 89 (Stanine 3), just below the Stanine 4 threshold with gaps in percentages and angle estimation. Her 12-question check-in rose from 58% (7/12) to 83% (10/12), reaching 84% in Number. Logs note she models multiplication cleanly and is ready to express division remainders as fractions and decimals.",
            currentStrength: "Confident 2-digit multiplication and 84% Secure in Number.",
            keyStickingPoint: "Estimating obtuse angles accurately (64% Shape & Space).",
            nextSessionFocus:
              "Convert division remainders to decimals (75 ÷ 4 = 18.75) and test Euler's 3D rule.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p6-4",
          name: "Tiernan W.",
          yearGroup: "P6",
          profileNote:
            "Thrives with hands-on Polydron nets, cardboard 90° corner testers, and chunking division in 10× steps.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 80,
            stanine: 3,
            weakStrands: [
              "Number — Fractions & Decimals",
              "Shape & Space — 2D/3D Properties & Symmetry",
              "Number — Multiplication & Division",
            ],
            notes:
              "Needs visual fraction bars for equivalence and physical right-angle tester to separate acute vs obtuse.",
            recordedDate: "2026-09-12",
          },
          currentSnapshot: {
            narrative:
              "Tiernan W. posted an Autumn 2026 GL Assessment PTM 10 SAS of 80 (Stanine 3), requiring visual scaffolding across FDP equivalence, chunked division, and 3D nets. His adaptive check-in progressed from 42% (5/12) to 58% (7/12), showing good engagement with tactile tools. Classroom logs confirm he folds Polydron nets accurately and uses his 90° corner tester consistently.",
            currentStrength: "High hands-on engagement with Polydron nets and fraction bars.",
            keyStickingPoint: "Fractions/Decimals (48%) and short division without 10× chunking.",
            nextSessionFocus:
              "Pair FDP anchor strips with fraction bars and scaffold division via 10× chunking frames.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p6-5",
          name: "Cara L.",
          yearGroup: "P6",
          profileNote:
            "Careful and thoughtful; uses vocabulary prompt cards for Face/Edge/Vertex and remainder rounding context.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 85,
            stanine: 3,
            weakStrands: [
              "Shape & Space — 2D/3D Properties & Symmetry",
              "Number — Fractions & Decimals",
            ],
            notes:
              "Mixes up edges and vertices terminology; unsure whether remainders round up or down in word problems.",
            recordedDate: "2026-09-12",
          },
          currentSnapshot: {
            narrative:
              "Cara L. achieved SAS 85 (Stanine 3) on GL Assessment PTM 10, with Shape & Space vocabulary and fraction/percentage links identified for support. Her check-in accuracy improved from 50% (6/12) to 67% (8/12), with strong gains in Measures and Data. Teacher logs highlight calm focus and accurate sorting when vocabulary prompt cards are available.",
            currentStrength: "Steady focus and strong Handling Data reading (76%).",
            keyStickingPoint: "3D vocabulary (edges vs vertices) and remainder context rounding.",
            nextSessionFocus:
              "Use Face/Edge/Vertex cards alongside 3D solids and check 'round up vs round down' remainder cues.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
      ],
      nextLesson: p6Mon,
      weeklyLessons: { Mon: p6Mon, Wed: p6Wed, Fri: p6Fri },
    },

    {
      id: "grp-p7-octagons",
      name: "P7 Octagons (Post-Primary Bridging)",
      schedule: "3x",
      timeSlot: "13:45 – 14:15",
      currentFocus:
        "KS2→KS3 Post-Primary Bridging: Coordinates & Compass Turns, Diagonal Symmetry, Ratios/Percentages & Mean/Range",
      pupils: [
        {
          id: "pup-p7-1",
          name: "Orlaith F.",
          yearGroup: "P7",
          profileNote:
            "High-potential mathematician (expected SAS 114+); bridging onto inverse mean, reverse percentages, and algebraic generalisations.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 104,
            stanine: 5,
            weakStrands: [
              "Shape & Space — 2D/3D Properties & Symmetry",
              "Processes — Mathematical Reasoning",
            ],
            notes:
              "Working below high potential (114+); dropped marks on diagonal mirror reflection and multi-step inverse mean items.",
            recordedDate: "2026-09-14",
          },
          currentSnapshot: {
            narrative:
              "Orlaith F. recorded SAS 104 (Stanine 5) on GL Assessment PTM 11 — roughly 10 points below her KS3 transition potential of 114+. Her adaptive check-in jumped from 75% (9/12) to 92% (11/12), securing 90%+ in Number. Teacher logs confirm she thrives on algebraic proofs, coordinate midpoints, and reverse-percentage challenges.",
            currentStrength: "Fluent multi-step Number & Algebra reasoning (92% check-in).",
            keyStickingPoint: "Diagonal symmetry precision and double-checking multi-step wording.",
            nextSessionFocus:
              "Stretch with inverse mean algebra (5 × 90 − 400) and (r, c) diagonal symmetry proofs.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p7-2",
          name: "Conall H.",
          yearGroup: "P7",
          profileNote:
            "Capable P7 pupil (expected SAS 110+); tightening x-then-y coordinate discipline and 20-step scaled bar readings.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 98,
            stanine: 5,
            weakStrands: [
              "Shape & Space — Angles & Direction",
              "Handling Data — Charts & Graphs",
            ],
            notes:
              "Working below potential (110+); reversed (x, y) on one coordinate item and misread unmarked 5-unit gaps on 20-step charts.",
            recordedDate: "2026-09-14",
          },
          currentSnapshot: {
            narrative:
              "Conall H. posted SAS 98 (Stanine 5) on Autumn 2026 GL PTM 11, working below his Post-Primary potential of 110+ due to avoidable spatial and scale-reading slips. His 12-question check-ins rose from 67% (8/12) to 83% (10/12), with Number climbing to 86%. Teacher logs note strong arithmetic stamina whenever he checks the (x, y) order and uses the horizontal ruler guide.",
            currentStrength: "Strong calculation stamina and 86% Secure in Number.",
            keyStickingPoint: "Coordinate order slips and 45°/135° compass turns under pace.",
            nextSessionFocus:
              "Reinforce (x, y) horizontal-first checks and 20-step bar chart interpolation.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p7-3",
          name: "Ciara N.",
          yearGroup: "P7",
          profileNote:
            "Targeting top KS3 Maths band (expected SAS 116+); sharpens multi-step percentage shares and area/perimeter coordinate links.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 106,
            stanine: 6,
            weakStrands: [
              "Handling Data — Charts & Graphs",
              "Processes — Mathematical Reasoning",
            ],
            notes:
              "Very capable (116+ potential); lost marks on 3-step Handling Data percentage-share and mean-change problems.",
            recordedDate: "2026-09-14",
          },
          currentSnapshot: {
            narrative:
              "Ciara N. achieved SAS 106 (Stanine 6) on GL Assessment PTM 11, poised to push into the 115+ band for Post-Primary transition. Her adaptive check-in accuracy climbed from 75% (9/12) to 92% (11/12), with 85%+ across all four CCEA strands. Classroom logs highlight articulate mathematical explanations and rapid mastery of multi-step ratio and percentage shares.",
            currentStrength: "All four CCEA strands Secure (85%+) with crisp algebraic justification.",
            keyStickingPoint: "Multi-step Handling Data percentage shares under timed conditions.",
            nextSessionFocus:
              "Challenge with 135/400 percentage share calculations and 3-part ratio problems.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p7-4",
          name: "Eoin G.",
          yearGroup: "P7",
          profileNote:
            "Strong number sense (expected SAS 111+); uses quick CW/ACW arrow loops and Mean vs Range check cards under pace.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 99,
            stanine: 5,
            weakStrands: [
              "Shape & Space — Angles & Direction",
              "Handling Data — Charts & Graphs",
            ],
            notes:
              "Working below potential (111+); occasionally flips clockwise/anticlockwise turns and confuses Mean with Range.",
            recordedDate: "2026-09-14",
          },
          currentSnapshot: {
            narrative:
              "Eoin G. scored SAS 99 (Stanine 5) on Autumn 2026 GL PTM 11 — below his expected Post-Primary potential of 111+ due to directional turn reversals and Mean/Range mix-ups. His adaptive check-in progressed from 67% (8/12) to 83% (10/12). Teacher logs show zero directional errors once he sketches a quick clockwise loop beside compass questions.",
            currentStrength: "Quick mental percentage splits (10% + 5%) and strong effort.",
            keyStickingPoint: "CW vs ACW compass reversals and Mean vs Range confusion.",
            nextSessionFocus:
              "Sketch CW/ACW loops on 135° turns and write 'Total ÷ Count = Mean' before calculating.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
        {
          id: "pup-p7-5",
          name: "Bláithín R.",
          yearGroup: "P7",
          profileNote:
            "Thoughtful visual thinker (expected SAS 114+); excels when translating ratio and inverse-mean problems into bar models.",
          glPtmBaseline: {
            assessmentWindow: "Autumn 2026",
            sas: 103,
            stanine: 5,
            weakStrands: [
              "Processes — Mathematical Reasoning",
              "Shape & Space — 2D/3D Properties & Symmetry",
            ],
            notes:
              "Capable of SAS 114+; hesitated on non-routine ratio sharing and diagonal reflection questions.",
            recordedDate: "2026-09-14",
          },
          currentSnapshot: {
            narrative:
              "Bláithín R. achieved SAS 103 (Stanine 5) on GL Assessment PTM 11, bridging cleanly toward her 114+ Post-Primary target. Her check-in score rose from 75% (9/12) to 83% (10/12), with steady gains in Shape & Space and Reasoning. Teacher logs confirm she solves complex ratio and inverse-mean questions accurately whenever she sketches a quick bar model first.",
            currentStrength: "Clear bar-model reasoning and consistent 3/3 Understanding in logs.",
            keyStickingPoint: "Sustaining speed on diagonal symmetry and unfamiliar multi-step prompts.",
            nextSessionFocus:
              "Apply bar models to 5 : 3 ratio sharing and 5-class inverse mean problems.",
            updatedAt: "2026-11-24T15:00:00.000Z",
            generatedByAI: false,
          },
        },
      ],
      nextLesson: p7Mon,
      weeklyLessons: { Mon: p7Mon, Wed: p7Wed, Fri: p7Fri },
    },
  ];

  // =========================================================================
  // REALISTIC 12-QUESTION ADAPTIVE CHECK-IN HISTORY FOR ALL 20 PUPILS
  // =========================================================================
  const assessments: PTMAssessmentRecord[] = [
    // --- P4 TRIANGLES (PTM 8) ---
    {
      id: "asm-p4-1-base",
      pupilId: "pup-p4-1",
      type: "Baseline",
      date: "2026-09-15",
      ptmEquivalent: "PTM 8",
      scaledScore: 86,
      secureLevel: 2,
      correctCount: 6,
      totalQuestions: 12,
      strandScores: { Number: 52, Measures: 55, "Shape & Space": 68, "Handling Data": 46 },
      processScores: { Fluency: 58, Reasoning: 48 },
      missedTopics: ["Number: Bridging 86 + 24", "Handling Data: Key-of-2 pictogram half-symbol"],
    },
    {
      id: "asm-p4-1-oct",
      pupilId: "pup-p4-1",
      type: "Monthly",
      date: "2026-10-16",
      ptmEquivalent: "PTM 8",
      scaledScore: 92,
      secureLevel: 3,
      correctCount: 8,
      totalQuestions: 12,
      strandScores: { Number: 68, Measures: 64, "Shape & Space": 74, "Handling Data": 54 },
      processScores: { Fluency: 70, Reasoning: 60 },
      missedTopics: ["Handling Data: Pictogram difference", "Measures: Quarter-to digital time"],
    },
    {
      id: "asm-p4-1-nov",
      pupilId: "pup-p4-1",
      type: "Monthly",
      date: "2026-11-20",
      ptmEquivalent: "PTM 8",
      scaledScore: 98,
      secureLevel: 3,
      correctCount: 9,
      totalQuestions: 12,
      strandScores: { Number: 78, Measures: 70, "Shape & Space": 80, "Handling Data": 60 },
      processScores: { Fluency: 80, Reasoning: 68 },
      missedTopics: ["Handling Data: Two-step pictogram total"],
    },
    {
      id: "asm-p4-2-base",
      pupilId: "pup-p4-2",
      type: "Baseline",
      date: "2026-09-15",
      ptmEquivalent: "PTM 8",
      scaledScore: 82,
      secureLevel: 2,
      correctCount: 5,
      totalQuestions: 12,
      strandScores: { Number: 42, Measures: 50, "Shape & Space": 72, "Handling Data": 44 },
      processScores: { Fluency: 48, Reasoning: 46 },
      missedTopics: ["Number: Zero placeholder in 205", "Number: Bridging through 100"],
    },
    {
      id: "asm-p4-2-nov",
      pupilId: "pup-p4-2",
      type: "Monthly",
      date: "2026-11-20",
      ptmEquivalent: "PTM 8",
      scaledScore: 91,
      secureLevel: 3,
      correctCount: 8,
      totalQuestions: 12,
      strandScores: { Number: 58, Measures: 64, "Shape & Space": 78, "Handling Data": 56 },
      processScores: { Fluency: 66, Reasoning: 62 },
      missedTopics: ["Number: 195 + 10 crossing hundred", "Handling Data: Half-symbol value"],
    },
    {
      id: "asm-p4-3-base",
      pupilId: "pup-p4-3",
      type: "Baseline",
      date: "2026-09-15",
      ptmEquivalent: "PTM 8",
      scaledScore: 78,
      secureLevel: 2,
      correctCount: 4,
      totalQuestions: 12,
      strandScores: { Number: 38, Measures: 40, "Shape & Space": 54, "Handling Data": 35 },
      processScores: { Fluency: 40, Reasoning: 36 },
      missedTopics: ["Number: 3-digit place value", "Measures: Quarter-past & quarter-to", "Handling Data: Pictograms"],
    },
    {
      id: "asm-p4-3-nov",
      pupilId: "pup-p4-3",
      type: "Monthly",
      date: "2026-11-20",
      ptmEquivalent: "PTM 8",
      scaledScore: 87,
      secureLevel: 2,
      correctCount: 7,
      totalQuestions: 12,
      strandScores: { Number: 56, Measures: 52, "Shape & Space": 66, "Handling Data": 44 },
      processScores: { Fluency: 58, Reasoning: 50 },
      missedTopics: ["Handling Data: Key-of-2 pictogram", "Measures: Quarter-to analogue face"],
    },
    {
      id: "asm-p4-4-base",
      pupilId: "pup-p4-4",
      type: "Baseline",
      date: "2026-09-15",
      ptmEquivalent: "PTM 8",
      scaledScore: 88,
      secureLevel: 3,
      correctCount: 7,
      totalQuestions: 12,
      strandScores: { Number: 66, Measures: 56, "Shape & Space": 70, "Handling Data": 52 },
      processScores: { Fluency: 68, Reasoning: 58 },
      missedTopics: ["Handling Data: How many fewer on pictogram", "Measures: Quarter-to time"],
    },
    {
      id: "asm-p4-4-nov",
      pupilId: "pup-p4-4",
      type: "Monthly",
      date: "2026-11-20",
      ptmEquivalent: "PTM 8",
      scaledScore: 100,
      secureLevel: 3,
      correctCount: 10,
      totalQuestions: 12,
      strandScores: { Number: 82, Measures: 74, "Shape & Space": 84, "Handling Data": 66 },
      processScores: { Fluency: 84, Reasoning: 74 },
      missedTopics: ["Handling Data: Key-of-5 pictogram difference"],
    },
    {
      id: "asm-p4-5-base",
      pupilId: "pup-p4-5",
      type: "Baseline",
      date: "2026-09-15",
      ptmEquivalent: "PTM 8",
      scaledScore: 80,
      secureLevel: 2,
      correctCount: 5,
      totalQuestions: 12,
      strandScores: { Number: 40, Measures: 48, "Shape & Space": 60, "Handling Data": 42 },
      processScores: { Fluency: 46, Reasoning: 40 },
      missedTopics: ["Number: Bridging 94 + 12", "Handling Data: Counting pictogram symbols in 2s"],
    },
    {
      id: "asm-p4-5-nov",
      pupilId: "pup-p4-5",
      type: "Monthly",
      date: "2026-11-20",
      ptmEquivalent: "PTM 8",
      scaledScore: 88,
      secureLevel: 2,
      correctCount: 7,
      totalQuestions: 12,
      strandScores: { Number: 52, Measures: 58, "Shape & Space": 68, "Handling Data": 50 },
      processScores: { Fluency: 60, Reasoning: 52 },
      missedTopics: ["Number: Bridging across 100", "Handling Data: Pictogram difference"],
    },

    // --- P5 PENTAGONS (PTM 9 — UNDER-POTENTIAL) ---
    {
      id: "asm-p5-1-base",
      pupilId: "pup-p5-1",
      type: "Baseline",
      date: "2026-09-17",
      ptmEquivalent: "PTM 9",
      scaledScore: 96,
      secureLevel: 4,
      correctCount: 8,
      totalQuestions: 12,
      strandScores: { Number: 78, Measures: 52, "Shape & Space": 74, "Handling Data": 72 },
      processScores: { Fluency: 78, Reasoning: 58 },
      missedTopics: ["Measures: Unmarked 50 ml jug scale", "Reasoning: Two-step capacity word problem"],
    },
    {
      id: "asm-p5-1-nov",
      pupilId: "pup-p5-1",
      type: "Monthly",
      date: "2026-11-21",
      ptmEquivalent: "PTM 9",
      scaledScore: 106,
      secureLevel: 4,
      correctCount: 10,
      totalQuestions: 12,
      strandScores: { Number: 88, Measures: 68, "Shape & Space": 82, "Handling Data": 84 },
      processScores: { Fluency: 86, Reasoning: 74 },
      missedTopics: ["Measures: Unmarked 50 g weighing dial"],
    },
    {
      id: "asm-p5-2-base",
      pupilId: "pup-p5-2",
      type: "Baseline",
      date: "2026-09-17",
      ptmEquivalent: "PTM 9",
      scaledScore: 92,
      secureLevel: 4,
      correctCount: 7,
      totalQuestions: 12,
      strandScores: { Number: 64, Measures: 50, "Shape & Space": 76, "Handling Data": 70 },
      processScores: { Fluency: 60, Reasoning: 64 },
      missedTopics: ["Measures: Converting 1.4 m to cm", "Number: Mental 6x/8x fraction divisions"],
    },
    {
      id: "asm-p5-2-nov",
      pupilId: "pup-p5-2",
      type: "Monthly",
      date: "2026-11-21",
      ptmEquivalent: "PTM 9",
      scaledScore: 101,
      secureLevel: 4,
      correctCount: 9,
      totalQuestions: 12,
      strandScores: { Number: 76, Measures: 66, "Shape & Space": 80, "Handling Data": 78 },
      processScores: { Fluency: 74, Reasoning: 76 },
      missedTopics: ["Measures: 1.45 l to ml subtraction"],
    },
    {
      id: "asm-p5-3-base",
      pupilId: "pup-p5-3",
      type: "Baseline",
      date: "2026-09-17",
      ptmEquivalent: "PTM 9",
      scaledScore: 101,
      secureLevel: 4,
      correctCount: 8,
      totalQuestions: 12,
      strandScores: { Number: 84, Measures: 56, "Shape & Space": 74, "Handling Data": 72 },
      processScores: { Fluency: 86, Reasoning: 54 },
      missedTopics: ["Reasoning: Two-step ml/l bottle subtraction", "Measures: Broken ruler reading"],
    },
    {
      id: "asm-p5-3-nov",
      pupilId: "pup-p5-3",
      type: "Monthly",
      date: "2026-11-21",
      ptmEquivalent: "PTM 9",
      scaledScore: 109,
      secureLevel: 5,
      correctCount: 10,
      totalQuestions: 12,
      strandScores: { Number: 90, Measures: 72, "Shape & Space": 82, "Handling Data": 80 },
      processScores: { Fluency: 90, Reasoning: 68 },
      missedTopics: ["Reasoning: Multi-step recipe remainder in kg"],
    },
    {
      id: "asm-p5-4-base",
      pupilId: "pup-p5-4",
      type: "Baseline",
      date: "2026-09-17",
      ptmEquivalent: "PTM 9",
      scaledScore: 94,
      secureLevel: 4,
      correctCount: 7,
      totalQuestions: 12,
      strandScores: { Number: 66, Measures: 54, "Shape & Space": 72, "Handling Data": 68 },
      processScores: { Fluency: 56, Reasoning: 64 },
      missedTopics: ["Number: Mental complements to 1000", "Measures: Unmarked jug divisions"],
    },
    {
      id: "asm-p5-4-nov",
      pupilId: "pup-p5-4",
      type: "Monthly",
      date: "2026-11-21",
      ptmEquivalent: "PTM 9",
      scaledScore: 102,
      secureLevel: 4,
      correctCount: 9,
      totalQuestions: 12,
      strandScores: { Number: 78, Measures: 68, "Shape & Space": 78, "Handling Data": 76 },
      processScores: { Fluency: 68, Reasoning: 74 },
      missedTopics: ["Number: Timed mental 3-digit × 1-digit"],
    },
    {
      id: "asm-p5-5-base",
      pupilId: "pup-p5-5",
      type: "Baseline",
      date: "2026-09-17",
      ptmEquivalent: "PTM 9",
      scaledScore: 102,
      secureLevel: 4,
      correctCount: 9,
      totalQuestions: 12,
      strandScores: { Number: 86, Measures: 62, "Shape & Space": 80, "Handling Data": 78 },
      processScores: { Fluency: 84, Reasoning: 68 },
      missedTopics: ["Measures: Broken-ruler starting offset", "Measures: Mixed l/ml conversion"],
    },
    {
      id: "asm-p5-5-nov",
      pupilId: "pup-p5-5",
      type: "Monthly",
      date: "2026-11-21",
      ptmEquivalent: "PTM 9",
      scaledScore: 112,
      secureLevel: 5,
      correctCount: 11,
      totalQuestions: 12,
      strandScores: { Number: 94, Measures: 82, "Shape & Space": 88, "Handling Data": 86 },
      processScores: { Fluency: 92, Reasoning: 84 },
      missedTopics: ["Measures: Reverse perimeter in mm"],
    },

    // --- P6 HEXAGONS (PTM 10 — TARGETED CONCEPTS) ---
    {
      id: "asm-p6-1-base",
      pupilId: "pup-p6-1",
      type: "Baseline",
      date: "2026-09-18",
      ptmEquivalent: "PTM 10",
      scaledScore: 88,
      secureLevel: 4,
      correctCount: 6,
      totalQuestions: 12,
      strandScores: { Number: 54, Measures: 66, "Shape & Space": 48, "Handling Data": 64 },
      processScores: { Fluency: 62, Reasoning: 52 },
      missedTopics: ["Number: Comparing 3/5 vs 0.65", "Shape & Space: Triangular prism net"],
    },
    {
      id: "asm-p6-1-nov",
      pupilId: "pup-p6-1",
      type: "Monthly",
      date: "2026-11-22",
      ptmEquivalent: "PTM 10",
      scaledScore: 96,
      secureLevel: 4,
      correctCount: 9,
      totalQuestions: 12,
      strandScores: { Number: 74, Measures: 76, "Shape & Space": 62, "Handling Data": 74 },
      processScores: { Fluency: 78, Reasoning: 66 },
      missedTopics: ["Shape & Space: Identifying valid 3D pyramid nets"],
    },
    {
      id: "asm-p6-2-base",
      pupilId: "pup-p6-2",
      type: "Baseline",
      date: "2026-09-18",
      ptmEquivalent: "PTM 10",
      scaledScore: 84,
      secureLevel: 3,
      correctCount: 5,
      totalQuestions: 12,
      strandScores: { Number: 46, Measures: 58, "Shape & Space": 42, "Handling Data": 58 },
      processScores: { Fluency: 52, Reasoning: 44 },
      missedTopics: ["Number: 0.45 vs 0.6 decimal order", "Number: 75 ÷ 4 remainder", "Shape & Space: 3D edges"],
    },
    {
      id: "asm-p6-2-nov",
      pupilId: "pup-p6-2",
      type: "Monthly",
      date: "2026-11-22",
      ptmEquivalent: "PTM 10",
      scaledScore: 92,
      secureLevel: 4,
      correctCount: 8,
      totalQuestions: 12,
      strandScores: { Number: 66, Measures: 68, "Shape & Space": 55, "Handling Data": 68 },
      processScores: { Fluency: 68, Reasoning: 58 },
      missedTopics: ["Shape & Space: Counting edges on prisms"],
    },
    {
      id: "asm-p6-3-base",
      pupilId: "pup-p6-3",
      type: "Baseline",
      date: "2026-09-18",
      ptmEquivalent: "PTM 10",
      scaledScore: 89,
      secureLevel: 4,
      correctCount: 7,
      totalQuestions: 12,
      strandScores: { Number: 64, Measures: 68, "Shape & Space": 52, "Handling Data": 66 },
      processScores: { Fluency: 70, Reasoning: 56 },
      missedTopics: ["Number: 20% and 25% of amounts", "Shape & Space: Obtuse angle estimation"],
    },
    {
      id: "asm-p6-3-nov",
      pupilId: "pup-p6-3",
      type: "Monthly",
      date: "2026-11-22",
      ptmEquivalent: "PTM 10",
      scaledScore: 99,
      secureLevel: 5,
      correctCount: 10,
      totalQuestions: 12,
      strandScores: { Number: 84, Measures: 78, "Shape & Space": 64, "Handling Data": 78 },
      processScores: { Fluency: 84, Reasoning: 72 },
      missedTopics: ["Shape & Space: Estimating 135° angle"],
    },
    {
      id: "asm-p6-4-base",
      pupilId: "pup-p6-4",
      type: "Baseline",
      date: "2026-09-18",
      ptmEquivalent: "PTM 10",
      scaledScore: 80,
      secureLevel: 3,
      correctCount: 5,
      totalQuestions: 12,
      strandScores: { Number: 40, Measures: 54, "Shape & Space": 44, "Handling Data": 52 },
      processScores: { Fluency: 46, Reasoning: 42 },
      missedTopics: ["Number: Equivalent FDP (1/4 = 25%)", "Number: Short division remainders", "Shape & Space: 3D nets"],
    },
    {
      id: "asm-p6-4-nov",
      pupilId: "pup-p6-4",
      type: "Monthly",
      date: "2026-11-22",
      ptmEquivalent: "PTM 10",
      scaledScore: 88,
      secureLevel: 4,
      correctCount: 7,
      totalQuestions: 12,
      strandScores: { Number: 48, Measures: 64, "Shape & Space": 58, "Handling Data": 62 },
      processScores: { Fluency: 58, Reasoning: 54 },
      missedTopics: ["Number: Comparing fractions & decimals", "Number: 75 ÷ 4 chunking"],
    },
    {
      id: "asm-p6-5-base",
      pupilId: "pup-p6-5",
      type: "Baseline",
      date: "2026-09-18",
      ptmEquivalent: "PTM 10",
      scaledScore: 85,
      secureLevel: 4,
      correctCount: 6,
      totalQuestions: 12,
      strandScores: { Number: 52, Measures: 62, "Shape & Space": 46, "Handling Data": 68 },
      processScores: { Fluency: 58, Reasoning: 50 },
      missedTopics: ["Shape & Space: Edges vs vertices", "Number: Rounding remainders in context"],
    },
    {
      id: "asm-p6-5-nov",
      pupilId: "pup-p6-5",
      type: "Monthly",
      date: "2026-11-22",
      ptmEquivalent: "PTM 10",
      scaledScore: 93,
      secureLevel: 4,
      correctCount: 8,
      totalQuestions: 12,
      strandScores: { Number: 68, Measures: 72, "Shape & Space": 60, "Handling Data": 76 },
      processScores: { Fluency: 70, Reasoning: 64 },
      missedTopics: ["Shape & Space: Matching prism nets"],
    },

    // --- P7 OCTAGONS (PTM 11 — POST-PRIMARY BRIDGING) ---
    {
      id: "asm-p7-1-base",
      pupilId: "pup-p7-1",
      type: "Baseline",
      date: "2026-09-19",
      ptmEquivalent: "PTM 11",
      scaledScore: 104,
      secureLevel: 5,
      correctCount: 9,
      totalQuestions: 12,
      strandScores: { Number: 82, Measures: 76, "Shape & Space": 64, "Handling Data": 74 },
      processScores: { Fluency: 84, Reasoning: 68 },
      missedTopics: ["Shape & Space: Diagonal mirror reflection", "Handling Data: Inverse mean calculation"],
    },
    {
      id: "asm-p7-1-nov",
      pupilId: "pup-p7-1",
      type: "Monthly",
      date: "2026-11-23",
      ptmEquivalent: "PTM 11",
      scaledScore: 114,
      secureLevel: 5,
      correctCount: 11,
      totalQuestions: 12,
      strandScores: { Number: 92, Measures: 86, "Shape & Space": 82, "Handling Data": 88 },
      processScores: { Fluency: 92, Reasoning: 86 },
      missedTopics: ["Shape & Space: Double diagonal reflection"],
    },
    {
      id: "asm-p7-2-base",
      pupilId: "pup-p7-2",
      type: "Baseline",
      date: "2026-09-19",
      ptmEquivalent: "PTM 11",
      scaledScore: 98,
      secureLevel: 5,
      correctCount: 8,
      totalQuestions: 12,
      strandScores: { Number: 76, Measures: 72, "Shape & Space": 60, "Handling Data": 58 },
      processScores: { Fluency: 78, Reasoning: 62 },
      missedTopics: ["Shape & Space: 135° compass turn", "Handling Data: 20-step bar chart mean"],
    },
    {
      id: "asm-p7-2-nov",
      pupilId: "pup-p7-2",
      type: "Monthly",
      date: "2026-11-23",
      ptmEquivalent: "PTM 11",
      scaledScore: 108,
      secureLevel: 5,
      correctCount: 10,
      totalQuestions: 12,
      strandScores: { Number: 86, Measures: 82, "Shape & Space": 76, "Handling Data": 78 },
      processScores: { Fluency: 86, Reasoning: 78 },
      missedTopics: ["Shape & Space: Polygon translation coordinates"],
    },
    {
      id: "asm-p7-3-base",
      pupilId: "pup-p7-3",
      type: "Baseline",
      date: "2026-09-19",
      ptmEquivalent: "PTM 11",
      scaledScore: 106,
      secureLevel: 5,
      correctCount: 9,
      totalQuestions: 12,
      strandScores: { Number: 86, Measures: 80, "Shape & Space": 78, "Handling Data": 66 },
      processScores: { Fluency: 88, Reasoning: 70 },
      missedTopics: ["Handling Data: Percentage share from bar chart", "Reasoning: Inverse mean"],
    },
    {
      id: "asm-p7-3-nov",
      pupilId: "pup-p7-3",
      type: "Monthly",
      date: "2026-11-23",
      ptmEquivalent: "PTM 11",
      scaledScore: 116,
      secureLevel: 5,
      correctCount: 11,
      totalQuestions: 12,
      strandScores: { Number: 94, Measures: 90, "Shape & Space": 88, "Handling Data": 86 },
      processScores: { Fluency: 94, Reasoning: 88 },
      missedTopics: ["Handling Data: Combined ratio & percentage share"],
    },
    {
      id: "asm-p7-4-base",
      pupilId: "pup-p7-4",
      type: "Baseline",
      date: "2026-09-19",
      ptmEquivalent: "PTM 11",
      scaledScore: 99,
      secureLevel: 5,
      correctCount: 8,
      totalQuestions: 12,
      strandScores: { Number: 78, Measures: 74, "Shape & Space": 58, "Handling Data": 60 },
      processScores: { Fluency: 80, Reasoning: 64 },
      missedTopics: ["Shape & Space: CW vs ACW 135° turn", "Handling Data: Mean vs Range"],
    },
    {
      id: "asm-p7-4-nov",
      pupilId: "pup-p7-4",
      type: "Monthly",
      date: "2026-11-23",
      ptmEquivalent: "PTM 11",
      scaledScore: 108,
      secureLevel: 5,
      correctCount: 10,
      totalQuestions: 12,
      strandScores: { Number: 86, Measures: 82, "Shape & Space": 74, "Handling Data": 78 },
      processScores: { Fluency: 86, Reasoning: 78 },
      missedTopics: ["Shape & Space: 225° anticlockwise compass turn"],
    },
    {
      id: "asm-p7-5-base",
      pupilId: "pup-p7-5",
      type: "Baseline",
      date: "2026-09-19",
      ptmEquivalent: "PTM 11",
      scaledScore: 103,
      secureLevel: 5,
      correctCount: 9,
      totalQuestions: 12,
      strandScores: { Number: 80, Measures: 78, "Shape & Space": 66, "Handling Data": 74 },
      processScores: { Fluency: 80, Reasoning: 70 },
      missedTopics: ["Shape & Space: Diagonal symmetry reflection", "Reasoning: Ratio sharing 5 : 3"],
    },
    {
      id: "asm-p7-5-nov",
      pupilId: "pup-p7-5",
      type: "Monthly",
      date: "2026-11-23",
      ptmEquivalent: "PTM 11",
      scaledScore: 111,
      secureLevel: 5,
      correctCount: 10,
      totalQuestions: 12,
      strandScores: { Number: 88, Measures: 84, "Shape & Space": 80, "Handling Data": 84 },
      processScores: { Fluency: 86, Reasoning: 84 },
      missedTopics: ["Reasoning: Multi-step percentage + voucher discount"],
    },
  ];

  // =========================================================================
  // RECENT TEACHER LOGS FOR ALL 4 GROUPS
  // =========================================================================
  const sessionLogs: SessionLogEntry[] = [
    // P4 Triangles logs
    {
      id: "log-p4-1",
      groupId: "grp-p4-triangles",
      date: "2026-11-17",
      sessionDay: "Tue",
      lessonTitle: "Building 3-Digit Numbers with Base-10",
      createdAt: "2026-11-17T09:50:00.000Z",
      pupilLogs: [
        {
          pupilId: "pup-p4-1",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Successfully built number with Base-10", "Showed working clearly"],
          note: "Neat H|T|O layout; ready to bridge 100 on number lines.",
        },
        {
          pupilId: "pup-p4-2",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Successfully built number with Base-10", "Self-corrected after prompt"],
          note: "Initially wrote 25 for 205; fixed immediately with arrow cards.",
        },
        {
          pupilId: "pup-p4-3",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Needed support grouping tens", "High focus throughout"],
          note: "Colour-coded H|T|O mat made a noticeable difference today.",
        },
        {
          pupilId: "pup-p4-4",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Confident explaining aloud", "Showed working clearly"],
          note: "Explained clearly why 206 needs a zero in the tens place.",
        },
        {
          pupilId: "pup-p4-5",
          attendance: "Present",
          effort: 2,
          understanding: 2,
          chips: ["Used counters accurately 1:1", "Reversed digits"],
          note: "Checked digit 3 with strip; traded 10 tens for 100 accurately.",
        },
      ],
    },
    {
      id: "log-p4-2",
      groupId: "grp-p4-triangles",
      date: "2026-11-21",
      sessionDay: "Fri",
      lessonTitle: "Quarter-Hour Analogue & Digital Clocks",
      createdAt: "2026-11-21T09:50:00.000Z",
      pupilLogs: [
        {
          pupilId: "pup-p4-1",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Showed working clearly", "High focus throughout"],
          note: "Matched all quarter-past and quarter-to cards independently.",
        },
        {
          pupilId: "pup-p4-2",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Self-corrected after prompt"],
          note: "Used the Past/To face accurately on 10:45.",
        },
        {
          pupilId: "pup-p4-3",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Needed scaffolding to set out", "High focus throughout"],
          note: "Secure on half-past and quarter-past; still consolidating quarter-to.",
        },
        {
          pupilId: "pup-p4-4",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Confident explaining aloud", "High focus throughout"],
          note: "Calculated 30-minute durations crossing the hour cleanly.",
        },
        {
          pupilId: "pup-p4-5",
          attendance: "Absent",
          effort: null,
          understanding: null,
          chips: [],
          note: "",
        },
      ],
    },

    // P5 Pentagons logs
    {
      id: "log-p5-1",
      groupId: "grp-p5-pentagons",
      date: "2026-11-18",
      sessionDay: "Tue",
      lessonTitle: "Mental Partitioning & Metric Conversion Sprint",
      createdAt: "2026-11-18T11:20:00.000Z",
      pupilLogs: [
        {
          pupilId: "pup-p5-1",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Showed working clearly", "High focus throughout"],
          note: "Calculated 50 ml step sizes cleanly once she paused to count gaps.",
        },
        {
          pupilId: "pup-p5-2",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Confident explaining aloud", "Self-corrected after prompt"],
          note: "Caught his own 1.4 l = 1400 ml conversion using the strip.",
        },
        {
          pupilId: "pup-p5-3",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["High focus throughout", "Showed working clearly"],
          note: "2-step checklist stopped him rushing past the final subtraction.",
        },
        {
          pupilId: "pup-p5-4",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Showed working clearly", "Hesitant without reassurance"],
          note: "Trusted mental complements to 1000 on 3 out of 4 items today!",
        },
        {
          pupilId: "pup-p5-5",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Confident explaining aloud", "High focus throughout"],
          note: "Solved the inverse fraction stretch and justified it clearly to the table.",
        },
      ],
    },
    {
      id: "log-p5-2",
      groupId: "grp-p5-pentagons",
      date: "2026-11-22",
      sessionDay: "Fri",
      lessonTitle: "Broken Ruler & Perimeter Reasoning",
      createdAt: "2026-11-22T11:20:00.000Z",
      pupilLogs: [
        {
          pupilId: "pup-p5-1",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Showed working clearly", "High focus throughout"],
          note: "Spot-on subtracting 4.0 cm offset and converting to mm.",
        },
        {
          pupilId: "pup-p5-2",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Confident explaining aloud", "Showed working clearly"],
          note: "Used count-on strategy from 3.5 cm to 16.0 cm rapidly.",
        },
        {
          pupilId: "pup-p5-3",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Clear number formation", "High focus throughout"],
          note: "Double-checked cm and mm units before holding up board.",
        },
        {
          pupilId: "pup-p5-4",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Showed working clearly", "High focus throughout"],
          note: "Huge confidence boost reading 0.5 cm steps independently.",
        },
        {
          pupilId: "pup-p5-5",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Confident explaining aloud", "Showed working clearly"],
          note: "Solved the reverse-perimeter challenge mentally in under a minute.",
        },
      ],
    },

    // P6 Hexagons logs
    {
      id: "log-p6-1",
      groupId: "grp-p6-hexagons",
      date: "2026-11-19",
      sessionDay: "Wed",
      lessonTitle: "FDP Equivalence on 100-Squares & Fraction Bars",
      createdAt: "2026-11-19T12:05:00.000Z",
      pupilLogs: [
        {
          pupilId: "pup-p6-1",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Showed working clearly", "High focus throughout"],
          note: "Converted 3/5 = 60% = 0.6 cleanly on the 100-square.",
        },
        {
          pupilId: "pup-p6-2",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Self-corrected after prompt", "High focus throughout"],
          note: "Visual shading finally clicked why 0.6 is greater than 0.45.",
        },
        {
          pupilId: "pup-p6-3",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Confident explaining aloud", "Showed working clearly"],
          note: "Calculated 20% and 25% of £120 using linked fraction division.",
        },
        {
          pupilId: "pup-p6-4",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Needed scaffolding to set out", "High focus throughout"],
          note: "Matched halves, quarters, and tenths accurately with FDP strip.",
        },
        {
          pupilId: "pup-p6-5",
          attendance: "Present",
          effort: 3,
          understanding: 2,
          chips: ["Showed working clearly"],
          note: "Explained 1/5 = 20% aloud to Tiernan with fraction bars.",
        },
      ],
    },

    // P7 Octagons logs
    {
      id: "log-p7-1",
      groupId: "grp-p7-octagons",
      date: "2026-11-20",
      sessionDay: "Fri",
      lessonTitle: "Post-Primary Transition: Coordinates, Compass & Inverse Mean",
      createdAt: "2026-11-20T14:20:00.000Z",
      pupilLogs: [
        {
          pupilId: "pup-p7-1",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Confident explaining aloud", "Showed working clearly", "High focus throughout"],
          note: "Deduced missing parallelogram vertex and midpoint (4,3) effortlessly.",
        },
        {
          pupilId: "pup-p7-2",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Showed working clearly", "Self-corrected after prompt"],
          note: "Zero (x, y) reversals today; sharp on 20-step bar chart interpolation.",
        },
        {
          pupilId: "pup-p7-3",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Confident explaining aloud", "High focus throughout"],
          note: "Computed 135/400 = 33.75% mentally and verified the inverse mean.",
        },
        {
          pupilId: "pup-p7-4",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Showed working clearly", "High focus throughout"],
          note: "Sketching the CW arrow loop eliminated compass turn slips completely.",
        },
        {
          pupilId: "pup-p7-5",
          attendance: "Present",
          effort: 3,
          understanding: 3,
          chips: ["Showed working clearly", "Confident explaining aloud"],
          note: "Used bar models cleanly for 5 : 3 ratio sharing and 5-class inverse mean.",
        },
      ],
    },
  ];

  // Attach a realistic prior archived week (W/C 7 Dec 2026) to each sample group
  // so teachers can immediately preview Prev Week, Read-Only Evidence View, and Print All Archived Weeks.
  const DEMO_ARCHIVE_TEACHER_NOTES: Record<string, string> = {
    "grp-p4-triangles":
      "Strong hands-on engagement with Base-10 rods and analogue clocks. Callum R. and Leo B. still needed concrete prompts when bridging 100 (96 + 7) — consolidate exchanging 10 ones for 1 ten in Monday's warm-up before moving on to quarter-to clock times.",
    "grp-p5-pentagons":
      "High mental arithmetic pace once pupils paused to calculate unmarked jug/scale step sizes. Fionn C. still skipped Step 2 on one worded problem — embed the 2-step underline checklist across next week's sessions and advance Cormac B. to inverse fraction challenges.",
    "grp-p6-hexagons":
      "Polydron nets and 100-square percentage grids boosted accuracy sharply. Tiernan W. and Dara O. still mixed up 0.6 vs 0.45 and double-counted 3D prism edges — consolidate tenths/hundredths shading before advancing to obtuse angle estimation.",
    "grp-p7-octagons":
      "All five pupils demonstrated KS3-ready reasoning on coordinates and 20-step bar charts. Conall H. eliminated (x, y) reversals; advance group next week to inverse mean algebra and diagonal mirror symmetry proofs.",
  };

  const enrichedGroups: SupportGroup[] = groups.map((g) => {
    const schedDays = SCHEDULE_DAYS[g.schedule];
    const groupSampleLogs = sessionLogs.filter((l) => l.groupId === g.id);
    const archivedLogs: SessionLogEntry[] = schedDays.slice(0, 2).map((day, idx) => {
      const sourceLog = groupSampleLogs[idx] ?? groupSampleLogs[0];
      const dayOffset = day === "Mon" ? 7 : day === "Tue" ? 8 : day === "Wed" ? 9 : day === "Thu" ? 10 : 11;
      const dateStr = `2026-12-${String(dayOffset).padStart(2, "0")}`;
      const lesson = g.weeklyLessons[day] ?? g.nextLesson;
      return {
        id: `log-arch-${g.id}-${day.toLowerCase()}`,
        groupId: g.id,
        date: dateStr,
        sessionDay: day,
        lessonTitle: lesson.title,
        teacherNotes:
          idx === 0
            ? DEMO_ARCHIVE_TEACHER_NOTES[g.id]
            : `Follow-up session built on Monday's concrete work. Most pupils showed steadier whiteboard working; review highlighted sticking points in next week's Session 1 warm-up.`,
        createdAt: `${dateStr}T14:30:00.000Z`,
        pupilLogs: sourceLog
          ? sourceLog.pupilLogs.map((pl) => ({ ...pl, chips: [...pl.chips] }))
          : g.pupils.map((p) => ({
              pupilId: p.id,
              attendance: "Present" as const,
              effort: 3 as const,
              understanding: 2 as const,
              chips: ["Showed working clearly"],
              note: "Engaged well with small-group manipulative prompts.",
            })),
      };
    });

    return {
      ...g,
      activeWeekCommencing: "2026-12-14",
      weeklyArchives: [
        {
          id: `wk-${g.id}-2026-12-07`,
          weekCommencing: "2026-12-07",
          weekLabel: "7 Dec 2026",
          archivedAt: "2026-12-11T15:15:00.000Z",
          archiveTrigger: "auto",
          currentFocus: g.currentFocus,
          schedule: g.schedule,
          timeSlot: g.timeSlot,
          pupilsSnapshot: g.pupils.map((p) => ({
            id: p.id,
            name: p.name,
            yearGroup: p.yearGroup,
          })),
          weeklyLessons: JSON.parse(JSON.stringify(g.weeklyLessons)),
          sessionLogs: archivedLogs,
        },
      ],
    };
  });

  return {
    version: 1,
    schoolName: "St Kieran's Primary School",
    termLabel: "Autumn Term 2026",
    teacherName: "Mrs. McAllister (Numeracy Support)",
    principalSummary:
      "Small-group numeracy intervention across Primary 4, 5, 6, and 7 at St Kieran's Primary School spans both targeted foundational support (P4 Triangles & P6 Hexagons, SAS 78–89) and underachieving / high-potential bridging groups (P5 Pentagons & P7 Octagons, SAS 92–106 targeting 108–116+). Across all 20 pupils, formal GL Assessment PTM baselines guided sequenced 4-strand lessons with pre-loaded interactive projector visuals, lifting mean 12-question adaptive check-in accuracy from 59% in September to 78% in November.",
    groups: enrichedGroups,
    assessments,
    sessionLogs,
  };
}
