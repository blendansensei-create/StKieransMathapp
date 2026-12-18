import {
  LessonPlan,
  QuestionModality,
  SessionLogEntry,
  SpiralQuestion,
  SpiralQuestionBank,
  SpiralQuestionVisual,
  SupportGroup,
} from "../types";
import {
  EvaluationTopicKey,
  GroupYearBand,
  detectEvaluationTopic,
  resolveGroupYearBand,
} from "./evaluationChips";

interface TopicQuestionSpec {
  prompt: string;
  answer: string;
  topicTag: string;
  modality?: QuestionModality;
  visual?: SpiralQuestionVisual;
}

interface TopicBankPair {
  core: TopicQuestionSpec[];
  stretch: TopicQuestionSpec[];
}

/**
 * Detects secondary topic when a lesson title explicitly blends two topics
 * (e.g., "Diagonal Symmetry & Ratio / Percentages" or "Scaled Data, Mean, Range & %").
 */
function detectSecondaryTopic(
  primary: EvaluationTopicKey,
  lesson: Pick<LessonPlan, "title"> & Partial<Pick<LessonPlan, "niObjective">>
): EvaluationTopicKey | null {
  const text = `${lesson.title} ${lesson.niObjective ?? ""}`.toLowerCase();
  if (primary !== "ratio-percent" && /\bratio\b|\bproportion\b|\bpercent|\b%/.test(text)) {
    return "ratio-percent";
  }
  if (primary !== "symmetry" && /\bsymmetr|\breflect|\bmirror line\b/.test(text)) {
    return "symmetry";
  }
  if (primary !== "coordinates-compass" && /\bcoordinate|\bcompass\b|\bquadrant\b/.test(text)) {
    return "coordinates-compass";
  }
  if (
    primary !== "handling-data" &&
    /\bmean\b|\brange\b|\bbar chart\b|\bpictogram\b|\bscaled data\b|\bdata\b/.test(text)
  ) {
    return "handling-data";
  }
  if (primary !== "fractions-decimals" && /\bfraction|\bdecimal/.test(text)) {
    return "fractions-decimals";
  }
  if (primary !== "area-perimeter" && /\barea\b|\bperimeter\b/.test(text)) {
    return "area-perimeter";
  }
  return null;
}

