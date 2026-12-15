import { HubState } from "../types";

export const EMPTY_HUB_STATE: HubState = {
  version: 1,
  schoolName: "St Kieran's Primary School",
  termLabel: "Autumn Term 2026",
  teacherName: "Ms. Gallagher",
  principalSummary: "",
  groups: [],
  assessments: [],
  sessionLogs: [],
};

export function createDemoHubState(): HubState {
  const p3Mon = {
    day: "Mon" as const,
    title: "Making 10 Anchors with Double Ten-Frames",
    status: "Repeat with Scaffolding" as const,
    statusReason:
      "Callum R. and Ethan B. struggled to bridge through 10 last week; Monday re-anchors pairs to 10 concretely beforeTuesday's bridging jumps.",
    niObjective:
      "CCEA KS1 Number: Recall number bonds to 10 and partition single-digit numbers to bridge through 10.",
    targetStrand: "Number" as const,
    recommendedTool: "ten-frames" as const,
    visualSummary: "Double Ten-Frames · 8 + 5 bridging through 10",
    visualConfig: {
      caption: "Model 8 + 5 by sliding 2 yellow counters into the top frame to complete 10 first.",
      tenFrames: { frameCount: 2 as const, redCount: 8, yellowCount: 5 },
    },
    focusReminder:
      "Keep red/yellow double ten-frames in front of Callum R. (digit check for 3 & 5) and Ethan B. Push Niamh K. and Caoimhe M. to explain the partition aloud.",
    warmUp:
      "5-min Flash & Make 10: Flash 6, 7, 8, and 9 on the projector ten-frame. Callum R. and Ethan B. show the missing partner on fingers; Caoimhe M. and Niamh K. write the full subtraction inverse on mini whiteboards.",
    handsOnActivity:
      "15-min Fill the Ten First: Pupils model 8 + 5 and 9 + 4 using double ten-frames, physically sliding counters from the second frame to complete 10 first before recording the two-step jump.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Everyone solves 8 + 4 (Ethan B. & Callum R. with frame; Caoimhe M. & Niamh K. solve 8 + 7 mentally and show their split) and holds boards up on 3-2-1.",
    pupilDifferentiation: [
      {
        pupilName: "Caoimhe M.",
        scaffold: "Move from ten-frame to cherry partition jotting (8 + 2 + 5) and verify with 10p/1p coins.",
        targetNumbers: "8 + 7, 7 + 6, 9 + 5",
        manipulative: "Mini whiteboard & UK 10p/1p coins",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Provide digit-strip reference for 3 & 5; physically fill top ten-frame with red counters first.",
        targetNumbers: "9 + 2, 8 + 3, 9 + 4",
        manipulative: "Double ten-frame mat & two-colour counters",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Explain commutative pairs aloud and generate two ways to partition the second addend.",
        targetNumbers: "7 + 8, 9 + 8, 6 + 9",
        manipulative: "Part-whole cherry jotting & coin cards",
      },
      {
        pupilName: "Ethan B.",
        scaffold: "Use step-by-step cue card ('Fill 10 -> Count extras') with teacher prompting first slide.",
        targetNumbers: "9 + 3, 8 + 4, 8 + 5",
        manipulative: "Double ten-frame mat & counters",
      },
    ],
    resourcesNeeded: [
      "Double ten-frame mats",
      "Red & yellow counters",
      "Mini whiteboards & digit-formation strip",
    ],
    updatedAt: "2026-11-24T15:10:00.000Z",
    updatedByAI: false,
  };

  const p3Tue = {
    day: "Tue" as const,
    title: "Bridging Through 10 on Number Lines & Ten-Frames",
    status: "Consolidate" as const,
    statusReason:
      "Builds directly on Monday's ten-frame anchor by linking physical counter slides to two-hop jumps on a 0–20 number line.",
    niObjective:
      "CCEA KS1 Number: Add within 20 by bridging through 10 using concrete frames and structured number lines.",
    targetStrand: "Number" as const,
    recommendedTool: "part-whole-number-line" as const,
    visualSummary: "0–20 Number Line & Cherry · Two-hop bridge 8 + 5",
    visualConfig: {
      caption: "Show 8 + 5 as two hops: +2 to land on 10, then +3 to reach 13.",
      partWhole: {
        viewMode: "cherry" as const,
        whole: 13,
        partA: 8,
        partB: 5,
        startVal: 8,
        jump1: 2,
        jump2: 3,
        maxRange: 20 as const,
      },
    },
    focusReminder:
      "Pair Callum R. with Caoimhe M. and Ethan B. with Niamh K. so every jump to 10 is narrated aloud before recording.",
    warmUp:
      "5-min Hop to 10: Teacher points to 7, 8, or 9 on the projector number line; Callum R. and Ethan B. call the hop to 10 while Caoimhe M. and Niamh K. name the hop to 20.",
    handsOnActivity:
      "15-min Two-Hop Number Line Bridge: Model 7 + 5 and 8 + 6 as a hop to 10 (+3 / +2) plus the leftover hop. Ethan B. and Callum R. keep counters beside their number line; Niamh K. and Caoimhe M. draw open jumps independently.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Pupils sketch a two-hop bridge for 9 + 6 (Callum R. & Ethan B. may solve 9 + 4) and circle the '10' landing point.",
    pupilDifferentiation: [
      {
        pupilName: "Caoimhe M.",
        scaffold: "Draw open number line hops independently without pre-marked ticks.",
        targetNumbers: "7 + 8, 6 + 7, 8 + 9",
        manipulative: "Open number line whiteboard",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Trace pre-marked 0–20 number line with finger; check formation of digits 3 and 5.",
        targetNumbers: "8 + 4, 9 + 3, 7 + 4",
        manipulative: "Numbered 0–20 track + ten-frame check",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Extend bridging to 2-digit numbers crossing 20 (e.g. 18 + 5).",
        targetNumbers: "18 + 5, 17 + 6, 19 + 4",
        manipulative: "Part-whole model & whiteboard",
      },
      {
        pupilName: "Ethan B.",
        scaffold: "Use colour-coded jump arcs (red to 10, yellow for remainder) matching desk counters.",
        targetNumbers: "8 + 5, 9 + 5, 7 + 5",
        manipulative: "Ten-frame alongside 0–20 track",
      },
    ],
    resourcesNeeded: [
      "Laminated 0–20 number lines",
      "Double ten-frames & counters",
      "Mini whiteboards & two-colour pens",
    ],
    updatedAt: "2026-11-24T15:10:00.000Z",
    updatedByAI: false,
  };

  const p3Wed = {
    day: "Wed" as const,
    title: "Making Totals with UK Coins (1p, 2p, 5p, 10p)",
    status: "Consolidate" as const,
    statusReason:
      "Applies Monday/Tuesday bridging fluency to Northern Ireland real-world UK coinage, targeting GL PTM Measures/Money gaps.",
    niObjective:
      "CCEA KS1 Number & Measures: Recognise and combine UK coins (1p, 2p, 5p, 10p, 20p) to pay exact amounts up to £1.",
    targetStrand: "Measures" as const,
    recommendedTool: "uk-money" as const,
    visualSummary: "UK Coins (£/p) · St Kieran's Tuck Shop 65p & £1 change",
    visualConfig: {
      caption: "Use UK coins to build 65p using the fewest coins and calculate change from £1.00.",
      ukMoney: {
        coins: [20, 20, 10, 10, 5],
        targetPence: 65,
        paidPence: 100,
        hideTotal: false,
        shopItemLabel: "Tuck Shop Snack",
      },
    },
    focusReminder:
      "Place physical UK coins on the 100-square for Callum R. and Ethan B. so coin values map directly to tens and ones.",
    warmUp:
      "5-min Coin Drop Listening: Drop 10p and 2p coins into a tin; pupils count silently and write the pence total (p) on whiteboards.",
    handsOnActivity:
      "15-min St Kieran's Tuck Shop: Pupils build exact prices using plastic UK coins. Callum R. & Ethan B. make 14p, 18p, and 25p; Caoimhe M. makes 46p & 64p; Niamh K. finds two ways to pay 78p and change from £1.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Draw coins to pay 27p (Callum R. & Ethan B.) or 65p using the fewest coins (Caoimhe M. & Niamh K.).",
    pupilDifferentiation: [
      {
        pupilName: "Caoimhe M.",
        scaffold: "Group 10p coins first then bridge across tens with 5p and 2p coins.",
        targetNumbers: "46p, 64p, 72p",
        manipulative: "UK plastic coins (10p, 5p, 2p, 1p)",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Place each 10p on the 100-square tens column and tap 1p coins 1:1.",
        targetNumbers: "14p, 18p, 23p",
        manipulative: "100-square mat + UK 10p/1p coins",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Calculate change from 50p and £1 using a number line count-on.",
        targetNumbers: "78p, 85p, £1 − 65p",
        manipulative: "UK coins including 20p & 50p",
      },
      {
        pupilName: "Ethan B.",
        scaffold: "Swap ten 1p coins for one 10p coin explicitly before counting the total.",
        targetNumbers: "15p, 19p, 26p",
        manipulative: "Ten-frame coin tray + 1p/10p coins",
      },
    ],
    resourcesNeeded: [
      "UK plastic coins (1p, 2p, 5p, 10p, 20p, 50p)",
      "100-square mats",
      "Price tag cards & mini whiteboards",
    ],
    updatedAt: "2026-11-24T15:10:00.000Z",
    updatedByAI: false,
  };

  const p3Thu = {
    day: "Thu" as const,
    title: "Subtracting Back Through 10 with Counters & Ten-Frames",
    status: "Consolidate" as const,
    statusReason:
      "Extends bridging to inverse subtraction (e.g., 13 − 5) while reinforcing number bonds to 10.",
    niObjective:
      "CCEA KS1 Number: Subtract within 20 by partitioning to reach 10 first and checking with addition.",
    targetStrand: "Number" as const,
    recommendedTool: "ten-frames" as const,
    visualSummary: "Double Ten-Frames · Subtracting back from 13 to 10",
    visualConfig: {
      caption: "Start with 13 counters: remove 3 extras first to land cleanly on 10, then remove 2 more.",
      tenFrames: { frameCount: 2 as const, redCount: 10, yellowCount: 3 },
    },
    focusReminder:
      "Ensure Ethan B. and Callum R. remove the 'extras past 10' first before dipping into the full ten-frame.",
    warmUp:
      "5-min Back to 10 Snap: Show 14, 16, 13 on double ten-frames; pupils swipe away the ones to land cleanly on 10.",
    handsOnActivity:
      "15-min Clear the Extras First: Pupils solve 13 − 5, 14 − 6, and 15 − 7 by taking away to 10 first, then subtracting the remaining ones. Caoimhe M. and Niamh K. record the inverse addition check.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Solve 12 − 5 (Callum R. & Ethan B. with counters) or 15 − 8 with an addition check (Caoimhe M. & Niamh K.).",
    pupilDifferentiation: [
      {
        pupilName: "Caoimhe M.",
        scaffold: "Write the two-step subtraction and check using the inverse addition fact.",
        targetNumbers: "14 − 6, 15 − 8, 16 − 9",
        manipulative: "Mini whiteboard cherry split",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Physically pull off counters past 10 into a tray, say 'Now I have 10', then remove the rest.",
        targetNumbers: "12 − 4, 13 − 4, 12 − 5",
        manipulative: "Double ten-frames & red counters",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Solve missing-subtrahend puzzles (e.g. 15 − ___ = 8) and explain strategy.",
        targetNumbers: "15 − ? = 8, 17 − ? = 9, 23 − 6",
        manipulative: "Open number line jotting",
      },
      {
        pupilName: "Ethan B.",
        scaffold: "Use a visual 'Stop at 10' card between the two ten-frames to pace each step.",
        targetNumbers: "13 − 5, 14 − 5, 12 − 4",
        manipulative: "Double ten-frames & 'Stop at 10' cue card",
      },
    ],
    resourcesNeeded: [
      "Double ten-frames & counters",
      "'Stop at 10' cue cards",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-24T15:10:00.000Z",
    updatedByAI: false,
  };

  const p3Fri = {
    day: "Fri" as const,
    title: "Weekly Fluency Transfer: Bridging & UK Coin Word Puzzles",
    status: "Advance" as const,
    statusReason:
      "End-of-week synthesis combining bridging through 10 with short UK coin word problems to check retention across all 4 pupils.",
    niObjective:
      "CCEA KS1 Processes in Mathematics: Choose and explain an appropriate mental or concrete strategy for simple addition/subtraction money stories.",
    targetStrand: "Number" as const,
    recommendedTool: "part-whole-number-line" as const,
    visualSummary: "Bar Model & Number Line · 15p − 7p market story",
    visualConfig: {
      caption: "Model 15p − 7p on the Bar Model and hop back −5 to 10, then −2 to 8p.",
      partWhole: {
        viewMode: "bar-model" as const,
        whole: 15,
        partA: 7,
        partB: 8,
        startVal: 15,
        jump1: -5,
        jump2: -2,
        maxRange: 20 as const,
      },
    },
    focusReminder:
      "Celebrate weekly wins; observe whether Ethan B. and Callum R. independently choose a ten-frame or number line without prompt.",
    warmUp:
      "5-min Friday Mix-Up: 6 quick-fire whiteboard checks mixing bonds to 10, +10 on a 100-square, and coin values.",
    handsOnActivity:
      "15-min Two-Step Story Cards: Pupils solve short Belfast market stall stories (e.g. an apple costs 8p and a banana costs 6p). Pupils choose their own manipulative and justify their answer to the group.",
    showMeCheck:
      "5-min Mastery Show-Me: 'I had 15p and spent 7p on a sticker. How much is left?' Hold up boards showing both working and the 'p' unit.",
    pupilDifferentiation: [
      {
        pupilName: "Caoimhe M.",
        scaffold: "Solve two-item totals and calculate change from 20p or 50p.",
        targetNumbers: "8p + 7p, 20p − 14p, 50p − 36p",
        manipulative: "Part-whole diagram & play coins",
      },
      {
        pupilName: "Callum R.",
        scaffold: "Read story aloud together, highlight the numbers, and act it out with 1p/10p coins on ten-frame.",
        targetNumbers: "8p + 4p, 12p − 5p, 9p + 3p",
        manipulative: "Ten-frame + UK 1p & 10p coins",
      },
      {
        pupilName: "Niamh K.",
        scaffold: "Create a coin word problem of her own for Caoimhe M. to solve and verify the answer.",
        targetNumbers: "Totals up to 95p & change from £1",
        manipulative: "Mini whiteboard & coin set",
      },
      {
        pupilName: "Ethan B.",
        scaffold: "Prompt him to pick his preferred tool (ten-frame or number line) and explain his first jump to 10.",
        targetNumbers: "9p + 5p, 13p − 5p, 8p + 6p",
        manipulative: "Pupil-chosen ten-frame or 0–20 track",
      },
    ],
    resourcesNeeded: [
      "Laminated money story cards",
      "UK plastic coins",
      "Ten-frames, 0–20 tracks & whiteboards",
    ],
    updatedAt: "2026-11-24T15:10:00.000Z",
    updatedByAI: false,
  };

  const p4Mon = {
    day: "Mon" as const,
    title: "Exchanging 1 Ten for 10 Ones on Place Value Mats",
    status: "Consolidate" as const,
    statusReason:
      "Group averaged 2.3 Understanding with strong Base-10 setup; Monday consolidates physical exchange before moving to 3-digit numbers.",
    niObjective:
      "CCEA KS1 Number: Understand place value in 3-digit numbers and exchange 1 ten for 10 ones in subtraction.",
    targetStrand: "Number" as const,
    recommendedTool: "base-10" as const,
    visualSummary: "Base-10 Mat · Build 143 & exchange 1 ten → 10 ones",
    visualConfig: {
      caption: "Exchange 1 ten-rod into 10 unit cubes before subtracting 28 from 143.",
      base10: { hundreds: 1, tens: 4, ones: 3 },
    },
    focusReminder:
      "Model the exchange aloud for Ollie T. and Rory G. before independent whiteboards. Challenge Saoirse W. and Aoife D. to predict when an exchange is NOT needed.",
    warmUp:
      "5-min Build It Quick: Call out 3-digit numbers (142, 207, 135). Pupils stamp Base-10 rods/cubes on desk mats and show the value of the underlined digit.",
    handsOnActivity:
      "15-min Bank the Ten Exchange: Use Base-10 place value mats to solve 52 − 17 and 143 − 28. Pupils physically swap 1 ten-rod for 10 unit cubes before taking away, narrating each step with their partner.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Display 63 − 25 on the projector. Pupils draw a quick H|T|O jotting showing the exchange and circle the final answer.",
    pupilDifferentiation: [
      {
        pupilName: "Aoife D.",
        scaffold: "Link physical Base-10 swap directly to neat column jotting with crossing-out notation.",
        targetNumbers: "63 − 25, 143 − 28, 162 − 37",
        manipulative: "Base-10 blocks + H|T|O column grid",
      },
      {
        pupilName: "Ollie T.",
        scaffold: "Check 'Do I have enough ones?' aloud before every subtraction to prevent flipping digits (e.g. 8 − 2).",
        targetNumbers: "42 − 17, 53 − 18, 61 − 24",
        manipulative: "Base-10 rods/cubes + 'Check Ones First' prompt",
      },
      {
        pupilName: "Saoirse W.",
        scaffold: "Sort 4 subtractions into 'Exchange Needed' vs 'No Exchange' and solve a 3-digit double-check.",
        targetNumbers: "254 − 128, 341 − 116, 205 − 42",
        manipulative: "Abstract H|T|O jotting + Base-10 verify",
      },
      {
        pupilName: "Rory G.",
        scaffold: "Use colour-coded T|O mat and swap 1 ten-rod for a pre-counted cup of 10 cubes with partner check.",
        targetNumbers: "34 − 16, 42 − 15, 51 − 17",
        manipulative: "Colour-coded T|O mat + Base-10 set",
      },
    ],
    resourcesNeeded: [
      "Base-10 (Dienes) flats, rods & cubes",
      "Laminated H|T|O place value mats",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-23T14:30:00.000Z",
    updatedByAI: false,
  };

  const p4Tue = {
    day: "Tue" as const,
    title: "3-Digit Zero Placeholders & 10 More / 10 Less Jumps",
    status: "Consolidate" as const,
    statusReason:
      "Targets Ollie T.'s pause on zero placeholders (205) and builds mental 10/100 jumps across boundaries.",
    niObjective:
      "CCEA KS1 Number: Read, write and partition 3-digit numbers including zero as a placeholder; add/subtract 10 and 100 mentally.",
    targetStrand: "Number" as const,
    recommendedTool: "base-10" as const,
    visualSummary: "Base-10 Mat · 206 zero placeholder & +10 jumps",
    visualConfig: {
      caption: "2 hundreds, 0 tens, 6 ones = 206. Discuss why the zero holds the empty tens place.",
      base10: { hundreds: 2, tens: 0, ones: 6 },
    },
    focusReminder:
      "Highlight empty tens columns explicitly for Ollie T. and Rory G. using physical Base-10 flats and unit cubes.",
    warmUp:
      "5-min Mystery 3-Digit Build: Projector displays 2 flats and 6 cubes; pupils write 206 on whiteboards and explain why 26 is wrong.",
    handsOnActivity:
      "15-min Zero-Hero & Boundary Jumps: Build 205, 308, and 194 with Base-10; then add 10 and subtract 10, watching when 10 tens exchange into a hundred-flat.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Write 10 more than 196 and 10 less than 204, underlining the digit that changed.",
    pupilDifferentiation: [
      {
        pupilName: "Aoife D.",
        scaffold: "Record expanded form (200 + 0 + 7) alongside Base-10 model.",
        targetNumbers: "207 + 10, 304 − 10, 195 + 10",
        manipulative: "H|T|O mat & place value arrow cards",
      },
      {
        pupilName: "Ollie T.",
        scaffold: "Place a large '0' card in any empty tens column before reading the number aloud.",
        targetNumbers: "105, 208, 302, 205 − 10",
        manipulative: "Base-10 + place value zero placeholder card",
      },
      {
        pupilName: "Saoirse W.",
        scaffold: "Tackle crossing-hundred jumps (+20, −30 across 200 and 300).",
        targetNumbers: "194 + 20, 312 − 30, 405 − 15",
        manipulative: "Open number line jotting",
      },
      {
        pupilName: "Rory G.",
        scaffold: "Use arrow cards stacked together to verify 100s, 10s, and 1s when a column is empty.",
        targetNumbers: "104, 109, 203, 190 + 10",
        manipulative: "Place value arrow cards + Base-10",
      },
    ],
    resourcesNeeded: [
      "Base-10 flats, rods & cubes",
      "Place value arrow cards",
      "Mini whiteboards",
    ],
    updatedAt: "2026-11-23T14:30:00.000Z",
    updatedByAI: false,
  };

  const p4Thu = {
    day: "Thu" as const,
    title: "Quarter-Past, Quarter-To & 5-Minute Time Intervals",
    status: "Consolidate" as const,
    statusReason:
      "Addresses Measures priority gap for Rory G. (48%) and Ollie T. (62%) while stretching Saoirse W. on 5-minute intervals.",
    niObjective:
      "CCEA KS1 Measures: Read analogue and digital clocks to quarter-past, quarter-to, and 5-minute intervals; calculate simple durations.",
    targetStrand: "Measures" as const,
    recommendedTool: "clock" as const,
    visualSummary: "Analogue & Digital Clock · 10:45 (+15 min break)",
    visualConfig: {
      caption: "Set the clock to quarter to 11 (10:45) and step forward 15 minutes to find when break ends.",
      clock: {
        hours: 10,
        minutes: 45,
        stepMode: 5 as const,
        showDigital: true,
        showPastTo: true,
        elapsedPrompt: "Break starts at 10:45 and lasts 15 minutes. What time does it end?",
      },
    },
    focusReminder:
      "Use geared teaching clocks alongside a 0–60 minute number line on the projector so pupils see 15 minutes as one quarter-turn.",
    warmUp:
      "5-min Count in 5s Around the Clock: Tap around a 60-minute number line in 5s; link 15, 30, 45, and 60 to quarter-turns.",
    handsOnActivity:
      "15-min Bus Timetable Clocks: Set geared clocks to school-day times (09:15, 10:45, 11:20). Rory G. & Ollie T. match analogue to digital quarter-hours; Aoife D. & Saoirse W. calculate 25-minute and 35-minute durations on a time line.",
    showMeCheck:
      "5-min Whiteboard Show-Me: 'Break starts at 10:45 and lasts 15 minutes. What time does it end?' Pupils write the digital time and show their jump.",
    pupilDifferentiation: [
      {
        pupilName: "Aoife D.",
        scaffold: "Match quarter-to times to the approaching hour carefully (e.g. 2:45 = quarter to 3).",
        targetNumbers: "2:45, 4:15, +20 min from 10:35",
        manipulative: "Geared analogue clock & time number line",
      },
      {
        pupilName: "Ollie T.",
        scaffold: "Use colour-coded 'past' (right) and 'to' (left) clock overlay to distinguish quarter past vs quarter to.",
        targetNumbers: "9:15, 9:45, 11:15, 11:45",
        manipulative: "Two-tone quarter-hour teaching clock",
      },
      {
        pupilName: "Saoirse W.",
        scaffold: "Calculate multi-jump durations crossing the hour (e.g. 10:40 to 11:15).",
        targetNumbers: "10:40 -> 11:15, 1:50 + 35 mins",
        manipulative: "Empty time number line on whiteboard",
      },
      {
        pupilName: "Rory G.",
        scaffold: "Start with o'clock, half-past, and quarter-past matches before introducing quarter-to with partner support.",
        targetNumbers: "9:00, 9:30, 9:15, 10:45",
        manipulative: "Geared student clock + matching digital cards",
      },
    ],
    resourcesNeeded: [
      "Geared student analogue clocks",
      "Digital/analogue time matching cards",
      "Mini whiteboards",
    ],
    updatedAt: "2026-11-23T14:30:00.000Z",
    updatedByAI: false,
  };

  const p4Fri = {
    day: "Fri" as const,
    title: "Applied Place Value & Time Word Problem Reasoning",
    status: "Advance" as const,
    statusReason:
      "Friday integrates the week's Base-10 subtraction exchange and Measures time skills into short PTM-style reasoning checks.",
    niObjective:
      "CCEA KS1 Processes: Select a concrete or visual representation to solve one- and two-step Number and Measures problems.",
    targetStrand: "Number" as const,
    recommendedTool: "base-10" as const,
    visualSummary: "Base-10 Mat · 74 − 29 subtraction exchange",
    visualConfig: {
      caption: "Build 74 on the mat, exchange 1 ten for 10 ones, and subtract 29.",
      base10: { hundreds: 0, tens: 7, ones: 4 },
    },
    focusReminder:
      "Check if Ollie T. and Rory G. self-check exchanges independently; let Aoife D. and Saoirse W. model a 'spot the mistake' problem.",
    warmUp:
      "5-min Spot the Teacher's Mistake: Projector shows 52 − 18 = 46 (digits flipped). Pupils hold up corrections and explain why.",
    handsOnActivity:
      "15-min Friday Reasoning Stations: Pairs solve 3 short Northern Ireland school-trip problems mixing 3-digit ticket counts (145 − 28) and bus arrival times (+25 mins from 10:45).",
    showMeCheck:
      "5-min Whiteboard Show-Me: Solve 74 − 29 showing the exchange step clearly, then write 15 minutes after 1:45.",
    pupilDifferentiation: [
      {
        pupilName: "Aoife D.",
        scaffold: "Solve both steps independently and verify subtraction using inverse addition.",
        targetNumbers: "145 − 28, 74 − 29, 1:45 + 25m",
        manipulative: "H|T|O whiteboard grid",
      },
      {
        pupilName: "Ollie T.",
        scaffold: "Verbalise the 'enough ones?' rule and use Base-10 for the first subtraction before jotting the second.",
        targetNumbers: "54 − 18, 74 − 29, 1:45 + 15m",
        manipulative: "Base-10 mat & geared clock",
      },
      {
        pupilName: "Saoirse W.",
        scaffold: "Tackle a two-step problem (185 − 47, then add 25) and explain working to the group.",
        targetNumbers: "185 − 47 + 25, 2:35 + 40m",
        manipulative: "Part-whole bar sketch on whiteboard",
      },
      {
        pupilName: "Rory G.",
        scaffold: "Highlight key words in the word problem first and pair with Aoife D. to check exchange set-out.",
        targetNumbers: "43 − 17, 62 − 25, 1:45 + 15m",
        manipulative: "Base-10 blocks + laminated T|O template",
      },
    ],
    resourcesNeeded: [
      "Base-10 sets & H|T|O mats",
      "Geared clocks",
      "Friday reasoning prompt cards & whiteboards",
    ],
    updatedAt: "2026-11-23T14:30:00.000Z",
    updatedByAI: false,
  };

  const p5Mon = {
    day: "Mon" as const,
    title: "Part-Whole Reasoning with Metric Measures (ml / l & g / kg)",
    status: "Advance" as const,
    statusReason:
      "All four pupils scored 3/3 Understanding in last session; Monday opens the 3x/week cycle with two-step ml/l and g/kg conversions.",
    niObjective:
      "CCEA KS2 Measures & Processes: Convert between standard metric units (cm/m, g/kg, ml/l) and solve two-step problems using part-whole representations.",
    targetStrand: "Measures" as const,
    recommendedTool: "jug-scales" as const,
    visualSummary: "Measuring Jug (1 l) · 650 ml squash & complement to 1 l",
    visualConfig: {
      caption: "A 1-litre jug holds 650 ml of orange squash. Read the unmarked 50 ml marks and find how much more fills 1 litre.",
      jugScales: {
        mode: "jug" as const,
        capacityMax: 1000 as const,
        value: 650,
        step: 50,
        hideReading: false,
      },
    },
    focusReminder:
      "Build a quick 3-minute retrieval warm-up for the 3x/week schedule. Remind Fionn C. to underline units (ml vs l) and let Erin L. lead the first cherry diagram.",
    warmUp:
      "5-min Metric Match Retrieval: Rapid whiteboard conversions (1.5 m = ___ cm, 250 ml + ___ ml = 1 l, 1 kg − 350 g = ___ g).",
    handsOnActivity:
      "15-min Cherry Diagram Measure Challenges: Using the projector Part-Whole model and number line jumps, pupils solve school fair problems involving 1 litre jugs, 500 g flour bags, and 2 m bunting lengths.",
    showMeCheck:
      "5-min Whiteboard Show-Me: A 1 litre jug holds 650 ml of orange squash. Sketch a part-whole diagram showing how much more squash fills the jug.",
    pupilDifferentiation: [
      {
        pupilName: "Grace H.",
        scaffold: "Read unmarked 50 ml / 100 ml scale intervals on jug cards before entering values into the part-whole model.",
        targetNumbers: "1 l − 650 ml, 1 l − 350 ml, 250 ml × 3",
        manipulative: "Measuring jug scale cards & part-whole diagram",
      },
      {
        pupilName: "Jude P.",
        scaffold: "Use a cm/m conversion strip (100 cm = 1 m) to prevent decimal shifts when converting lengths.",
        targetNumbers: "1.4 m = 140 cm, 2 m − 135 cm, 1 kg − 450 g",
        manipulative: "Metre-to-cm conversion strip & number line",
      },
      {
        pupilName: "Fionn C.",
        scaffold: "Underline the unit in both steps of each word problem before calculating; solve a two-step capacity challenge.",
        targetNumbers: "2 l − (650 ml + 475 ml), 1.5 kg − 680 g",
        manipulative: "Part-whole bar model on whiteboard",
      },
      {
        pupilName: "Erin L.",
        scaffold: "Lead the group cherry model on the board; keep a 1000-complement prompt card (e.g. 650 + 350) to hand.",
        targetNumbers: "1000 ml − 650 ml, 1000 g − 400 g, 500 g + 250 g",
        manipulative: "Part-whole cherry template & 100-square",
      },
    ],
    resourcesNeeded: [
      "Mini whiteboards & pens",
      "Measuring jug scale cards (ml / l)",
      "Metric conversion strips (cm/m, g/kg, ml/l)",
    ],
    updatedAt: "2026-11-22T15:00:00.000Z",
    updatedByAI: false,
  };

  const p5Wed = {
    day: "Wed" as const,
    title: "Reading Unmarked Metric Scales & Multi-Step £ / p Change",
    status: "Consolidate" as const,
    statusReason:
      "Bridges the Mon–Wed gap with targeted unmarked-scale reading for Grace H. and metric/money two-step reasoning for Fionn C. and Jude P.",
    niObjective:
      "CCEA KS2 Measures & Number: Read scales with unmarked divisions (g, ml, cm) and calculate change from £5 and £10.",
    targetStrand: "Measures" as const,
    recommendedTool: "jug-scales" as const,
    visualSummary: "Weighing Scales (1 kg) · Unmarked 50 g mystery reading",
    visualConfig: {
      caption: "Count the intervals between labelled marks on the 1 kg kitchen scale to uncover the mystery mass in grams.",
      jugScales: {
        mode: "scales" as const,
        capacityMax: 1000 as const,
        value: 750,
        step: 50,
        hideReading: true,
      },
    },
    focusReminder:
      "Model 'count the gaps, divide the interval' explicitly for Grace H. and Erin L. before independent scale reading.",
    warmUp:
      "5-min Find the Step Size: Projector number line from 0 to 500 with 5 equal jumps — pupils find each mark (100, 200...) and then try 0 to 200 in 4 jumps (50s).",
    handsOnActivity:
      "15-min Bake-Sale Measure & Money Trail: Pupils read mass on unmarked kitchen scale cards (g), combine ingredients, and calculate £5 change on an open number line.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Flour costs £1.45 and butter costs £1.80. Show number-line hops to find the change from £5.00.",
    pupilDifferentiation: [
      {
        pupilName: "Grace H.",
        scaffold: "Count the intervals between labelled marks aloud (e.g. 4 gaps between 0 and 200 = 50 ml each).",
        targetNumbers: "0–500 ml (50 ml steps), £5 − £3.25",
        manipulative: "Zoomed scale cards + number line",
      },
      {
        pupilName: "Jude P.",
        scaffold: "Convert £ and p to pence cleanly when bridging across £1 boundaries on the number line.",
        targetNumbers: "1.75 m + 45 cm, £5 − £2.65",
        manipulative: "Open number line & play UK notes/coins",
      },
      {
        pupilName: "Fionn C.",
        scaffold: "Write a 2-step checklist (Step 1: Total cost, Step 2: Change from £10) to slow down reading.",
        targetNumbers: "3 items from £10 (£1.45 + £1.80 + £2.35)",
        manipulative: "Structured 2-step whiteboard frame",
      },
      {
        pupilName: "Erin L.",
        scaffold: "Bridge to the next pound first (+20p to £2, then +£3 to £5) using colour-coded number line arcs.",
        targetNumbers: "£5 − £1.80, £5 − £3.25, 250 ml steps",
        manipulative: "Open number line & £1/10p visual aid",
      },
    ],
    resourcesNeeded: [
      "Unmarked scale cards (g / ml)",
      "Play UK £5 notes & coins",
      "Mini whiteboards & two-colour pens",
    ],
    updatedAt: "2026-11-22T15:00:00.000Z",
    updatedByAI: false,
  };

  const p5Fri = {
    day: "Fri" as const,
    title: "Handling Data Bar Charts & Metric Comparison Reasoning",
    status: "Advance" as const,
    statusReason:
      "Consolidates Erin L.'s Handling Data progress while stretching all four P5 pupils to interpret scaled bar charts (steps of 5 and 10) with reasoning questions.",
    niObjective:
      "CCEA KS2 Handling Data & Processes: Interpret bar charts with scaled axes (2, 5, 10) to calculate totals and 'how many more/fewer' differences.",
    targetStrand: "Handling Data" as const,
    recommendedTool: "data-visualizer" as const,
    visualSummary: "Scaled Bar Chart (step 10) · St Kieran's Eco-Club Recycling kg",
    visualConfig: {
      caption: "Drag the horizontal ruler guide line across the bars (y-axis in 10s) to compare P3, P4, P5, and P6 recycling totals.",
      dataVisualizer: {
        chartType: "bar" as const,
        title: "St Kieran's Eco-Club Recycling (kg)",
        yAxisLabel: "Mass (kg)",
        axisStep: 10 as const,
        guideValue: 48,
        pictogramKey: 10 as const,
        pictogramSymbol: "leaf" as const,
        categories: [
          { label: "P3", value: 35, color: "#0D9488" },
          { label: "P4", value: 48, color: "#2563EB" },
          { label: "P5", value: 65, color: "#D97706" },
          { label: "P6", value: 55, color: "#7C3AED" },
        ],
      },
    },
    focusReminder:
      "Connect scaled bar-chart axes back to Wednesday's unmarked scale strategy; ask Jude P. and Grace H. to justify difference calculations.",
    warmUp:
      "5-min Scaled Axis Rapid Read: Read halfway marks on axes going up in 10s and 20s (e.g., halfway between 30 and 40 = 35).",
    handsOnActivity:
      "15-min St Kieran's Eco-Club Data Challenge: Pairs analyse a bar chart of rainfall (ml) and recycling mass (kg) across 4 classes, answering 'how many more', 'total of two classes', and 'difference from target' questions.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Class P5 collected 65 kg and P4 collected 48 kg. Show the difference using a number line or column check.",
    pupilDifferentiation: [
      {
        pupilName: "Grace H.",
        scaffold: "Check halfway marks on the 10-step y-axis explicitly before calculating bar totals.",
        targetNumbers: "Axis in 10s (35, 65, 45), 65 − 48",
        manipulative: "Ruler guide on bar chart + whiteboard",
      },
      {
        pupilName: "Jude P.",
        scaffold: "Convert total bar values from cm to m or g to kg on the final reasoning question.",
        targetNumbers: "45 cm + 75 cm = 1.2 m, 65 − 48",
        manipulative: "Conversion strip + bar chart sheet",
      },
      {
        pupilName: "Fionn C.",
        scaffold: "Solve a two-step comparison ('How much more did P5 & P6 collect combined than P4?') showing both steps.",
        targetNumbers: "(65 + 55) − 48, rainfall difference in ml",
        manipulative: "Part-whole comparison bar on whiteboard",
      },
      {
        pupilName: "Erin L.",
        scaffold: "Trace across from bar top to y-axis with a ruler and write each bar's value on top before answering questions.",
        targetNumbers: "Axis in 5s & 10s, 65 − 48 via count-on",
        manipulative: "Ruler, 100-square & bar chart card",
      },
    ],
    resourcesNeeded: [
      "Eco-Club scaled bar chart cards",
      "Rulers & 100-squares",
      "Mini whiteboards & pens",
    ],
    updatedAt: "2026-11-22T15:00:00.000Z",
    updatedByAI: false,
  };

  return {
    version: 1,
    schoolName: "St Kieran's Primary School",
    termLabel: "Autumn Term 2026",
    teacherName: "Mrs. McAllister (Numeracy Support)",
    principalSummary:
      "Small-group numeracy support across P3, P4, and P5 at St Kieran's Primary School has focused on concrete-to-abstract transitions using Ten-Frames, Base-10 Dienes blocks, and 100-squares. Across all 12 pupils, formal GL Assessment PTM baselines (mean SAS 86.2) guided targeted weekly intervention sequences, and mean 12-question adaptive check-in accuracy rose from 54% at September Baseline to 72% in November. Priority focus for Spring Term remains bridging through 10 in P3 and multi-step metric measures reasoning in P5.",
    groups: [
      {
        id: "grp-p3",
        name: "P3 Number Builders",
        schedule: "5x",
        timeSlot: "09:15 – 09:40",
        currentFocus: "Bridging through 10 & UK Coins up to £1",
        pupils: [
          {
            id: "pup-p3-1",
            name: "Caoimhe M.",
            yearGroup: "P3",
            profileNote:
              "Confident counting on with ten-frames. Practise quick recall of pairs that make 10 at home using 1p and 2p coins.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 88,
              stanine: 4,
              weakStrands: ["Number — Mental Calculation", "Number — Money (£/p)"],
              notes: "Accurate counting 1:1; slowed on timed mental bonds across 10 and coin totals past 50p.",
              recordedDate: "2026-09-10",
            },
            currentSnapshot: {
              narrative:
                "Caoimhe M. started Autumn 2026 with a GL Assessment PTM 7 SAS of 88 (Stanine 4), showing solid 1:1 counting but slower mental recall across 10. Her 12-question adaptive check-ins rose steadily from 50% (6/12) in September to 75% (9/12) in November, with Number reaching 80%. Classroom logs confirm high focus and clear whiteboard working, signalling she is ready to transition from ten-frames to open mental partitions.",
              currentStrength: "Ready to move from 10-frame to abstract; 80% mastery in Number.",
              keyStickingPoint: "Mental speed on mixed coin totals past 50p and Handling Data (67%).",
              nextSessionFocus: "Bridge through 10 using cherry partition jottings and UK 10p/2p coin extensions.",
              updatedAt: "2026-11-24T15:10:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p3-2",
            name: "Callum R.",
            yearGroup: "P3",
            profileNote:
              "Making steady progress with 1:1 counting. Needs gentle reminders to check digit direction for 3 and 5 on mini whiteboards.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 80,
              stanine: 2,
              weakStrands: ["Number — Addition & Subtraction", "Processes — Mathematical Reasoning"],
              notes: "Relies on counting all from 1; occasional reversals of digits 3 and 5 under pressure.",
              recordedDate: "2026-09-10",
            },
            currentSnapshot: {
              narrative:
                "Callum R. recorded an Autumn 2026 GL Assessment PTM 7 SAS of 80 (Stanine 2), flagging priority gaps in addition/subtraction strategies and reasoning. His 12-question check-in accuracy improved from 42% (5/12) to 58% (7/12), though Number (55%) and Handling Data (48%) remain developing. Teacher logs show he counts accurately 1:1 with support but still reverts to counting all when bridging 10 and occasionally reverses 3 and 5.",
              currentStrength: "Used counters accurately 1:1 and self-corrects happily after prompting.",
              keyStickingPoint: "Struggled to bridge through 10 (counts all from 1) and reversed digits 3 & 5.",
              nextSessionFocus: "Keep double ten-frame mats and a digit strip on his desk for 8 + 4 and 9 + 3.",
              updatedAt: "2026-11-24T15:10:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p3-3",
            name: "Niamh K.",
            yearGroup: "P3",
            profileNote:
              "Very articulate explaining strategies aloud. Ready to extend coin totals past 50p up to £1.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 92,
              stanine: 4,
              weakStrands: ["Number — Money (£/p)", "Measures — Metric Units (cm/m/g/kg/ml/l)"],
              notes: "Strong verbal reasoning; missed multi-coin total items on formal PTM.",
              recordedDate: "2026-09-10",
            },
            currentSnapshot: {
              narrative:
                "Niamh K. began with a GL Assessment PTM 7 SAS of 92 (Stanine 4) and has progressed rapidly to 83% accuracy (10/12) on November's check-in, securing 75%+ across all four CCEA strands. She consistently scores 3/3 for Effort and Understanding in teacher logs and explains commutative strategies clearly aloud. She benefits most from extension challenges involving change from £1 and bridging past 20.",
              currentStrength: "Confident explaining aloud; all four CCEA strands now Secure (75%+).",
              keyStickingPoint: "Sustaining precision when combining mixed coins up to £1.",
              nextSessionFocus: "Extend with bridging past 20 (18 + 5) and finding change from 50p and £1.",
              updatedAt: "2026-11-24T15:10:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p3-4",
            name: "Ethan B.",
            yearGroup: "P3",
            profileNote:
              "Benefiting greatly from double ten-frames when adding across 10 (e.g., 8 + 5). Keep concrete counters nearby.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 82,
              stanine: 3,
              weakStrands: ["Number — Addition & Subtraction", "Number — Place Value"],
              notes: "Needs concrete visual cues to partition across 10; hesitant without teacher reassurance.",
              recordedDate: "2026-09-10",
            },
            currentSnapshot: {
              narrative:
                "Ethan B. scored SAS 82 (Stanine 3) on the Autumn 2026 GL Assessment PTM 7, with Number addition/subtraction and place value identified as priorities. His adaptive check-in accuracy rose from 42% (5/12) to 58% (7/12), though Number remains a Priority Gap at 48%. Recent teacher logs highlight that he settles well with counters but needs a clear visual step-by-step cue to fill the first ten-frame before counting extras.",
              currentStrength: "Uses counters accurately 1:1 once settled into the routine.",
              keyStickingPoint: "Struggled to bridge through 10 (48% Number) and hesitant without reassurance.",
              nextSessionFocus: "Provide a 'Fill 10 -> Count extras' cue card alongside double ten-frames for 8 + 5.",
              updatedAt: "2026-11-24T15:10:00.000Z",
              generatedByAI: false,
            },
          },
        ],
        nextLesson: p3Mon,
        weeklyLessons: {
          Mon: p3Mon,
          Tue: p3Tue,
          Wed: p3Wed,
          Thu: p3Thu,
          Fri: p3Fri,
        },
      },
      {
        id: "grp-p4",
        name: "P4 Place Value Explorers",
        schedule: "4x",
        timeSlot: "10:45 – 11:15",
        currentFocus: "3-Digit Place Value, Exchanging Tens & Quarter-Hour Time",
        pupils: [
          {
            id: "pup-p4-1",
            name: "Aoife D.",
            yearGroup: "P4",
            profileNote:
              "Accurately builds 3-digit numbers with Base-10 blocks. Next step is applying exchange in written subtraction.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 89,
              stanine: 4,
              weakStrands: ["Number — Addition & Subtraction", "Measures — Time & Clocks"],
              notes: "Secure concrete place value; needs fluency transferring Base-10 exchange into column subtraction.",
              recordedDate: "2026-09-11",
            },
            currentSnapshot: {
              narrative:
                "Aoife D. achieved SAS 89 (Stanine 4) on her Autumn 2026 GL Assessment PTM 8, with written exchange and quarter-hour clocks flagged for consolidation. Across three adaptive check-ins her accuracy climbed from 58% to 75% (9/12), lifting Number to 82%. Classroom logs consistently note neat H|T|O layout and 3/3 Understanding when linking Base-10 swaps to written subtraction.",
              currentStrength: "Successfully builds numbers with Base-10 and shows clean H|T|O working.",
              keyStickingPoint: "Measures (68%), particularly quarter-to analogue times and durations.",
              nextSessionFocus: "Link 3-digit Base-10 exchanges directly to written column jottings and quarter-to clocks.",
              updatedAt: "2026-11-23T14:30:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p4-2",
            name: "Ollie T.",
            yearGroup: "P4",
            profileNote:
              "Strong shape and data intuition. Still consolidating exchanging 1 ten for 10 ones during subtraction.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 83,
              stanine: 3,
              weakStrands: ["Number — Place Value", "Number — Addition & Subtraction"],
              notes: "Strong Shape & Space (82%); tends to subtract smaller digit from larger regardless of position.",
              recordedDate: "2026-09-11",
            },
            currentSnapshot: {
              narrative:
                "Ollie T. posted an Autumn 2026 GL Assessment PTM 8 SAS of 83 (Stanine 3), contrasting strong Shape & Space intuition with gaps in place value and subtraction exchange. His 12-question check-in rose from 50% (6/12) to 67% (8/12), though Number remains Developing at 58%. Teacher logs caught him flipping ones digits (e.g. taking 2 from 8) and pausing on zero placeholders like 205, though he self-corrects reliably with Base-10.",
              currentStrength: "Strong Shape & Space (82%) and Handling Data (78%); self-corrects with prompt.",
              keyStickingPoint: "Needed support grouping tens; flips digits in subtraction and pauses on 0 placeholder.",
              nextSessionFocus: "Prompt 'Do I have enough ones?' aloud and use a physical '0' placeholder card on H|T|O mats.",
              updatedAt: "2026-11-23T14:30:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p4-3",
            name: "Saoirse W.",
            yearGroup: "P4",
            profileNote:
              "Consistently high focus and clear working. Ready to tackle quarter-to and 5-minute analogue clock intervals.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 94,
              stanine: 5,
              weakStrands: ["Measures — Time & Clocks", "Processes — Mathematical Reasoning"],
              notes: "High arithmetic accuracy; target is multi-step time intervals and explaining reasoning.",
              recordedDate: "2026-09-11",
            },
            currentSnapshot: {
              narrative:
                "Saoirse W. entered Autumn 2026 at GL Assessment PTM 8 SAS 94 (Stanine 5) and now leads the group at 83% accuracy (10/12) with every CCEA strand Secure (76–88%). Teacher logs record 3/3 Effort and Understanding across sessions and highlight her clear explanation of zero placeholders. She is ready for 3-digit exchanges and multi-jump 5-minute clock duration challenges.",
              currentStrength: "Confident explaining aloud; Secure across all 4 CCEA strands (Number 88%).",
              keyStickingPoint: "Stretching into multi-step time durations crossing the hour.",
              nextSessionFocus: "Challenge with 'exchange vs no-exchange' prediction and 5-minute clock intervals.",
              updatedAt: "2026-11-23T14:30:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p4-4",
            name: "Rory G.",
            yearGroup: "P4",
            profileNote:
              "Missed two sessions in October but catching up rapidly. Responds well to partner explanation.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 81,
              stanine: 2,
              weakStrands: ["Measures — Time & Clocks", "Number — Place Value"],
              notes: "Requires scaffolded column templates and concrete clocks; responds warmly to partner work.",
              recordedDate: "2026-09-11",
            },
            currentSnapshot: {
              narrative:
                "Rory G. recorded an Autumn 2026 GL Assessment PTM 8 SAS of 81 (Stanine 2), with Measures (time) and place value identified as core gaps. Despite an absence earlier in term, his adaptive check-in accuracy improved from 42% (5/12) to 58% (7/12), though Measures remains a Priority Gap at 48%. Recent logs note stronger focus when given a laminated column grid and structured partner checks.",
              currentStrength: "Improving focus and engages well with partner modelling and column grids.",
              keyStickingPoint: "Measures Priority Gap (48%) and needed scaffolding to set out Base-10 exchanges.",
              nextSessionFocus: "Provide colour-coded T|O mats, arrow cards, and geared student clocks for quarter-hours.",
              updatedAt: "2026-11-23T14:30:00.000Z",
              generatedByAI: false,
            },
          },
        ],
        nextLesson: p4Mon,
        weeklyLessons: {
          Mon: p4Mon,
          Tue: p4Tue,
          Thu: p4Thu,
          Fri: p4Fri,
        },
      },
      {
        id: "grp-p5",
        name: "P5 Measure & Reasoning Thinkers",
        schedule: "3x",
        timeSlot: "13:30 – 14:00",
        currentFocus: "Metric Measures (g/kg, ml/l), Mental ×/÷ & Interpreting Bar Charts",
        pupils: [
          {
            id: "pup-p5-1",
            name: "Grace H.",
            yearGroup: "P5",
            profileNote:
              "Excellent recall of 2, 5, and 10 times tables. Focus on reading unmarked divisions on metric measuring jugs.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 88,
              stanine: 4,
              weakStrands: ["Measures — Metric Units (cm/m/g/kg/ml/l)", "Processes — Mathematical Reasoning"],
              notes: "Strong tables fluency; loses marks on unmarked measuring jug intervals and ml/l conversions.",
              recordedDate: "2026-09-12",
            },
            currentSnapshot: {
              narrative:
                "Grace H. entered with an Autumn 2026 GL Assessment PTM 9 SAS of 88 (Stanine 4), pairing strong Number fluency with gaps in metric scales and reasoning. Her November adaptive check-in climbed to 75% (9/12), pushing Measures from 46% up to 68%. Teacher logs confirm clear working and 3/3 Understanding on bar chart differences, with unmarked 50 ml/100 ml scale reading remaining her prime target.",
              currentStrength: "Shows working clearly; Number (84%) and Handling Data (78%) both Secure.",
              keyStickingPoint: "Reading unmarked divisions on metric jugs and remembering 1000 ml = 1 l.",
              nextSessionFocus: "Practise counting unmarked scale intervals (50 ml/100 ml) before part-whole word problems.",
              updatedAt: "2026-11-22T15:00:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p5-2",
            name: "Jude P.",
            yearGroup: "P5",
            profileNote:
              "Confident contributor in reasoning talks. Needs practice converting between metres and centimetres accurately.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 86,
              stanine: 3,
              weakStrands: ["Measures — Metric Units (cm/m/g/kg/ml/l)", "Number — Place Value"],
              notes: "Articulate oral reasoner; occasionally misplaces decimal when converting m to cm.",
              recordedDate: "2026-09-12",
            },
            currentSnapshot: {
              narrative:
                "Jude P. achieved SAS 86 (Stanine 3) on the Autumn 2026 GL Assessment PTM 9, with metric unit conversions as his main hurdle. His 12-question adaptive accuracy increased from 58% (7/12) to 75% (9/12), lifting Reasoning to 74%, while Measures sits at 62%. Teacher logs praise his confident verbal explanations and clean scale reading in 5s, while noting he benefits from a structured layout for cm/m conversions.",
              currentStrength: "Confident explaining aloud; Reasoning jumped from 60% to 74%.",
              keyStickingPoint: "Measures (62%) — converting cleanly between metres and centimetres.",
              nextSessionFocus: "Keep a cm/m conversion strip nearby during two-step length and £/p problems.",
              updatedAt: "2026-11-22T15:00:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p5-3",
            name: "Fionn C.",
            yearGroup: "P5",
            profileNote:
              "Strong arithmetic fluency; working on slowing down to read two-step Measures word problems carefully.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 90,
              stanine: 4,
              weakStrands: ["Processes — Mathematical Reasoning", "Measures — Metric Units (cm/m/g/kg/ml/l)"],
              notes: "Fast mental arithmetic (Fluency 86%); rushes two-step word problems and mixes units.",
              recordedDate: "2026-09-12",
            },
            currentSnapshot: {
              narrative:
                "Fionn C. scored SAS 90 (Stanine 4) on the Autumn 2026 GL Assessment PTM 9, showing high calculation speed but lower multi-step reasoning scores. His check-ins progressed to 75% (9/12) with Number at 86% and Reasoning improving from 48% to 66%. Teacher logs note rapid conversion recall and recent success double-checking units before holding up his whiteboard.",
              currentStrength: "High focus and rapid arithmetic fluency (86% Number & Fluency).",
              keyStickingPoint: "Rushing two-step Measures/Reasoning word problems (66%) and mixing ml/l.",
              nextSessionFocus: "Use a 2-step checklist and underline units before solving two-step fair and change puzzles.",
              updatedAt: "2026-11-22T15:00:00.000Z",
              generatedByAI: false,
            },
          },
          {
            id: "pup-p5-4",
            name: "Erin L.",
            yearGroup: "P5",
            profileNote:
              "Steady improvement in Handling Data bar chart differences. Continue modelling part-whole diagrams for word problems.",
            glPtmBaseline: {
              assessmentWindow: "Autumn 2026",
              sas: 84,
              stanine: 3,
              weakStrands: ["Handling Data", "Processes — Mathematical Reasoning"],
              notes: "Methodical worker; benefits from visual part-whole diagrams and ruler guides on charts.",
              recordedDate: "2026-09-12",
            },
            currentSnapshot: {
              narrative:
                "Erin L. began Autumn 2026 with a GL Assessment PTM 9 SAS of 84 (Stanine 3), highlighting Handling Data and word-problem reasoning as target areas. Her adaptive check-in accuracy improved from 50% (6/12) to 67% (8/12), with Handling Data leaping +24% from 46% to 70%. Teacher logs celebrate a major confidence boost and methodical reading of 50 ml and bar-chart intervals.",
              currentStrength: "Methodical working and +24% jump in Handling Data (now 70%).",
              keyStickingPoint: "Setting up multi-step Measures/Reasoning problems independently (68%).",
              nextSessionFocus: "Invite Erin L. to lead the first part-whole cherry diagram and keep 1000-complement cues ready.",
              updatedAt: "2026-11-22T15:00:00.000Z",
              generatedByAI: false,
            },
          },
        ],
        nextLesson: p5Mon,
        weeklyLessons: {
          Mon: p5Mon,
          Wed: p5Wed,
          Fri: p5Fri,
        },
      },
    ],
    assessments: [
      // P3 Pupils — Baseline (Sept) + Oct + Nov
      {
        id: "asm-p3-1-base",
        pupilId: "pup-p3-1",
        type: "Baseline",
        date: "2026-09-14",
        ptmEquivalent: "PTM 7",
        scaledScore: 86,
        secureLevel: 2,
        correctCount: 6,
        totalQuestions: 12,
        strandScores: { Number: 50, Measures: 55, "Shape & Space": 67, "Handling Data": 50 },
        processScores: { Fluency: 58, Reasoning: 42 },
        missedTopics: ["Number: Bridging 8 + 7", "Measures: Counting 10p & 2p coins past 50p", "Handling Data: Pictogram difference"],
      },
      {
        id: "asm-p3-1-oct",
        pupilId: "pup-p3-1",
        type: "Monthly",
        date: "2026-10-16",
        ptmEquivalent: "PTM 7",
        scaledScore: 92,
        secureLevel: 2,
        correctCount: 8,
        totalQuestions: 12,
        strandScores: { Number: 67, Measures: 67, "Shape & Space": 75, "Handling Data": 60 },
        processScores: { Fluency: 70, Reasoning: 58 },
        missedTopics: ["Measures: Change from 50p", "Handling Data: Bar chart comparison"],
      },
      {
        id: "asm-p3-1-nov",
        pupilId: "pup-p3-1",
        type: "Monthly",
        date: "2026-11-18",
        ptmEquivalent: "PTM 7",
        scaledScore: 98,
        secureLevel: 2,
        correctCount: 9,
        totalQuestions: 12,
        strandScores: { Number: 80, Measures: 70, "Shape & Space": 85, "Handling Data": 67 },
        processScores: { Fluency: 82, Reasoning: 68 },
        missedTopics: ["Measures: Coin total up to 80p", "Handling Data: Two-step pictogram total"],
      },
      {
        id: "asm-p3-2-base",
        pupilId: "pup-p3-2",
        type: "Baseline",
        date: "2026-09-14",
        ptmEquivalent: "PTM 7",
        scaledScore: 81,
        secureLevel: 1,
        correctCount: 5,
        totalQuestions: 12,
        strandScores: { Number: 38, Measures: 45, "Shape & Space": 55, "Handling Data": 45 },
        processScores: { Fluency: 48, Reasoning: 35 },
        missedTopics: ["Number: Bridging 9 + 4", "Number: Subtraction within 20", "Measures: 10p & 2p coins"],
      },
      {
        id: "asm-p3-2-nov",
        pupilId: "pup-p3-2",
        type: "Monthly",
        date: "2026-11-18",
        ptmEquivalent: "PTM 7",
        scaledScore: 88,
        secureLevel: 2,
        correctCount: 7,
        totalQuestions: 12,
        strandScores: { Number: 55, Measures: 58, "Shape & Space": 67, "Handling Data": 48 },
        processScores: { Fluency: 64, Reasoning: 46 },
        missedTopics: ["Number: Bridging 8 + 5 across 10", "Handling Data: How many more on block graph"],
      },
      {
        id: "asm-p3-3-base",
        pupilId: "pup-p3-3",
        type: "Baseline",
        date: "2026-09-15",
        ptmEquivalent: "PTM 7",
        scaledScore: 90,
        secureLevel: 2,
        correctCount: 7,
        totalQuestions: 12,
        strandScores: { Number: 62, Measures: 58, "Shape & Space": 70, "Handling Data": 67 },
        processScores: { Fluency: 67, Reasoning: 58 },
        missedTopics: ["Measures: Mixed UK coins to £1"],
      },
      {
        id: "asm-p3-3-nov",
        pupilId: "pup-p3-3",
        type: "Monthly",
        date: "2026-11-19",
        ptmEquivalent: "PTM 7",
        scaledScore: 101,
        secureLevel: 3,
        correctCount: 10,
        totalQuestions: 12,
        strandScores: { Number: 85, Measures: 78, "Shape & Space": 82, "Handling Data": 75 },
        processScores: { Fluency: 86, Reasoning: 78 },
        missedTopics: ["Measures: Change from £1 word problem"],
      },
      {
        id: "asm-p3-4-base",
        pupilId: "pup-p3-4",
        type: "Baseline",
        date: "2026-09-15",
        ptmEquivalent: "PTM 7",
        scaledScore: 83,
        secureLevel: 1,
        correctCount: 5,
        totalQuestions: 12,
        strandScores: { Number: 42, Measures: 50, "Shape & Space": 60, "Handling Data": 50 },
        processScores: { Fluency: 52, Reasoning: 40 },
        missedTopics: ["Number: Number bonds to 10", "Number: Bridging 8 + 6"],
      },
      {
        id: "asm-p3-4-nov",
        pupilId: "pup-p3-4",
        type: "Monthly",
        date: "2026-11-19",
        ptmEquivalent: "PTM 7",
        scaledScore: 89,
        secureLevel: 2,
        correctCount: 7,
        totalQuestions: 12,
        strandScores: { Number: 48, Measures: 62, "Shape & Space": 70, "Handling Data": 60 },
        processScores: { Fluency: 62, Reasoning: 50 },
        missedTopics: ["Number: Bridging 8 + 5", "Number: Subtracting back across 10 (13 − 5)"],
      },

      // P4 Pupils
      {
        id: "asm-p4-1-base",
        pupilId: "pup-p4-1",
        type: "Baseline",
        date: "2026-09-16",
        ptmEquivalent: "PTM 8",
        scaledScore: 88,
        secureLevel: 3,
        correctCount: 7,
        totalQuestions: 12,
        strandScores: { Number: 58, Measures: 52, "Shape & Space": 68, "Handling Data": 65 },
        processScores: { Fluency: 65, Reasoning: 52 },
        missedTopics: ["Number: 2-digit subtraction with exchange", "Measures: Quarter-to clock"],
      },
      {
        id: "asm-p4-1-oct",
        pupilId: "pup-p4-1",
        type: "Monthly",
        date: "2026-10-18",
        ptmEquivalent: "PTM 8",
        scaledScore: 94,
        secureLevel: 3,
        correctCount: 8,
        totalQuestions: 12,
        strandScores: { Number: 72, Measures: 60, "Shape & Space": 75, "Handling Data": 70 },
        processScores: { Fluency: 75, Reasoning: 62 },
        missedTopics: ["Measures: Quarter-to digital conversion"],
      },
      {
        id: "asm-p4-1-nov",
        pupilId: "pup-p4-1",
        type: "Monthly",
        date: "2026-11-20",
        ptmEquivalent: "PTM 8",
        scaledScore: 99,
        secureLevel: 3,
        correctCount: 9,
        totalQuestions: 12,
        strandScores: { Number: 82, Measures: 68, "Shape & Space": 80, "Handling Data": 78 },
        processScores: { Fluency: 83, Reasoning: 70 },
        missedTopics: ["Measures: 25-minute time duration"],
      },
      {
        id: "asm-p4-2-base",
        pupilId: "pup-p4-2",
        type: "Baseline",
        date: "2026-09-16",
        ptmEquivalent: "PTM 8",
        scaledScore: 84,
        secureLevel: 2,
        correctCount: 6,
        totalQuestions: 12,
        strandScores: { Number: 44, Measures: 50, "Shape & Space": 75, "Handling Data": 72 },
        processScores: { Fluency: 50, Reasoning: 56 },
        missedTopics: ["Number: Exchanging 1 ten for 10 ones", "Number: Zero placeholder in 205"],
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
        strandScores: { Number: 58, Measures: 62, "Shape & Space": 82, "Handling Data": 78 },
        processScores: { Fluency: 66, Reasoning: 68 },
        missedTopics: ["Number: Column subtraction 52 − 17", "Measures: Quarter-past vs quarter-to"],
      },
      {
        id: "asm-p4-3-base",
        pupilId: "pup-p4-3",
        type: "Baseline",
        date: "2026-09-17",
        ptmEquivalent: "PTM 8",
        scaledScore: 91,
        secureLevel: 3,
        correctCount: 8,
        totalQuestions: 12,
        strandScores: { Number: 70, Measures: 60, "Shape & Space": 72, "Handling Data": 68 },
        processScores: { Fluency: 72, Reasoning: 62 },
        missedTopics: ["Measures: 5-minute clock intervals"],
      },
      {
        id: "asm-p4-3-nov",
        pupilId: "pup-p4-3",
        type: "Monthly",
        date: "2026-11-20",
        ptmEquivalent: "PTM 8",
        scaledScore: 102,
        secureLevel: 4,
        correctCount: 10,
        totalQuestions: 12,
        strandScores: { Number: 88, Measures: 76, "Shape & Space": 85, "Handling Data": 80 },
        processScores: { Fluency: 88, Reasoning: 78 },
        missedTopics: ["Measures: Crossing-hour time duration"],
      },
      {
        id: "asm-p4-4-base",
        pupilId: "pup-p4-4",
        type: "Baseline",
        date: "2026-09-17",
        ptmEquivalent: "PTM 8",
        scaledScore: 82,
        secureLevel: 2,
        correctCount: 5,
        totalQuestions: 12,
        strandScores: { Number: 45, Measures: 42, "Shape & Space": 58, "Handling Data": 55 },
        processScores: { Fluency: 48, Reasoning: 45 },
        missedTopics: ["Measures: Analogue quarter-hours", "Number: Place value tens/ones exchange"],
      },
      {
        id: "asm-p4-4-nov",
        pupilId: "pup-p4-4",
        type: "Monthly",
        date: "2026-11-21",
        ptmEquivalent: "PTM 8",
        scaledScore: 89,
        secureLevel: 3,
        correctCount: 7,
        totalQuestions: 12,
        strandScores: { Number: 62, Measures: 48, "Shape & Space": 68, "Handling Data": 64 },
        processScores: { Fluency: 64, Reasoning: 54 },
        missedTopics: ["Measures: Quarter-to clock reading", "Number: Subtracting with exchange"],
      },

      // P5 Pupils
      {
        id: "asm-p5-1-base",
        pupilId: "pup-p5-1",
        type: "Baseline",
        date: "2026-09-18",
        ptmEquivalent: "PTM 9",
        scaledScore: 89,
        secureLevel: 4,
        correctCount: 7,
        totalQuestions: 12,
        strandScores: { Number: 72, Measures: 46, "Shape & Space": 66, "Handling Data": 64 },
        processScores: { Fluency: 74, Reasoning: 50 },
        missedTopics: ["Measures: Reading unmarked ml jug scales", "Measures: ml to l conversion"],
      },
      {
        id: "asm-p5-1-nov",
        pupilId: "pup-p5-1",
        type: "Monthly",
        date: "2026-11-22",
        ptmEquivalent: "PTM 9",
        scaledScore: 98,
        secureLevel: 4,
        correctCount: 9,
        totalQuestions: 12,
        strandScores: { Number: 84, Measures: 68, "Shape & Space": 76, "Handling Data": 78 },
        processScores: { Fluency: 85, Reasoning: 70 },
        missedTopics: ["Measures: 50 ml unmarked scale divisions"],
      },
      {
        id: "asm-p5-2-base",
        pupilId: "pup-p5-2",
        type: "Baseline",
        date: "2026-09-18",
        ptmEquivalent: "PTM 9",
        scaledScore: 87,
        secureLevel: 3,
        correctCount: 7,
        totalQuestions: 12,
        strandScores: { Number: 64, Measures: 48, "Shape & Space": 68, "Handling Data": 65 },
        processScores: { Fluency: 62, Reasoning: 60 },
        missedTopics: ["Measures: Converting m to cm (1.5 m)", "Measures: g/kg difference"],
      },
      {
        id: "asm-p5-2-nov",
        pupilId: "pup-p5-2",
        type: "Monthly",
        date: "2026-11-22",
        ptmEquivalent: "PTM 9",
        scaledScore: 95,
        secureLevel: 4,
        correctCount: 9,
        totalQuestions: 12,
        strandScores: { Number: 78, Measures: 62, "Shape & Space": 78, "Handling Data": 76 },
        processScores: { Fluency: 76, Reasoning: 74 },
        missedTopics: ["Measures: Converting 1.45 m to cm"],
      },
      {
        id: "asm-p5-3-base",
        pupilId: "pup-p5-3",
        type: "Baseline",
        date: "2026-09-18",
        ptmEquivalent: "PTM 9",
        scaledScore: 90,
        secureLevel: 4,
        correctCount: 8,
        totalQuestions: 12,
        strandScores: { Number: 76, Measures: 50, "Shape & Space": 62, "Handling Data": 60 },
        processScores: { Fluency: 78, Reasoning: 48 },
        missedTopics: ["Measures: Two-step capacity word problem", "Reasoning: Change from £5"],
      },
      {
        id: "asm-p5-3-nov",
        pupilId: "pup-p5-3",
        type: "Monthly",
        date: "2026-11-22",
        ptmEquivalent: "PTM 9",
        scaledScore: 97,
        secureLevel: 4,
        correctCount: 9,
        totalQuestions: 12,
        strandScores: { Number: 86, Measures: 66, "Shape & Space": 74, "Handling Data": 72 },
        processScores: { Fluency: 86, Reasoning: 66 },
        missedTopics: ["Measures: Two-step ml/l subtraction word problem"],
      },
      {
        id: "asm-p5-4-base",
        pupilId: "pup-p5-4",
        type: "Baseline",
        date: "2026-09-18",
        ptmEquivalent: "PTM 9",
        scaledScore: 85,
        secureLevel: 3,
        correctCount: 6,
        totalQuestions: 12,
        strandScores: { Number: 60, Measures: 54, "Shape & Space": 62, "Handling Data": 46 },
        processScores: { Fluency: 60, Reasoning: 48 },
        missedTopics: ["Handling Data: Scaled bar chart difference", "Reasoning: Part-whole measure puzzle"],
      },
      {
        id: "asm-p5-4-nov",
        pupilId: "pup-p5-4",
        type: "Monthly",
        date: "2026-11-22",
        ptmEquivalent: "PTM 9",
        scaledScore: 93,
        secureLevel: 4,
        correctCount: 8,
        totalQuestions: 12,
        strandScores: { Number: 74, Measures: 68, "Shape & Space": 72, "Handling Data": 70 },
        processScores: { Fluency: 74, Reasoning: 68 },
        missedTopics: ["Measures: Two-step change from £5"],
      },
    ],
    sessionLogs: [
      // P3 historical logs
      {
        id: "log-p3-1",
        groupId: "grp-p3",
        date: "2026-11-10",
        sessionDay: "Tue",
        lessonTitle: "Number Bonds to 10 on Single Ten-Frames",
        createdAt: "2026-11-10T10:00:00.000Z",
        pupilLogs: [
          {
            pupilId: "pup-p3-1",
            attendance: "Present",
            effort: 3,
            understanding: 2,
            chips: ["Used counters accurately 1:1", "Clear number formation", "High focus throughout"],
            note: "Quick recall of 6+4 and 7+3.",
          },
          {
            pupilId: "pup-p3-2",
            attendance: "Present",
            effort: 2,
            understanding: 2,
            chips: ["Used counters accurately 1:1", "Reversed digits", "Hesitant without reassurance"],
            note: "Reversed 3 when writing 7 + 3 = 10; corrected happily after prompt.",
          },
          {
            pupilId: "pup-p3-3",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Ready to move from 10-frame to abstract", "Confident explaining aloud"],
            note: "Explained commutative law (3+7 = 7+3) clearly to group.",
          },
          {
            pupilId: "pup-p3-4",
            attendance: "Late",
            effort: 2,
            understanding: 2,
            chips: ["Used counters accurately 1:1", "Needed redirection"],
            note: "Settled well once counters were on desk.",
          },
        ],
      },
      {
        id: "log-p3-2",
        groupId: "grp-p3",
        date: "2026-11-17",
        sessionDay: "Tue",
        lessonTitle: "Counting UK Coins (1p, 2p, 5p, 10p)",
        createdAt: "2026-11-17T10:00:00.000Z",
        pupilLogs: [
          {
            pupilId: "pup-p3-1",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Used counters accurately 1:1", "Showed working clearly", "High focus throughout"],
            note: "Counted in 10s and 2s confidently to make 36p.",
          },
          {
            pupilId: "pup-p3-2",
            attendance: "Present",
            effort: 3,
            understanding: 2,
            chips: ["Relied heavily on 100-square", "Self-corrected after prompt"],
            note: "Used 100-square to check 10p + 10p + 5p.",
          },
          {
            pupilId: "pup-p3-3",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Showed working clearly", "Confident explaining aloud"],
            note: "Found two different ways to make 45p.",
          },
          {
            pupilId: "pup-p3-4",
            attendance: "Absent",
            effort: null,
            understanding: null,
            chips: [],
            note: "",
          },
        ],
      },
      {
        id: "log-p3-3",
        groupId: "grp-p3",
        date: "2026-11-24",
        sessionDay: "Tue",
        lessonTitle: "Intro to Bridging Through 10",
        createdAt: "2026-11-24T10:00:00.000Z",
        pupilLogs: [
          {
            pupilId: "pup-p3-1",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Ready to move from 10-frame to abstract", "Clear number formation", "High focus throughout"],
            note: "Solved 8 + 5 smoothly by making 10 first.",
          },
          {
            pupilId: "pup-p3-2",
            attendance: "Present",
            effort: 2,
            understanding: 1,
            chips: ["Struggled to bridge through 10", "Reversed digits", "Needed scaffolding to set out"],
            note: "Counted all from 1; needs double ten-frame scaffolding again tomorrow.",
          },
          {
            pupilId: "pup-p3-3",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Ready to move from 10-frame to abstract", "Confident explaining aloud"],
            note: "Bridged 9 + 7 mentally without counters.",
          },
          {
            pupilId: "pup-p3-4",
            attendance: "Present",
            effort: 2,
            understanding: 1,
            chips: ["Struggled to bridge through 10", "Hesitant without reassurance"],
            note: "Needed step-by-step cue to fill the first ten-frame.",
          },
        ],
      },

      // P4 historical logs
      {
        id: "log-p4-1",
        groupId: "grp-p4",
        date: "2026-11-12",
        sessionDay: "Thu",
        lessonTitle: "Building 3-Digit Numbers with Base-10",
        createdAt: "2026-11-12T11:25:00.000Z",
        pupilLogs: [
          {
            pupilId: "pup-p4-1",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Successfully built number with Base-10", "Showed working clearly"],
            note: "Very neat H|T|O layout on whiteboard.",
          },
          {
            pupilId: "pup-p4-2",
            attendance: "Present",
            effort: 2,
            understanding: 2,
            chips: ["Successfully built number with Base-10", "Needed support grouping tens"],
            note: "Built 134 accurately; paused on 205 (zero placeholder).",
          },
          {
            pupilId: "pup-p4-3",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Successfully built number with Base-10", "Confident explaining aloud", "High focus throughout"],
            note: "Explained why 205 needs a 0 in the tens column.",
          },
          {
            pupilId: "pup-p4-4",
            attendance: "Absent",
            effort: null,
            understanding: null,
            chips: [],
            note: "",
          },
        ],
      },
      {
        id: "log-p4-2",
        groupId: "grp-p4",
        date: "2026-11-23",
        sessionDay: "Mon",
        lessonTitle: "Subtracting with Base-10 Exchange",
        createdAt: "2026-11-23T11:25:00.000Z",
        pupilLogs: [
          {
            pupilId: "pup-p4-1",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Successfully built number with Base-10", "Showed working clearly", "High focus throughout"],
            note: "Completed 42 − 18 cleanly with exchange.",
          },
          {
            pupilId: "pup-p4-2",
            attendance: "Present",
            effort: 3,
            understanding: 2,
            chips: ["Needed support grouping tens", "Self-corrected after prompt"],
            note: "Initially took 2 from 8 instead of exchanging; corrected once Base-10 swapped.",
          },
          {
            pupilId: "pup-p4-3",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Successfully built number with Base-10", "Confident explaining aloud"],
            note: "Strongest in group; ready for 3-digit exchange.",
          },
          {
            pupilId: "pup-p4-4",
            attendance: "Present",
            effort: 2,
            understanding: 2,
            chips: ["Needed support grouping tens", "Needed scaffolding to set out"],
            note: "Much better focus today; benefited from column grid.",
          },
        ],
      },

      // P5 historical logs
      {
        id: "log-p5-1",
        groupId: "grp-p5",
        date: "2026-11-13",
        sessionDay: "Fri",
        lessonTitle: "Reading Metric Scales (g / kg and ml / l)",
        createdAt: "2026-11-13T14:10:00.000Z",
        pupilLogs: [
          {
            pupilId: "pup-p5-1",
            attendance: "Present",
            effort: 3,
            understanding: 2,
            chips: ["Showed working clearly", "Self-corrected after prompt"],
            note: "Needed quick reminder that 1000 ml = 1 litre.",
          },
          {
            pupilId: "pup-p5-2",
            attendance: "Present",
            effort: 3,
            understanding: 2,
            chips: ["Confident explaining aloud", "Needed scaffolding to set out"],
            note: "Good estimation of classroom items in grams vs kg.",
          },
          {
            pupilId: "pup-p5-3",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Clear number formation", "High focus throughout"],
            note: "Fastest on conversion warm-up.",
          },
          {
            pupilId: "pup-p5-4",
            attendance: "Present",
            effort: 3,
            understanding: 2,
            chips: ["Showed working clearly", "High focus throughout"],
            note: "Careful and methodical reading 50 ml intervals.",
          },
        ],
      },
      {
        id: "log-p5-2",
        groupId: "grp-p5",
        date: "2026-11-22",
        sessionDay: "Fri",
        lessonTitle: "Interpreting School Survey Bar Charts",
        createdAt: "2026-11-22T14:10:00.000Z",
        pupilLogs: [
          {
            pupilId: "pup-p5-1",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Showed working clearly", "High focus throughout"],
            note: "Accurately calculated 'how many more' differences.",
          },
          {
            pupilId: "pup-p5-2",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Confident explaining aloud", "Showed working clearly"],
            note: "Read scale increments of 5 without hesitation.",
          },
          {
            pupilId: "pup-p5-3",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Clear number formation", "High focus throughout"],
            note: "Double-checked units before holding up board.",
          },
          {
            pupilId: "pup-p5-4",
            attendance: "Present",
            effort: 3,
            understanding: 3,
            chips: ["Showed working clearly", "Confident explaining aloud", "High focus throughout"],
            note: "Huge confidence boost in Handling Data today.",
          },
        ],
      },
    ],
  };
}