function getTopicBank(
  topic: EvaluationTopicKey,
  band: GroupYearBand,
  shift: number
): TopicBankPair {
  const isLower = band === "lower";

  switch (topic) {
    case "coordinates-compass":
      return isLower
        ? {
            core: [
              {
                prompt: `A treasure chest sits at (2, 4). Which number tells you how far ALONG the x-axis to go?`,
                answer: `2 (along the corridor first, then 4 up the stairs)`,
                topicTag: "Coordinates",
                modality: "text",
              },
              {
                prompt: `You face North and make a quarter turn clockwise. Which compass direction are you facing?`,
                answer: `East`,
                topicTag: "Compass Turns",
                modality: "text",
              },
              {
                prompt: `Start at (${1 + shift}, 2) on a grid and move 3 squares right. What are the new coordinates?`,
                answer: `(${4 + shift}, 2)`,
                topicTag: "Coordinates",
                modality: "text",
              },
              {
                prompt: `Three corners of a square are (1, 1), (4, 1) and (4, 4). Where is the 4th corner?`,
                answer: `(1, 4)`,
                topicTag: "Coordinates",
                modality: "text",
              },
              {
                prompt: `You face South and make a half turn. Which compass direction are you facing now?`,
                answer: `North`,
                topicTag: "Compass Turns",
                modality: "text",
              },
              {
                prompt: `Start at (3, ${2 + shift}) and move 2 squares up. What are the new coordinates?`,
                answer: `(3, ${4 + shift})`,
                topicTag: "Coordinates",
                modality: "text",
              },
            ],
            stretch: [
              {
                prompt: `Spot the mistake: Leo plotted (5, 2) by going 5 squares UP and 2 squares RIGHT. Explain how to fix it.`,
                answer: `He swapped x and y — always go 5 along the x-axis first, then 2 up the y-axis`,
                topicTag: "Coordinates",
                modality: "text",
              },
              {
                prompt: `You face West, turn 90° clockwise, then make a half turn. Which direction do you end up facing?`,
                answer: `South (West → North → South)`,
                topicTag: "Compass Turns",
                modality: "text",
              },
              {
                prompt: `Plot a rectangle with corners at (1, 1), (5, 1) and (5, 3). What is the 4th vertex and how many squares wide is it?`,
                answer: `(1, 3) · 4 squares wide`,
                topicTag: "Coordinates",
                modality: "text",
              },
            ],
          }
        : {
            core: [
              {
                prompt: `A point sits at (${2 + shift}, 3) and translates 3 squares right and 2 squares up. What are its new coordinates?`,
                answer: `(${5 + shift}, 5)`,
                topicTag: "Coordinates",
                modality: "text",
              },
              {
                prompt: `Three vertices of a rectangle are (1, 2), (6, 2) and (6, 5). What are the coordinates of the 4th vertex?`,
                answer: `(1, 5)`,
                topicTag: "Polygon Vertices",
                modality: "text",
              },
              {
                prompt: `You face North-East and turn 90° clockwise. Which compass direction are you facing now?`,
                answer: `South-East`,
                topicTag: "Compass Turns",
                modality: "text",
              },
              {
                prompt: `How many degrees are in a turn from North to South-East going clockwise?`,
                answer: `135° (90° + 45°)`,
                topicTag: "Compass Turns",
                modality: "text",
              },
              {
                prompt: `Vertex A is at (2, 1) and Vertex B is at (2, 6). What is the length of side AB in grid units?`,
                answer: `5 units (6 − 1)`,
                topicTag: "Polygon Vertices",
                modality: "text",
              },
              {
                prompt: `You face South-West and turn 135° anticlockwise. Which direction are you facing?`,
                answer: `East`,
                topicTag: "Compass Turns",
                modality: "text",
              },
              {
                prompt: `A square has opposite vertices at (2, 2) and (5, 5). Name the other two vertices.`,
                answer: `(5, 2) and (2, 5)`,
                topicTag: "Polygon Vertices",
                modality: "text",
              },
            ],
            stretch: [
              {
                prompt: `Spot the mistake: Mia wrote the vertex 4 along and 1 up as (1, 4). Why does swapping x and y move the point?`,
                answer: `(1, 4) is 1 along and 4 up; coordinates always list (x, y) — horizontal first, then vertical`,
                topicTag: "Coordinates",
                modality: "text",
              },
              {
                prompt: `An isosceles triangle has base vertices at (1, 1) and (7, 1). Give a possible coordinate for the top vertex so it is symmetrical.`,
                answer: `(4, y) for any y ≠ 1 — e.g. (4, 5), since x = 4 is halfway between 1 and 7`,
                topicTag: "Polygon Vertices",
                modality: "text",
              },
              {
                prompt: `A ship sails East, turns 90° anticlockwise, then turns 225° clockwise. Which compass point is it facing now?`,
                answer: `South-West (East → North → +225° clockwise = South-West)`,
                topicTag: "Compass Turns",
                modality: "text",
              },
            ],
          };

    case "symmetry":
      return {
        core: [
          {
            prompt: `Look at this butterfly along the dashed mirror line. Is it symmetrical? Explain why.`,
            answer: `Yes — both sides match identically when folded along the mirror line`,
            topicTag: "Symmetry",
            modality: "visual",
            visual: { type: "shape", shape: "symmetry-butterfly" },
          },
          {
            prompt: `How many lines of symmetry does a square have?`,
            answer: `4 lines of symmetry (vertical, horizontal, and 2 diagonals)`,
            topicTag: "Symmetry",
            modality: "visual",
            visual: { type: "shape", shape: "square" },
          },
          {
            prompt: `How many lines of symmetry does a non-square rectangle have?`,
            answer: `2 lines of symmetry (vertical and horizontal — NOT the diagonals)`,
            topicTag: "Symmetry",
            modality: "visual",
            visual: { type: "shape", shape: "rectangle" },
          },
          {
            prompt: `How many lines of symmetry does a regular hexagon have?`,
            answer: `6 lines of symmetry`,
            topicTag: "Symmetry",
            modality: "visual",
            visual: { type: "shape", shape: "hexagon" },
          },
          {
            prompt: `On a coordinate grid, point A(2, 5) is reflected across the diagonal mirror line y = x. Where does its image land?`,
            answer: `(5, 2) — the x and y coordinates swap across the diagonal mirror line`,
            topicTag: "Diagonal Symmetry",
            modality: "text",
          },
          {
            prompt: `How many lines of symmetry does an equilateral triangle have?`,
            answer: `3 lines of symmetry`,
            topicTag: "Symmetry",
            modality: "visual",
            visual: { type: "shape", shape: "triangle" },
          },
        ],
        stretch: [
          {
            prompt: `Spot the mistake: Conor says a rectangle has 4 lines of symmetry because you can fold it corner-to-corner. Is he right?`,
            answer: `No — folding a non-square rectangle along a diagonal leaves corners sticking out; it has only 2 lines of symmetry`,
            topicTag: "Diagonal Symmetry",
            modality: "text",
          },
          {
            prompt: `A point sits 3 squares directly left of a vertical mirror line. How many squares apart are the original point and its reflection?`,
            answer: `6 squares apart (3 to the mirror line + 3 on the other side)`,
            topicTag: "Symmetry",
            modality: "text",
          },
          {
            prompt: `A triangle has vertices at (1, 3), (1, 6) and (3, 6). Reflect every vertex across the diagonal line y = x.`,
            answer: `(3, 1), (6, 1) and (6, 3)`,
            topicTag: "Diagonal Symmetry",
            modality: "text",
          },
        ],
      };

    case "ratio-percent":
      return {
        core: [
          {
            prompt: `Find 10% of £${80 + shift * 20}.`,
            answer: `£${8 + shift * 2} (divide by 10)`,
            topicTag: "Percentages",
            modality: "text",
          },
          {
            prompt: `Find 25% of ${60 + shift * 20}.`,
            answer: `${15 + shift * 5} (one quarter: ÷ 4)`,
            topicTag: "Percentages",
            modality: "hybrid",
            visual: {
              type: "fraction-bar",
              totalParts: 4,
              shadedParts: 1,
              label: `25% = 1/4 of ${60 + shift * 20}`,
            },
          },
          {
            prompt: `Use the 10% benchmark to find 30% of £${50 + shift * 10}.`,
            answer: `£${((50 + shift * 10) * 3) / 10} (10% = £${(50 + shift * 10) / 10}, then × 3)`,
            topicTag: "Percentages",
            modality: "text",
          },
          {
            prompt: `Write 3/4 as a percentage and as a decimal.`,
            answer: `75% and 0.75`,
            topicTag: "Percentages",
            modality: "hybrid",
            visual: { type: "fraction-bar", totalParts: 4, shadedParts: 3, label: "3/4" },
          },
          {
            prompt: `For every 2 red counters there are 3 blue counters (ratio 2 : 3). If there are 8 red counters, how many blue counters are there?`,
            answer: `12 blue counters (scaled × 4)`,
            topicTag: "Ratio & Proportion",
            modality: "text",
          },
          {
            prompt: `A smoothie recipe uses 150 ml of milk for 2 people. How much milk is needed for 6 people?`,
            answer: `450 ml (150 ml × 3)`,
            topicTag: "Ratio & Proportion",
            modality: "text",
          },
          {
            prompt: `Find 15% of £40 using 10% + 5%.`,
            answer: `£6 (10% = £4, 5% = £2, total £6)`,
            topicTag: "Percentages",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `A football kit costs £40. It has 20% off in a sale. What is the new sale price?`,
            answer: `£32 (20% of £40 = £8; £40 − £8 = £32)`,
            topicTag: "Percentages",
            modality: "text",
          },
          {
            prompt: `Spot the mistake: Niamh says 1/5 is 15% because there is a 1 and a 5. What is 1/5 as a percentage and why?`,
            answer: `20% — because 100% ÷ 5 = 20%`,
            topicTag: "Percentages",
            modality: "text",
          },
          {
            prompt: `Orange paint is mixed in the ratio 2 parts red to 3 parts yellow. How many litres of each colour make 25 litres of orange paint?`,
            answer: `10 litres red and 15 litres yellow (5 parts total; 1 part = 5 litres)`,
            topicTag: "Ratio & Proportion",
            modality: "hybrid",
            visual: {
              type: "bar-model",
              whole: 25,
              parts: [5, 5, 5, 5, 5],
              label: "2 parts Red : 3 parts Yellow (5 equal parts)",
            },
          },
        ],
      };

    case "handling-data":
      return isLower
        ? {
            core: [
              {
                prompt: `Look at the bar chart: how many pupils travel by Walk and Bus altogether?`,
                answer: `24 pupils (16 + 8)`,
                topicTag: "Bar Charts",
                modality: "visual",
                visual: {
                  type: "bar-chart",
                  title: "How P4 Travels to School",
                  unit: "pupils",
                  bars: [
                    { label: "Walk", value: 16 },
                    { label: "Car", value: 10 },
                    { label: "Bus", value: 8 },
                    { label: "Bike", value: 6 },
                  ],
                  hideValues: true,
                },
              },
              {
                prompt: `Use the pictogram key: how many books were read on Monday?`,
                answer: `9 books (4 full + 1 half symbol)`,
                topicTag: "Pictograms",
                modality: "visual",
                visual: {
                  type: "pictogram",
                  title: "Books Read This Week",
                  keyVal: 2,
                  symbol: "book",
                  rows: [
                    { label: "Mon", value: 9 },
                    { label: "Tue", value: 12 },
                    { label: "Wed", value: 7 },
                  ],
                },
              },
              {
                prompt: `In a pictogram where 1 star = 5 house points, how many stars represent 35 points?`,
                answer: `7 stars`,
                topicTag: "Pictograms",
                modality: "text",
              },
              {
                prompt: `Where would the number 20 go in a Venn diagram for "Even Numbers" and "Multiples of 5"?`,
                answer: `In the middle overlap (both Even and a Multiple of 5)`,
                topicTag: "Sorting Diagrams",
                modality: "text",
              },
              {
                prompt: `On a bar chart with an axis going up in 2s, what value sits halfway between 12 and 14?`,
                answer: `13`,
                topicTag: "Bar Charts",
                modality: "text",
              },
              {
                prompt: `A tally table shows Apples: 14, Grapes: 19, Oranges: 11. What is the difference between the most and least popular?`,
                answer: `8 pupils (19 − 11)`,
                topicTag: "Tally & Frequency",
                modality: "text",
              },
            ],
            stretch: [
              {
                prompt: `Look at the pictogram: how many more books were read on Tuesday than on Wednesday?`,
                answer: `5 books (12 − 7)`,
                topicTag: "Pictograms",
                modality: "hybrid",
                visual: {
                  type: "pictogram",
                  title: "Books Read This Week",
                  keyVal: 2,
                  symbol: "book",
                  rows: [
                    { label: "Mon", value: 9 },
                    { label: "Tue", value: 12 },
                    { label: "Wed", value: 7 },
                  ],
                },
              },
              {
                prompt: `Where would the number 13 go in a Venn diagram for "Even Numbers" and "Multiples of 5"? Explain why.`,
                answer: `Outside both circles — 13 is odd and not in the 5 times table`,
                topicTag: "Sorting Diagrams",
                modality: "text",
              },
              {
                prompt: `Spot the mistake: A pupil saw 4 stars on a pictogram (Key: 1 star = 5) and wrote "4 pupils". What is the real total?`,
                answer: `20 pupils (4 × 5 = 20)`,
                topicTag: "Pictograms",
                modality: "text",
              },
            ],
          }
        : {
            core: [
              {
                prompt: `Look at the bar chart: how many more kg did P5 recycle than P3?`,
                answer: `30 kg (65 − 35)`,
                topicTag: "Bar Charts",
                modality: "visual",
                visual: {
                  type: "bar-chart",
                  title: "Eco-Club Recycling",
                  unit: "kg",
                  bars: [
                    { label: "P3", value: 35 },
                    { label: "P4", value: 50 },
                    { label: "P5", value: 65 },
                    { label: "P6", value: 55 },
                  ],
                  hideValues: true,
                },
              },
              {
                prompt: `Use the pictogram key: how many house stars did Oak House earn?`,
                answer: `25 stars (2 full + 1 half symbol)`,
                topicTag: "Pictograms",
                modality: "visual",
                visual: {
                  type: "pictogram",
                  title: "Term House Stars",
                  keyVal: 10,
                  symbol: "star",
                  rows: [
                    { label: "Oak", value: 25 },
                    { label: "Ash", value: 30 },
                    { label: "Birch", value: 15 },
                  ],
                },
              },
              {
                prompt: `Find the mean (average) of these 4 quiz scores: ${8 + shift}, ${10 + shift}, ${12 + shift}, ${10 + shift}.`,
                answer: `${10 + shift} (${40 + shift * 4} ÷ 4)`,
                topicTag: "Mean & Range",
                modality: "text",
              },
              {
                prompt: `Find the range of these temperatures: 4°C, 11°C, 7°C, ${15 + shift}°C, 9°C.`,
                answer: `${11 + shift}°C (${15 + shift} − 4)`,
                topicTag: "Mean & Range",
                modality: "text",
              },
              {
                prompt: `Look at the bar chart: what is the total mass recycled by P4 and P6 together?`,
                answer: `105 kg (50 + 55)`,
                topicTag: "Bar Charts",
                modality: "hybrid",
                visual: {
                  type: "bar-chart",
                  title: "Eco-Club Recycling",
                  unit: "kg",
                  bars: [
                    { label: "P3", value: 35 },
                    { label: "P4", value: 50 },
                    { label: "P5", value: 65 },
                    { label: "P6", value: 55 },
                  ],
                  hideValues: true,
                },
              },
              {
                prompt: `On a scaled bar chart with an axis step of 20, where does a value of 50 sit?`,
                answer: `Halfway between 40 and 60`,
                topicTag: "Bar Charts",
                modality: "text",
              },
              {
                prompt: `A class of 28 pupils votes: 12 Football, 9 Gaelic, and the rest Swimming. How many chose Swimming?`,
                answer: `7 pupils`,
                topicTag: "Handling Data",
                modality: "hybrid",
                visual: { type: "bar-model", whole: 28, parts: [12, 9, "?"], label: "Class Votes" },
              },
            ],
            stretch: [
              {
                prompt: `The mean of 3 test scores is 14. Two of the scores are 12 and 17. What must the 3rd score be?`,
                answer: `13 (total must be 3 × 14 = 42; 42 − 29 = 13)`,
                topicTag: "Mean & Range",
                modality: "text",
              },
              {
                prompt: `In a survey of 40 pupils, 10 chose Rugby. What percentage of the class chose Rugby?`,
                answer: `25% (10/40 = 1/4 = 25%)`,
                topicTag: "Data & Percentages",
                modality: "text",
              },
              {
                prompt: `Spot the mistake: To find the mean of 6, 8, 10 and 12, Dara added them to get 36 and stopped. What did he forget?`,
                answer: `He forgot to divide by 4 (the number of values) — the true mean is 36 ÷ 4 = 9`,
                topicTag: "Mean & Range",
                modality: "text",
              },
            ],
          };

    case "angles":
      return {
        core: [
          {
            prompt: `How many degrees are in a right angle?`,
            answer: `90°`,
            topicTag: "Angles",
            modality: "visual",
            visual: { type: "shape", shape: "right-angle" },
          },
          {
            prompt: `An angle measures 125°. Is it acute, right, obtuse, or reflex?`,
            answer: `Obtuse (between 90° and 180°)`,
            topicTag: "Angles",
            modality: "text",
          },
          {
            prompt: `Two angles on a straight line add up to 180°. One angle is ${65 + shift * 10}°. Find the other.`,
            answer: `${115 - shift * 10}°`,
            topicTag: "Angles",
            modality: "hybrid",
            visual: {
              type: "bar-model",
              whole: 180,
              parts: [65 + shift * 10, "?"],
              label: "Angles on a straight line (°)",
            },
          },
          {
            prompt: `Angles in any triangle add up to 180°. Two angles are 60° and ${50 + shift * 5}°. Find the third angle.`,
            answer: `${70 - shift * 5}°`,
            topicTag: "Angles",
            modality: "text",
          },
          {
            prompt: `How many degrees are in three-quarters of a full turn?`,
            answer: `270°`,
            topicTag: "Angles",
            modality: "text",
          },
          {
            prompt: `An angle measures 42°. Is it acute, obtuse, or reflex?`,
            answer: `Acute (less than 90°)`,
            topicTag: "Angles",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `Three angles meet at a full point (360°). Two angles measure 140° and 95°. Find the third angle.`,
            answer: `125° (360° − 235° = 125°)`,
            topicTag: "Angles",
            modality: "text",
          },
          {
            prompt: `An isosceles triangle has one angle of 40° at the top. Find the two equal base angles.`,
            answer: `70° each ((180° − 40°) ÷ 2 = 70°)`,
            topicTag: "Angles",
            modality: "text",
          },
          {
            prompt: `Spot the mistake: A pupil looked at a small angle with very long arms and said it must be obtuse. Why is that wrong?`,
            answer: `Angle size measures the amount of turn, not the length of the lines`,
            topicTag: "Angles",
            modality: "text",
          },
        ],
      };

    case "shape-properties":
      return {
        core: [
          {
            prompt: `How many faces, edges and vertices does a cube have?`,
            answer: `6 faces, 12 edges, 8 vertices`,
            topicTag: "3D Shapes",
            modality: "visual",
            visual: { type: "shape", shape: "cube" },
          },
          {
            prompt: `What shapes make up the net of a square-based pyramid?`,
            answer: `1 square and 4 triangles`,
            topicTag: "3D Shapes",
            modality: "visual",
            visual: { type: "shape", shape: "square-pyramid" },
          },
          {
            prompt: `Name this 2D polygon and count its sides and vertices.`,
            answer: `Pentagon — 5 straight sides and 5 vertices`,
            topicTag: "2D Shapes",
            modality: "visual",
            visual: { type: "shape", shape: "pentagon" },
          },
          {
            prompt: `How many curved surfaces and flat circular faces does a cylinder have?`,
            answer: `1 curved surface and 2 flat circular faces`,
            topicTag: "3D Shapes",
            modality: "visual",
            visual: { type: "shape", shape: "cylinder" },
          },
          {
            prompt: `Name this 2D polygon and state how many pairs of parallel sides it has.`,
            answer: `Regular hexagon — 6 sides and 3 pairs of parallel sides`,
            topicTag: "2D Shapes",
            modality: "visual",
            visual: { type: "shape", shape: "hexagon" },
          },
          {
            prompt: `How many faces, edges and vertices does a cuboid have?`,
            answer: `6 faces, 12 edges, 8 vertices`,
            topicTag: "3D Shapes",
            modality: "visual",
            visual: { type: "shape", shape: "cuboid" },
          },
        ],
        stretch: [
          {
            prompt: `I am a 3D shape with 5 faces, 8 edges and 5 vertices. Which shape am I?`,
            answer: `Square-based pyramid`,
            topicTag: "3D Shapes",
            modality: "text",
          },
          {
            prompt: `Explain one property that a square and a rhombus share, and one property that makes them different.`,
            answer: `Both have 4 equal sides; a square always has 4 right angles (90°) whereas a rhombus does not have to`,
            topicTag: "2D Shapes",
            modality: "text",
          },
          {
            prompt: `True or false: Every rectangle is a quadrilateral, and every square is a special rectangle.`,
            answer: `True — both have 4 sides and 4 right angles`,
            topicTag: "2D Shapes",
            modality: "text",
          },
        ],
      };

    case "fractions-decimals":
      return {
        core: [
          {
            prompt: `Use the fraction bar to find 3/4 of £${24 + shift * 4}.`,
            answer: `£${((24 + shift * 4) * 3) / 4}`,
            topicTag: "Fractions",
            modality: "hybrid",
            visual: {
              type: "fraction-bar",
              totalParts: 4,
              shadedParts: 3,
              label: `Whole bar = £${24 + shift * 4}`,
            },
          },
          {
            prompt: `Write two fractions equivalent to 2/3.`,
            answer: `4/6 and 6/9 (or 8/12)`,
            topicTag: "Fractions",
            modality: "text",
          },
          {
            prompt: `Add the fractions: 3/8 + 4/8 = ?`,
            answer: `7/8`,
            topicTag: "Fractions",
            modality: "visual",
            visual: { type: "fraction-bar", totalParts: 8, shadedParts: 7, label: "3/8 + 4/8" },
          },
          {
            prompt: `Find 2/5 of ${45 + shift * 5}.`,
            answer: `${((45 + shift * 5) * 2) / 5}`,
            topicTag: "Fractions",
            modality: "hybrid",
            visual: {
              type: "fraction-bar",
              totalParts: 5,
              shadedParts: 2,
              label: `Whole bar = ${45 + shift * 5}`,
            },
          },
          {
            prompt: `Write 0.75 as a simplified fraction.`,
            answer: `3/4`,
            topicTag: "Fractions & Decimals",
            modality: "text",
          },
          {
            prompt: `Calculate: ${(14.6 + shift).toFixed(1)} − 6.85 = ?`,
            answer: `${(7.75 + shift).toFixed(2)}`,
            topicTag: "Decimals",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `Which is larger: 3/5 of 45 or 2/3 of 39? Show both calculations.`,
            answer: `3/5 of 45 = 27 is larger than 2/3 of 39 = 26 (by 1)`,
            topicTag: "Fractions",
            modality: "text",
          },
          {
            prompt: `Spot the mistake: Maeve thinks 0.45 is bigger than 0.6 because 45 > 6. Explain using tenths and hundredths.`,
            answer: `0.6 = 6 tenths (60 hundredths), whereas 0.45 = 4 tenths and 5 hundredths (45 hundredths)`,
            topicTag: "Decimals",
            modality: "text",
          },
          {
            prompt: `Orla spends 2/5 of her £30 birthday money on a game. How much money does she have LEFT?`,
            answer: `£18 (she spent £12; 3/5 left = £18)`,
            topicTag: "Fractions",
            modality: "text",
          },
        ],
      };

    case "time-clocks":
      return {
        core: [
          {
            prompt: `Read this analogue clock. Write the time in words and digital format.`,
            answer: `Quarter past ${7 + (shift % 4)} (${7 + (shift % 4)}:15)`,
            topicTag: "Time & Clocks",
            modality: "visual",
            visual: { type: "clock", hour: 7 + (shift % 4), minute: 15 },
          },
          {
            prompt: `What time is shown on this clock?`,
            answer: `Quarter to ${10 + (shift % 2)} (${9 + (shift % 2)}:45)`,
            topicTag: "Time & Clocks",
            modality: "visual",
            visual: { type: "clock", hour: 9 + (shift % 2), minute: 45 },
          },
          {
            prompt: `A bus leaves Belfast at 09:35 and arrives at 10:20. How long is the journey?`,
            answer: `45 minutes`,
            topicTag: "Time & Clocks",
            modality: "text",
          },
          {
            prompt: `Convert 3:40 pm into 24-hour clock format.`,
            answer: `15:40`,
            topicTag: "Time & Clocks",
            modality: "text",
          },
          {
            prompt: `How many minutes are in 2 hours and 15 minutes?`,
            answer: `135 minutes`,
            topicTag: "Time & Clocks",
            modality: "text",
          },
          {
            prompt: `School assembly starts at 09:20 and lasts 35 minutes. When does it finish?`,
            answer: `09:55`,
            topicTag: "Time & Clocks",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `A train departs at 14:45 and the journey takes 1 hour 35 minutes. What time does it arrive?`,
            answer: `16:20`,
            topicTag: "Time & Clocks",
            modality: "text",
          },
          {
            prompt: `Spot the mistake: A pupil looked at the clock showing quarter to 4 and wrote 4:45. Explain what went wrong.`,
            answer: `Quarter to 4 is 15 minutes BEFORE 4 o'clock, so the digital time is 3:45`,
            topicTag: "Time & Clocks",
            modality: "text",
          },
          {
            prompt: `Swimming starts at 11:50 and ends at 12:35. How many minutes is the lesson?`,
            answer: `45 minutes (10 mins to 12:00 + 35 mins)`,
            topicTag: "Time & Clocks",
            modality: "text",
          },
        ],
      };

    case "uk-money":
      return {
        core: [
          {
            prompt: `Count these UK coins to find the total amount.`,
            answer: `£1.35`,
            topicTag: "UK Money (£/p)",
            modality: "visual",
            visual: { type: "uk-coins", coins: ["£1", "20p", "10p", "5p"] },
          },
          {
            prompt: `A snack costs ${65 + shift * 5}p. How much change do you get from £1?`,
            answer: `${35 - shift * 5}p`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
          {
            prompt: `Calculate: £5.00 − £2.${65 + shift * 5} = ?`,
            answer: `£${(2.35 - shift * 0.05).toFixed(2)}`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
          {
            prompt: `Three identical books cost £13.50 in total. What does one book cost?`,
            answer: `£4.50`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
          {
            prompt: `How many 20p coins make £2.00?`,
            answer: `10 coins`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
          {
            prompt: `Add: £3.45 + £1.85 = ?`,
            answer: `£5.30`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `A school shop sells notebooks at £1.35 and pens at 65p. Ciarán buys 3 notebooks and 2 pens with a £10 note. What is his change?`,
            answer: `£4.65 (spent £4.05 + £1.30 = £5.35)`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
          {
            prompt: `Spot the mistake: Finn wrote £1 and 5p as £1.50. What is the difference between £1.50 and £1.05?`,
            answer: `45p (£1.05 needs a zero placeholder in the tenths column)`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
          {
            prompt: `What is the fewest number of UK coins needed to make 88p?`,
            answer: `6 coins (50p + 20p + 10p + 5p + 2p + 1p)`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
        ],
      };

    case "area-perimeter":
      return {
        core: [
          {
            prompt: `Find BOTH the area and the perimeter of this rectangle.`,
            answer: `Area ${(9 + shift) * 6} cm², Perimeter ${30 + shift * 2} cm`,
            topicTag: "Area & Perimeter",
            modality: "visual",
            visual: { type: "shape", shape: "rectangle", dimensionLabels: [`${9 + shift} cm`, "6 cm"] },
          },
          {
            prompt: `A rectangle has an area of 48 cm² and a width of 6 cm. What is its length?`,
            answer: `8 cm`,
            topicTag: "Area & Perimeter",
            modality: "text",
          },
          {
            prompt: `A square has a perimeter of ${32 + shift * 4} cm. What is its area?`,
            answer: `${(8 + shift) * (8 + shift)} cm²`,
            topicTag: "Area & Perimeter",
            modality: "text",
          },
          {
            prompt: `Calculate the perimeter of a regular pentagon with sides of 7 cm.`,
            answer: `35 cm (5 × 7 cm)`,
            topicTag: "Area & Perimeter",
            modality: "visual",
            visual: { type: "shape", shape: "pentagon" },
          },
          {
            prompt: `A square tile has an area of 36 cm². What is the length of one side?`,
            answer: `6 cm (6 × 6 = 36)`,
            topicTag: "Area & Perimeter",
            modality: "text",
          },
          {
            prompt: `Find the perimeter of a rectangle measuring 11 m by 4 m.`,
            answer: `30 m (11 + 4 + 11 + 4)`,
            topicTag: "Area & Perimeter",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `A rectangular garden measures 12 m by 7 m. Grass seed costs £4 per 10 m² (whole bags only). What is the total cost?`,
            answer: `Area = 84 m², needs 9 bags × £4 = £36`,
            topicTag: "Area & Perimeter",
            modality: "hybrid",
            visual: { type: "shape", shape: "rectangle", dimensionLabels: ["12 m", "7 m"] },
          },
          {
            prompt: `Two different rectangles both have an area of 24 cm². Give their side lengths and check if they have the same perimeter.`,
            answer: `e.g. 6 cm × 4 cm (P = 20 cm) and 8 cm × 3 cm (P = 22 cm) — same area, different perimeter`,
            topicTag: "Area & Perimeter",
            modality: "text",
          },
          {
            prompt: `Spot the mistake: To find the perimeter of a 9 cm by 4 cm rectangle, Liam calculated 9 + 4 = 13 cm. What did he miss?`,
            answer: `He only added 2 sides instead of all 4; the true perimeter is 26 cm`,
            topicTag: "Area & Perimeter",
            modality: "text",
          },
        ],
      };

    case "metric-measures":
      return {
        core: [
          {
            prompt: `Read the measuring jug: how much more water is needed to reach 1 litre (1000 ml)?`,
            answer: `${350 - shift * 50} ml`,
            topicTag: "Capacity (ml / l)",
            modality: "hybrid",
            visual: { type: "measure", kind: "jug", value: 650 + shift * 50, max: 1000, unit: "ml", hideReading: true },
          },
          {
            prompt: `Read the weighing scales: express this mass in kilograms.`,
            answer: `${((500 + shift * 250) / 1000).toFixed(2)} kg`,
            topicTag: "Mass (g / kg)",
            modality: "visual",
            visual: { type: "measure", kind: "scale", value: 500 + shift * 250, max: 1000, unit: "g", label: "Flour Bag", hideReading: true },
          },
          {
            prompt: `How many centimetres are in ${(3.4 + shift * 0.5).toFixed(1)} m?`,
            answer: `${Math.round((3.4 + shift * 0.5) * 100)} cm`,
            topicTag: "Length (cm / m)",
            modality: "text",
          },
          {
            prompt: `Measure the green ribbon on this ruler.`,
            answer: `${8 + shift} cm`,
            topicTag: "Length (cm / m)",
            modality: "visual",
            visual: { type: "measure", kind: "ruler", value: 8 + shift, max: 15, unit: "cm", label: "Ribbon", hideReading: true },
          },
          {
            prompt: `Order from smallest to largest: 0.7 m, 65 cm, 1.2 m, 850 mm.`,
            answer: `65 cm, 0.7 m, 850 mm, 1.2 m`,
            topicTag: "Length (cm / m)",
            modality: "text",
          },
          {
            prompt: `Convert 2,450 g into kilograms.`,
            answer: `2.45 kg`,
            topicTag: "Mass (g / kg)",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `A sports day track is 400 m long. Aoife runs 3.5 laps. How many kilometres has she run?`,
            answer: `1.4 km (1,400 m)`,
            topicTag: "Length (cm / m)",
            modality: "text",
          },
          {
            prompt: `A wooden plank is 2 m long. Seán saws off ${65 + shift * 10} cm. How many cm remain?`,
            answer: `${135 - shift * 10} cm`,
            topicTag: "Length (cm / m)",
            modality: "text",
          },
          {
            prompt: `Three parcels weigh 450 g, 350 g and 250 g. Is their total more or less than 1 kg? By how much?`,
            answer: `More than 1 kg by 50 g (total 1,050 g)`,
            topicTag: "Mass (g / kg)",
            modality: "text",
          },
        ],
      };

    case "mult-div":
      return {
        core: [
          {
            prompt: `Calculate: ${234 + shift * 10} × 4 = ?`,
            answer: `${(234 + shift * 10) * 4}`,
            topicTag: "Multiplication",
            modality: "text",
          },
          {
            prompt: `Calculate: ${426 + shift * 3} ÷ 3 = ?`,
            answer: `${142 + shift}`,
            topicTag: "Division",
            modality: "text",
          },
          {
            prompt: `Calculate: ${7 + shift} × 8 = ?`,
            answer: `${(7 + shift) * 8}`,
            topicTag: "Times Tables",
            modality: "text",
          },
          {
            prompt: `What is ${3600 + shift * 100} ÷ 100?`,
            answer: `${36 + shift}`,
            topicTag: "Division",
            modality: "text",
          },
          {
            prompt: `Use partitioning to work out: ${26 + shift * 2} × 5 = ?`,
            answer: `${(26 + shift * 2) * 5}`,
            topicTag: "Multiplication",
            modality: "text",
          },
          {
            prompt: `List all the factors of 24.`,
            answer: `1, 2, 3, 4, 6, 8, 12, 24`,
            topicTag: "Multiplication & Division",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `38 pupils are going on a trip in minibuses that hold 8 pupils each. How many minibuses are needed so everyone can go?`,
            answer: `5 minibuses (4 full minibuses hold 32, plus 1 more for the remaining 6 pupils)`,
            topicTag: "Division",
            modality: "text",
          },
          {
            prompt: `If 14 × 6 = 84, explain how you can quickly work out 14 × 12 and 840 ÷ 6.`,
            answer: `14 × 12 = 168 (double 84); 840 ÷ 6 = 140 (ten times 14)`,
            topicTag: "Multiplication & Division",
            modality: "text",
          },
          {
            prompt: `Spot the mistake: For 34 × 5, Sam wrote 3 × 5 = 15 and 4 × 5 = 20, then 15 + 20 = 35. Fix his working.`,
            answer: `The 3 stands for 30, not 3: 30 × 5 = 150, plus 4 × 5 = 20 gives 170`,
            topicTag: "Multiplication",
            modality: "text",
          },
        ],
      };

    case "column-add-sub":
      return {
        core: [
          {
            prompt: `Calculate with exchange: ${252 + shift * 10} − 127 = ?`,
            answer: `${125 + shift * 10}`,
            topicTag: "Column Subtraction",
            modality: "text",
          },
          {
            prompt: `Calculate with carrying: ${168 + shift * 10} + 157 = ?`,
            answer: `${325 + shift * 10}`,
            topicTag: "Column Addition",
            modality: "text",
          },
          {
            prompt: `Find the missing part on this bar model.`,
            answer: `${125 + shift * 10}`,
            topicTag: "Part-Whole",
            modality: "visual",
            visual: { type: "bar-model", whole: 252 + shift * 10, parts: [127, "?"] },
          },
          {
            prompt: `Subtract across a zero: ${403 + shift} − 158 = ?`,
            answer: `${245 + shift}`,
            topicTag: "Column Subtraction",
            modality: "text",
          },
          {
            prompt: `Calculate: ${510 + shift * 10} − 235 = ?`,
            answer: `${275 + shift * 10}`,
            topicTag: "Column Subtraction",
            modality: "text",
          },
          {
            prompt: `Fill in the missing digit: 2_6 + 130 = 386`,
            answer: `5 (256 + 130 = 386)`,
            topicTag: "Column Addition",
            modality: "text",
          },
        ],
        stretch: [
          {
            prompt: `Spot the mistake: Eoin worked out 302 − 147 and wrote 245. Explain his mistake and find the true answer.`,
            answer: `He did not exchange from the hundreds across the 0 tens; true answer is 155`,
            topicTag: "Column Subtraction",
            modality: "text",
          },
          {
            prompt: `Use the digits 2, 5 and 8 once each to make the largest even 3-digit number, then subtract 199.`,
            answer: `852 − 199 = 653`,
            topicTag: "Column Subtraction",
            modality: "text",
          },
          {
            prompt: `Two numbers add to make 500. One number is 237. What is the other number?`,
            answer: `263`,
            topicTag: "Mental Calculation",
            modality: "hybrid",
            visual: { type: "bar-model", whole: 500, parts: [237, "?"] },
          },
        ],
      };

    case "place-value":
      return {
        core: [
          {
            prompt: `What 3-digit number is shown by these Base-10 blocks?`,
            answer: `${246 + shift * 10}`,
            topicTag: "Place Value",
            modality: "visual",
            visual: { type: "base-10", hundreds: 2, tens: 4 + shift, ones: 6 },
          },
          {
            prompt: `What is the value of the digit 6 in ${3642 + shift * 1000}?`,
            answer: `600 (6 hundreds)`,
            topicTag: "Place Value",
            modality: "text",
          },
          {
            prompt: `Partition ${348 + shift * 10} into Hundreds, Tens and Ones.`,
            answer: `300 + ${40 + shift * 10} + 8`,
            topicTag: "Place Value",
            modality: "text",
          },
          {
            prompt: `Round ${4682 + shift * 100} to the nearest 100.`,
            answer: `${4700 + shift * 100}`,
            topicTag: "Rounding",
            modality: "text",
          },
          {
            prompt: `What is 100 more than ${295 + shift * 10}?`,
            answer: `${395 + shift * 10}`,
            topicTag: "Place Value",
            modality: "text",
          },
          {
            prompt: `Use the number line jump: what number do you land on?`,
            answer: `${420 + shift * 10}`,
            topicTag: "Place Value",
            modality: "visual",
            visual: {
              type: "number-line",
              min: 380,
              max: 460,
              step: 20,
              start: 385,
              jump: 35 + shift * 10,
              mystery: true,
            },
          },
        ],
        stretch: [
          {
            prompt: `What is the largest 4-digit even number you can make using the digits 3, 7, 0 and 4 once each?`,
            answer: `7,430`,
            topicTag: "Place Value",
            modality: "text",
          },
          {
            prompt: `A number rounds to 500 to the nearest 100. What is the smallest whole number it could be?`,
            answer: `450`,
            topicTag: "Rounding",
            modality: "text",
          },
          {
            prompt: `Spot the mistake: A pupil wrote "four hundred and seven" as 47. Explain why the zero placeholder matters.`,
            answer: `407 has 4 hundreds, 0 tens and 7 ones; without the 0 in the tens column it becomes 47`,
            topicTag: "Place Value",
            modality: "text",
          },
        ],
      };

    case "early-number":
    default:
      return {
        core: [
          {
            prompt: `Use the ten-frames to bridge through 10: ${8 + (shift % 2)} + 5 = ?`,
            answer: `${13 + (shift % 2)}`,
            topicTag: "Bridging 10",
            modality: "visual",
            visual: { type: "ten-frame", red: 8 + (shift % 2), yellow: 5, frames: 2 },
          },
          {
            prompt: `Double ${24 + shift * 2} by partitioning tens and ones.`,
            answer: `${48 + shift * 4}`,
            topicTag: "Doubles & Halves",
            modality: "text",
          },
          {
            prompt: `Find the missing number bond to 20 on this bar model.`,
            answer: `${7 + shift}`,
            topicTag: "Number Bonds",
            modality: "visual",
            visual: { type: "bar-model", whole: 20, parts: [13 - shift, "?"] },
          },
          {
            prompt: `Half of ${36 + shift * 4} = ?`,
            answer: `${18 + shift * 2}`,
            topicTag: "Doubles & Halves",
            modality: "text",
          },
          {
            prompt: `What number is 10 less than ${83 + shift * 5}?`,
            answer: `${73 + shift * 5}`,
            topicTag: "Place Value",
            modality: "text",
          },
          {
            prompt: `Follow the jump on the number line: what number do you land on?`,
            answer: `${14 + shift}`,
            topicTag: "Number Line Jumps",
            modality: "visual",
            visual: { type: "number-line", min: 0, max: 20, step: 2, start: 8, jump: 6 + shift, mystery: true },
          },
        ],
        stretch: [
          {
            prompt: `Explain how knowing 7 + 3 = 10 helps you work out 7 + 6 quickly in your head.`,
            answer: `Split 6 into 3 + 3: do 7 + 3 = 10, then 10 + 3 = 13`,
            topicTag: "Bridging 10",
            modality: "text",
          },
          {
            prompt: `I think of a number, double it, and get 30. What number did I start with?`,
            answer: `15 (half of 30)`,
            topicTag: "Doubles & Halves",
            modality: "text",
          },
          {
            prompt: `Sam has 19 stickers and gives 7 away. Use bridging through 10 to find how many he has left.`,
            answer: `12 stickers`,
            topicTag: "Mental Calculation",
            modality: "text",
          },
        ],
      };
  }
}

/**
 * Pool of varied Prior-Topic retrieval questions tagged by topic key so we can
 * strictly EXCLUDE today's topic(s) and rotate cleanly across Mon / Wed / Fri.
 */
function buildPriorTopicPool(
  excludedTopics: Set<EvaluationTopicKey>,
  band: GroupYearBand,
  dayIdx: number
): TopicQuestionSpec[] {
  const isLower = band === "lower";
  const shift = dayIdx % 3;

  const candidates: Array<{ topic: EvaluationTopicKey; spec: TopicQuestionSpec }> = isLower
    ? [
        {
          topic: "place-value",
          spec: {
            prompt: `What is 100 more than ${245 + shift * 20}?`,
            answer: `${345 + shift * 20}`,
            topicTag: "Place Value",
            modality: "text",
          },
        },
        {
          topic: "early-number",
          spec: {
            prompt: `Double ${24 + shift * 2}.`,
            answer: `${48 + shift * 4}`,
            topicTag: "Doubles & Halves",
            modality: "text",
          },
        },
        {
          topic: "uk-money",
          spec: {
            prompt: `How much money is shown by these coins?`,
            answer: `85p`,
            topicTag: "UK Money (£/p)",
            modality: "visual",
            visual: { type: "uk-coins", coins: ["50p", "20p", "10p", "5p"] },
          },
        },
        {
          topic: "time-clocks",
          spec: {
            prompt: `What time is shown on this analogue clock?`,
            answer: `Quarter past ${4 + shift} (${4 + shift}:15)`,
            topicTag: "Time & Clocks",
            modality: "visual",
            visual: { type: "clock", hour: 4 + shift, minute: 15 },
          },
        },
        {
          topic: "fractions-decimals",
          spec: {
            prompt: `What fraction of this bar is shaded?`,
            answer: `3/4`,
            topicTag: "Fractions",
            modality: "visual",
            visual: { type: "fraction-bar", totalParts: 4, shadedParts: 3 },
          },
        },
        {
          topic: "shape-properties",
          spec: {
            prompt: `How many straight sides and vertices does a hexagon have?`,
            answer: `6 sides and 6 vertices`,
            topicTag: "2D Shapes",
            modality: "visual",
            visual: { type: "shape", shape: "hexagon" },
          },
        },
        {
          topic: "metric-measures",
          spec: {
            prompt: `How many centimetres are in 1 m 30 cm?`,
            answer: `130 cm`,
            topicTag: "Length (cm / m)",
            modality: "text",
          },
        },
        {
          topic: "mult-div",
          spec: {
            prompt: `Calculate: ${4 + shift} × 5 = ?`,
            answer: `${(4 + shift) * 5}`,
            topicTag: "Times Tables",
            modality: "text",
          },
        },
        {
          topic: "handling-data",
          spec: {
            prompt: `In a pictogram where 1 star = 2 pupils, how many pupils are shown by 4 stars?`,
            answer: `8 pupils`,
            topicTag: "Pictograms",
            modality: "text",
          },
        },
        {
          topic: "column-add-sub",
          spec: {
            prompt: `Calculate: ${64 + shift * 5} − 19 = ?`,
            answer: `${45 + shift * 5}`,
            topicTag: "Mental Calculation",
            modality: "text",
          },
        },
      ]
    : [
        {
          topic: "fractions-decimals",
          spec: {
            prompt: `Find 3/4 of £${24 + shift * 4}.`,
            answer: `£${((24 + shift * 4) * 3) / 4}`,
            topicTag: "Fractions of Amounts",
            modality: "hybrid",
            visual: {
              type: "fraction-bar",
              totalParts: 4,
              shadedParts: 3,
              label: `Whole = £${24 + shift * 4}`,
            },
          },
        },
        {
          topic: "uk-money",
          spec: {
            prompt: `Calculate: £5.00 − £2.${65 + shift * 5} = ?`,
            answer: `£${(2.35 - shift * 0.05).toFixed(2)}`,
            topicTag: "UK Money (£/p)",
            modality: "text",
          },
        },
        {
          topic: "metric-measures",
          spec: {
            prompt: `A track is 400 m long. How far in kilometres is 3.5 laps?`,
            answer: `1.4 km (1,400 m)`,
            topicTag: "Measures Multi-Step",
            modality: "text",
          },
        },
        {
          topic: "mult-div",
          spec: {
            prompt: `Calculate: ${7 + shift} × 8 = ?`,
            answer: `${(7 + shift) * 8}`,
            topicTag: "Times Tables",
            modality: "text",
          },
        },
        {
          topic: "place-value",
          spec: {
            prompt: `Round ${4682 + shift * 100} to the nearest 100.`,
            answer: `${4700 + shift * 100}`,
            topicTag: "Rounding",
            modality: "text",
          },
        },
        {
          topic: "time-clocks",
          spec: {
            prompt: `What time is shown on this clock in 12-hour digital format?`,
            answer: `${10 + (shift % 2)}:20`,
            topicTag: "Time & Clocks",
            modality: "visual",
            visual: { type: "clock", hour: 10 + (shift % 2), minute: 20 },
          },
        },
        {
          topic: "area-perimeter",
          spec: {
            prompt: `A rectangle measures 9 cm by 4 cm. What is its perimeter?`,
            answer: `26 cm`,
            topicTag: "Area & Perimeter",
            modality: "visual",
            visual: { type: "shape", shape: "rectangle", dimensionLabels: ["9 cm", "4 cm"] },
          },
        },
        {
          topic: "shape-properties",
          spec: {
            prompt: `How many vertices does a cuboid have?`,
            answer: `8 vertices`,
            topicTag: "3D Shapes",
            modality: "visual",
            visual: { type: "shape", shape: "cuboid" },
          },
        },
        {
          topic: "column-add-sub",
          spec: {
            prompt: `Calculate with exchange: ${252 + shift * 10} − 127 = ?`,
            answer: `${125 + shift * 10}`,
            topicTag: "Column Subtraction",
            modality: "text",
          },
        },
        {
          topic: "ratio-percent",
          spec: {
            prompt: `Find 10% of £${90 + shift * 20}.`,
            answer: `£${9 + shift * 2}`,
            topicTag: "Percentages",
            modality: "text",
          },
        },
      ];

  const eligible = candidates
    .filter((c) => !excludedTopics.has(c.topic))
    .map((c) => c.spec);

  // Rotate starting offset deterministically per day so Mon / Wed / Fri feel fresh
  if (eligible.length === 0) return [];
  const offset = (dayIdx * 2) % eligible.length;
  const rotated = [...eligible.slice(offset), ...eligible.slice(0, offset)];
  return rotated.slice(0, 7);
}

/**
 * Builds a per-day, topic-scoped starter question bank strictly aligned to
 * the selected day's lesson title, objective, strand, and group year band.
 */
export function buildPerDayTopicQuestionBank(
  group: Pick<SupportGroup, "name" | "currentFocus" | "pupils"> & { id?: string },
  lesson: Pick<LessonPlan, "title" | "targetStrand" | "day"> &
    Partial<Pick<LessonPlan, "recommendedTool" | "niObjective">>,
  _sessionLogs: SessionLogEntry[] = [],
  dayIdx = 0
): SpiralQuestionBank {
  const { band } = resolveGroupYearBand(group);
  const shift = dayIdx % 3;
  const daySlug = (lesson.day ?? `d${dayIdx}`).toLowerCase();
  const groupSlug =
    group.id ??
    group.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 14);
  const uid = (section: string, idx: number) =>
    `sq-${groupSlug}-${daySlug}-${section}-${idx}`;

  const primaryTopic = detectEvaluationTopic(
    lesson.title,
    lesson.targetStrand,
    lesson.recommendedTool,
    lesson.niObjective,
    band
  );
  const secondaryTopic = detectSecondaryTopic(primaryTopic, lesson);

  const primaryPair = getTopicBank(primaryTopic, band, shift);
  let coreSpecs = [...primaryPair.core];
  let stretchSpecs = [...primaryPair.stretch];

  // If the day's lesson genuinely combines two topics (e.g., "Diagonal Symmetry & Ratio/%"),
  // blend balanced items from both topics cleanly into Today's Topic!
  if (secondaryTopic) {
    const secondaryPair = getTopicBank(secondaryTopic, band, shift);
    coreSpecs = [...primaryPair.core.slice(0, 4), ...secondaryPair.core.slice(0, 4)];
    stretchSpecs = [
      ...primaryPair.stretch.slice(0, 2),
      ...secondaryPair.stretch.slice(0, 2),
    ];
  }

  const excluded = new Set<EvaluationTopicKey>([primaryTopic]);
  if (secondaryTopic) excluded.add(secondaryTopic);

  const warmupSpecs = buildPriorTopicPool(excluded, band, dayIdx);

  const toQuestions = (
    specs: TopicQuestionSpec[],
    section: SpiralQuestion["section"]
  ): SpiralQuestion[] =>
    specs.map((spec, idx) => ({
      id: uid(section, idx + 1),
      prompt: spec.prompt,
      answer: spec.answer,
      topicTag: spec.topicTag,
      section,
      modality: spec.modality ?? (spec.visual ? "hybrid" : "text"),
      ...(spec.visual ? { visual: spec.visual } : {}),
    }));

  return {
    warmupRetrieval: toQuestions(warmupSpecs, "warmupRetrieval"),
    coreFocus: toQuestions(coreSpecs, "coreFocus"),
    stretchReasoning: toQuestions(stretchSpecs, "stretchReasoning"),
    updatedAt: new Date().toISOString(),
    generatedByAI: false,
  };
}

/**
 * Resolves the active day's question bank cleanly:
 * - Preserves AI-generated banks (`generatedByAI: true`), re-scoping any misfiled off-topic
 *   questions from Today's Topic into Prior Topics so Today's Topic stays 100% faithful to the active day.
 * - Replaces legacy non-AI static banks with our fresh per-day topic-scoped bank automatically
 *   without touching or breaking any localStorage keys.
 */
export function resolveDayQuestionBank(
  group: SupportGroup,
  lesson: LessonPlan,
  sessionLogs: SessionLogEntry[],
  dayIdx: number
): SpiralQuestionBank {
  const existing = lesson.questionBank;
  if (!existing || !existing.generatedByAI) {
    return buildPerDayTopicQuestionBank(group, lesson, sessionLogs, dayIdx);
  }

  // For AI-generated banks, verify that Today's Topic questions genuinely align with today's lesson
  const { band } = resolveGroupYearBand(group);
  const primaryTopic = detectEvaluationTopic(
    lesson.title,
    lesson.targetStrand,
    lesson.recommendedTool,
    lesson.niObjective,
    band
  );
  const secondaryTopic = detectSecondaryTopic(primaryTopic, lesson);
  const allowedTodayTopics = new Set<EvaluationTopicKey>([primaryTopic]);
  if (secondaryTopic) allowedTodayTopics.add(secondaryTopic);

  // Closely related topic families that legitimately belong together inside Today's Topic
  if (primaryTopic === "coordinates-compass" || primaryTopic === "symmetry") {
    allowedTodayTopics.add("shape-properties");
    allowedTodayTopics.add("angles");
  }
  if (primaryTopic === "ratio-percent") {
    allowedTodayTopics.add("fractions-decimals");
  }
  if (primaryTopic === "handling-data") {
    allowedTodayTopics.add("ratio-percent");
  }
  if (primaryTopic === "column-add-sub" || primaryTopic === "early-number") {
    allowedTodayTopics.add("place-value");
  }

  const keptCore: SpiralQuestion[] = [];
  const keptStretch: SpiralQuestion[] = [];
  const movedToPrior: SpiralQuestion[] = [];

  const classify = (q: SpiralQuestion, bucket: "core" | "stretch") => {
    const qTopic = detectEvaluationTopic(
      `${q.prompt} ${q.topicTag ?? ""}`,
      undefined,
      undefined,
      undefined,
      band
    );
    if (allowedTodayTopics.has(qTopic)) {
      if (bucket === "core") keptCore.push(q);
      else keptStretch.push(q);
    } else {
      movedToPrior.push({ ...q, section: "warmupRetrieval" });
    }
  };

  existing.coreFocus.forEach((q) => classify(q, "core"));
  existing.stretchReasoning.forEach((q) => classify(q, "stretch"));

  // Safety guard: if an AI bank had broad creative wording, keep at least the starter topic bank if < 3 matched
  if (keptCore.length + keptStretch.length < 3) {
    return buildPerDayTopicQuestionBank(group, lesson, sessionLogs, dayIdx);
  }

  return {
    ...existing,
    warmupRetrieval: [...existing.warmupRetrieval, ...movedToPrior],
    coreFocus: keptCore,
    stretchReasoning: keptStretch,
  };
}
