import React, { useEffect, useState } from "react";
import {
  Box,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FlipHorizontal,
  Grid,
  RotateCcw,
  RotateCw,
  Shapes,
  Triangle,
} from "lucide-react";
import { LessonVisualConfig } from "../../types";

interface ShapeSpaceToolProps {
  config?: LessonVisualConfig;
}

// ===========================================================================
// 1. INTERACTIVE 2D & 3D SHAPE EXPLORER (WITH SIDES, VERTICES, RIGHT ANGLES & 3D NETS)
// ===========================================================================
interface Shape2DDef {
  id: string;
  name: string;
  sides: number;
  vertices: number;
  rightAngles: number;
  linesOfSymmetry: string;
  points: Array<[number, number]>; // empty for circle
  rightAngleIndices?: number[];
  note: string;
}

const SHAPES_2D: Shape2DDef[] = [
  {
    id: "square",
    name: "Square",
    sides: 4,
    vertices: 4,
    rightAngles: 4,
    linesOfSymmetry: "4",
    points: [
      [110, 60],
      [270, 60],
      [270, 220],
      [110, 220],
    ],
    rightAngleIndices: [0, 1, 2, 3],
    note: "4 equal straight sides and 4 right angles (90°).",
  },
  {
    id: "rectangle",
    name: "Rectangle",
    sides: 4,
    vertices: 4,
    rightAngles: 4,
    linesOfSymmetry: "2",
    points: [
      [75, 75],
      [305, 75],
      [305, 205],
      [75, 205],
    ],
    rightAngleIndices: [0, 1, 2, 3],
    note: "Opposite sides are equal and parallel; 4 right angles.",
  },
  {
    id: "equilateral-triangle",
    name: "Equilateral Triangle",
    sides: 3,
    vertices: 3,
    rightAngles: 0,
    linesOfSymmetry: "3",
    points: [
      [190, 48],
      [295, 228],
      [85, 228],
    ],
    note: "3 equal sides and 3 equal acute angles (60° each).",
  },
  {
    id: "right-triangle",
    name: "Right-Angled Triangle",
    sides: 3,
    vertices: 3,
    rightAngles: 1,
    linesOfSymmetry: "0 (or 1 if isosceles)",
    points: [
      [100, 56],
      [290, 224],
      [100, 224],
    ],
    rightAngleIndices: [2],
    note: "Has 1 right angle (90°) and 2 acute angles.",
  },
  {
    id: "pentagon",
    name: "Regular Pentagon",
    sides: 5,
    vertices: 5,
    rightAngles: 0,
    linesOfSymmetry: "5",
    points: [
      [190, 45],
      [285, 114],
      [249, 226],
      [131, 226],
      [95, 114],
    ],
    note: "5 equal sides and 5 obtuse interior angles (108°).",
  },
  {
    id: "hexagon",
    name: "Regular Hexagon",
    sides: 6,
    vertices: 6,
    rightAngles: 0,
    linesOfSymmetry: "6",
    points: [
      [190, 45],
      [276, 95],
      [276, 195],
      [190, 245],
      [104, 195],
      [104, 95],
    ],
    note: "6 equal sides, 6 vertices, and 3 pairs of parallel sides.",
  },
  {
    id: "octagon",
    name: "Regular Octagon",
    sides: 8,
    vertices: 8,
    rightAngles: 0,
    linesOfSymmetry: "8",
    points: [
      [152, 48],
      [228, 48],
      [282, 102],
      [282, 178],
      [228, 232],
      [152, 232],
      [98, 178],
      [98, 102],
    ],
    note: "8 equal straight sides and 8 vertices (like a Stop sign).",
  },
  {
    id: "circle",
    name: "Circle",
    sides: 1,
    vertices: 0,
    rightAngles: 0,
    linesOfSymmetry: "Infinite",
    points: [],
    note: "1 continuous curved edge and 0 vertices.",
  },
];

interface Shape3DDef {
  id: string;
  name: string;
  faces: string;
  edges: number;
  vertices: number;
  hasNet: boolean;
  note: string;
}

const SHAPES_3D: Shape3DDef[] = [
  {
    id: "cube",
    name: "Cube",
    faces: "6 square faces",
    edges: 12,
    vertices: 8,
    hasNet: true,
    note: "All 6 faces are congruent squares meeting at right angles.",
  },
  {
    id: "cuboid",
    name: "Cuboid",
    faces: "6 rectangular faces",
    edges: 12,
    vertices: 8,
    hasNet: true,
    note: "3 pairs of identical opposite rectangular faces (like a cereal box).",
  },
  {
    id: "square-pyramid",
    name: "Square-Based Pyramid",
    faces: "5 (1 square, 4 triangular)",
    edges: 8,
    vertices: 5,
    hasNet: true,
    note: "1 square base and 4 triangular faces meeting at the apex.",
  },
  {
    id: "triangular-prism",
    name: "Triangular Prism",
    faces: "5 (2 triangular, 3 rectangular)",
    edges: 9,
    vertices: 6,
    hasNet: true,
    note: "Two identical triangular ends joined by 3 rectangular faces.",
  },
  {
    id: "cylinder",
    name: "Cylinder",
    faces: "3 (2 flat circular, 1 curved)",
    edges: 2,
    vertices: 0,
    hasNet: true,
    note: "Rolls smoothly on its curved surface and stacks on its 2 flat circles.",
  },
  {
    id: "cone",
    name: "Cone",
    faces: "2 (1 flat circular, 1 curved)",
    edges: 1,
    vertices: 1,
    hasNet: true,
    note: "1 circular flat face tapering to 1 apex point.",
  },
  {
    id: "sphere",
    name: "Sphere",
    faces: "1 curved surface",
    edges: 0,
    vertices: 0,
    hasNet: false,
    note: "Perfectly round 3D solid with 0 edges and 0 vertices.",
  },
];

function renderRightAngleMarker(
  pts: Array<[number, number]>,
  idx: number
) {
  const n = pts.length;
  const [vx, vy] = pts[idx];
  const [px, py] = pts[(idx - 1 + n) % n];
  const [nx, ny] = pts[(idx + 1) % n];
  const d1 = Math.hypot(px - vx, py - vy) || 1;
  const d2 = Math.hypot(nx - vx, ny - vy) || 1;
  const size = 18;
  const u1x = ((px - vx) / d1) * size;
  const u1y = ((py - vy) / d1) * size;
  const u2x = ((nx - vx) / d2) * size;
  const u2y = ((ny - vy) / d2) * size;
  return (
    <path
      key={`ra-${idx}`}
      d={`M ${vx + u1x} ${vy + u1y} L ${vx + u1x + u2x} ${vy + u1y + u2y} L ${vx + u2x} ${vy + u2y}`}
      fill="none"
      stroke="#DC2626"
      strokeWidth="3"
    />
  );
}

function render3DSolidSvg(id: string, showLabels: boolean) {
  if (id === "cube") {
    return (
      <svg viewBox="0 0 380 280" className="w-full max-w-[360px]">
        {/* Back dashed edges */}
        <line x1="150" y1="55" x2="150" y2="175" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <line x1="150" y1="175" x2="270" y2="175" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <line x1="150" y1="175" x2="100" y2="225" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        {/* Top face */}
        <polygon points="100,105 150,55 270,55 220,105" fill="#99F6E4" fillOpacity="0.7" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Right face */}
        <polygon points="220,105 270,55 270,175 220,225" fill="#2DD4BF" fillOpacity="0.65" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Front face */}
        <polygon points="100,105 220,105 220,225 100,225" fill="#CCFBF1" fillOpacity="0.82" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        {showLabels && (
          <g>
            {[
              [100, 105], [220, 105], [220, 225], [100, 225],
              [150, 55], [270, 55], [270, 175], [150, 175],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="6" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
            ))}
            <text x="160" y="170" textAnchor="middle" className="fill-teal-950 text-[13px] font-extrabold">Front Face</text>
            <text x="315" y="115" textAnchor="middle" className="fill-slate-800 text-[12px] font-bold">Edge</text>
            <line x1="270" y1="115" x2="296" y2="115" stroke="#334155" strokeWidth="2" />
            <text x="64" y="96" textAnchor="middle" className="fill-rose-700 text-[12px] font-bold">Vertex</text>
          </g>
        )}
      </svg>
    );
  }
  if (id === "cuboid") {
    return (
      <svg viewBox="0 0 380 280" className="w-full max-w-[360px]">
        <line x1="120" y1="70" x2="120" y2="170" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <line x1="120" y1="170" x2="310" y2="170" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <line x1="120" y1="170" x2="65" y2="215" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <polygon points="65,115 120,70 310,70 255,115" fill="#BFDBFE" fillOpacity="0.75" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="255,115 310,70 310,170 255,215" fill="#60A5FA" fillOpacity="0.7" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="65,115 255,115 255,215 65,215" fill="#DBEAFE" fillOpacity="0.85" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        {showLabels &&
          [
            [65, 115], [255, 115], [255, 215], [65, 215],
            [120, 70], [310, 70], [310, 170], [120, 170],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="6" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
          ))}
      </svg>
    );
  }
  if (id === "square-pyramid") {
    return (
      <svg viewBox="0 0 380 280" className="w-full max-w-[360px]">
        <line x1="190" y1="44" x2="140" y2="176" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <line x1="140" y1="176" x2="292" y2="176" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <line x1="140" y1="176" x2="88" y2="226" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <polygon points="190,44 88,226 240,226" fill="#FEF08A" fillOpacity="0.85" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="190,44 240,226 292,176" fill="#FACC15" fillOpacity="0.75" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        {showLabels && (
          <g>
            {[
              [190, 44], [88, 226], [240, 226], [292, 176], [140, 176],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="6" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
            ))}
            <text x="190" y="30" textAnchor="middle" className="fill-rose-700 text-[12px] font-bold">Apex (Vertex)</text>
          </g>
        )}
      </svg>
    );
  }
  if (id === "triangular-prism") {
    return (
      <svg viewBox="0 0 380 280" className="w-full max-w-[360px]">
        <line x1="170" y1="172" x2="290" y2="172" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <line x1="170" y1="172" x2="88" y2="224" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <line x1="226" y1="62" x2="170" y2="172" stroke="#94A3B8" strokeWidth="2.5" strokeDasharray="6 5" />
        <polygon points="144,114 226,62 290,172 208,224" fill="#C7D2FE" fillOpacity="0.8" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="144,114 208,224 88,224" fill="#E0E7FF" fillOpacity="0.9" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        {showLabels &&
          [
            [144, 114], [208, 224], [88, 224], [226, 62], [290, 172], [170, 172],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="6" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
          ))}
      </svg>
    );
  }
  if (id === "cylinder") {
    return (
      <svg viewBox="0 0 380 280" className="w-full max-w-[360px]">
        <path d="M 110 74 L 110 206 A 80 26 0 0 0 270 206 L 270 74 Z" fill="#A7F3D0" stroke="#0F172A" strokeWidth="3.5" />
        <ellipse cx="190" cy="74" rx="80" ry="26" fill="#D1FAE5" stroke="#0F172A" strokeWidth="3.5" />
        <path d="M 110 206 A 80 26 0 0 1 270 206" fill="none" stroke="#64748B" strokeWidth="2.2" strokeDasharray="6 5" />
        {showLabels && (
          <>
            <text x="190" y="79" textAnchor="middle" className="fill-emerald-950 text-[12px] font-bold">Circular Flat Face</text>
            <text x="190" y="152" textAnchor="middle" className="fill-emerald-950 text-[13px] font-extrabold">Curved Surface</text>
          </>
        )}
      </svg>
    );
  }
  if (id === "cone") {
    return (
      <svg viewBox="0 0 380 280" className="w-full max-w-[360px]">
        <path d="M 190 48 L 106 208 A 84 26 0 0 0 274 208 Z" fill="#FED7AA" stroke="#0F172A" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M 106 208 A 84 26 0 0 1 274 208" fill="none" stroke="#64748B" strokeWidth="2.2" strokeDasharray="6 5" />
        {showLabels && (
          <>
            <circle cx="190" cy="48" r="6" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
            <text x="190" y="34" textAnchor="middle" className="fill-rose-700 text-[12px] font-bold">1 Apex Vertex</text>
            <text x="190" y="160" textAnchor="middle" className="fill-orange-950 text-[13px] font-extrabold">Curved Surface</text>
            <text x="190" y="250" textAnchor="middle" className="fill-slate-700 text-[12px] font-bold">1 Circular Base</text>
          </>
        )}
      </svg>
    );
  }
  // Sphere
  return (
    <svg viewBox="0 0 380 280" className="w-full max-w-[360px]">
      <defs>
        <radialGradient id="sphereGrad" cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0369A1" />
        </radialGradient>
      </defs>
      <circle cx="190" cy="140" r="96" fill="url(#sphereGrad)" stroke="#0F172A" strokeWidth="3.5" />
      <ellipse cx="190" cy="140" rx="96" ry="26" fill="none" stroke="#0F172A" strokeOpacity="0.4" strokeWidth="2.2" strokeDasharray="6 5" />
      {showLabels && (
        <text x="190" y="145" textAnchor="middle" className="fill-white text-[14px] font-extrabold">
          1 Continuous Curved Surface
        </text>
      )}
    </svg>
  );
}

function render3DNetSvg(id: string) {
  if (id === "cube") {
    const s = 54;
    const squares: Array<[number, number, string]> = [
      [130, 34, "Top"],
      [76, 88, "Left"],
      [130, 88, "Base"],
      [184, 88, "Right"],
      [238, 88, "Lid"],
      [130, 142, "Front"],
    ];
    return (
      <svg viewBox="0 0 380 240" className="w-full max-w-[360px]">
        {squares.map(([x, y, lbl], i) => (
          <g key={i}>
            <rect x={x} y={y} width={s} height={s} fill="#CCFBF1" stroke="#0F172A" strokeWidth="3" />
            <text x={x + s / 2} y={y + s / 2 + 5} textAnchor="middle" className="fill-teal-950 text-[11px] font-bold">
              {lbl}
            </text>
          </g>
        ))}
        <text x="190" y="222" textAnchor="middle" className="fill-slate-600 text-[12px] font-bold">
          Cube Net: 6 identical squares fold along edges
        </text>
      </svg>
    );
  }
  if (id === "cuboid") {
    return (
      <svg viewBox="0 0 380 240" className="w-full max-w-[360px]">
        <rect x="130" y="28" width="110" height="44" fill="#BFDBFE" stroke="#0F172A" strokeWidth="3" />
        <rect x="86" y="72" width="44" height="60" fill="#93C5FD" stroke="#0F172A" strokeWidth="3" />
        <rect x="130" y="72" width="110" height="60" fill="#DBEAFE" stroke="#0F172A" strokeWidth="3" />
        <rect x="240" y="72" width="44" height="60" fill="#93C5FD" stroke="#0F172A" strokeWidth="3" />
        <rect x="130" y="132" width="110" height="44" fill="#BFDBFE" stroke="#0F172A" strokeWidth="3" />
        <rect x="130" y="176" width="110" height="40" fill="#DBEAFE" stroke="#0F172A" strokeWidth="3" />
        <text x="185" y="106" textAnchor="middle" className="fill-blue-950 text-[12px] font-bold">Base</text>
      </svg>
    );
  }
  if (id === "square-pyramid") {
    return (
      <svg viewBox="0 0 380 250" className="w-full max-w-[360px]">
        <rect x="150" y="88" width="80" height="80" fill="#FEF08A" stroke="#0F172A" strokeWidth="3" />
        <polygon points="150,88 230,88 190,22" fill="#FDE047" stroke="#0F172A" strokeWidth="3" />
        <polygon points="150,168 230,168 190,234" fill="#FDE047" stroke="#0F172A" strokeWidth="3" />
        <polygon points="150,88 150,168 84,128" fill="#FDE047" stroke="#0F172A" strokeWidth="3" />
        <polygon points="230,88 230,168 296,128" fill="#FDE047" stroke="#0F172A" strokeWidth="3" />
        <text x="190" y="132" textAnchor="middle" className="fill-amber-950 text-[11px] font-bold">Square Base</text>
      </svg>
    );
  }
  if (id === "triangular-prism") {
    return (
      <svg viewBox="0 0 380 240" className="w-full max-w-[360px]">
        <rect x="82" y="78" width="72" height="90" fill="#C7D2FE" stroke="#0F172A" strokeWidth="3" />
        <rect x="154" y="78" width="72" height="90" fill="#E0E7FF" stroke="#0F172A" strokeWidth="3" />
        <rect x="226" y="78" width="72" height="90" fill="#C7D2FE" stroke="#0F172A" strokeWidth="3" />
        <polygon points="154,78 226,78 190,22" fill="#A5B4FC" stroke="#0F172A" strokeWidth="3" />
        <polygon points="154,168 226,168 190,224" fill="#A5B4FC" stroke="#0F172A" strokeWidth="3" />
      </svg>
    );
  }
  if (id === "cylinder") {
    return (
      <svg viewBox="0 0 380 250" className="w-full max-w-[360px]">
        <circle cx="190" cy="48" r="34" fill="#D1FAE5" stroke="#0F172A" strokeWidth="3" />
        <rect x="70" y="82" width="240" height="86" fill="#A7F3D0" stroke="#0F172A" strokeWidth="3" />
        <circle cx="190" cy="202" r="34" fill="#D1FAE5" stroke="#0F172A" strokeWidth="3" />
        <text x="190" y="130" textAnchor="middle" className="fill-emerald-950 text-[12px] font-bold">Curved Surface Unrolls to Rectangle</text>
      </svg>
    );
  }
  // Cone net
  return (
    <svg viewBox="0 0 380 250" className="w-full max-w-[360px]">
      <path d="M 190 120 L 96 62 A 110 110 0 0 1 284 62 Z" fill="#FED7AA" stroke="#0F172A" strokeWidth="3" />
      <circle cx="190" cy="176" r="46" fill="#FFEDD5" stroke="#0F172A" strokeWidth="3" />
      <text x="190" y="180" textAnchor="middle" className="fill-orange-950 text-[12px] font-bold">Circular Base</text>
    </svg>
  );
}

export function ShapeExplorerTool({ config }: ShapeSpaceToolProps) {
  const sCfg = config?.shapeExplorer;
  const sKey = JSON.stringify(sCfg ?? null);

  const [dimension, setDimension] = useState<"2D" | "3D">(sCfg?.dimension ?? "2D");
  const [selected2DId, setSelected2DId] = useState<string>(
    SHAPES_2D.some((s) => s.id === sCfg?.shapeId) ? sCfg!.shapeId! : "rectangle"
  );
  const [selected3DId, setSelected3DId] = useState<string>(
    SHAPES_3D.some((s) => s.id === sCfg?.shapeId) ? sCfg!.shapeId! : "cube"
  );
  const [showLabels, setShowLabels] = useState<boolean>(sCfg?.showLabels ?? true);
  const [showRightAngles, setShowRightAngles] = useState<boolean>(
    sCfg?.showRightAngles ?? true
  );
  const [showNet, setShowNet] = useState<boolean>(sCfg?.showNet ?? false);

  useEffect(() => {
    if (!sCfg) return;
    if (sCfg.dimension === "2D" || sCfg.dimension === "3D") setDimension(sCfg.dimension);
    if (sCfg.shapeId) {
      if (SHAPES_2D.some((s) => s.id === sCfg.shapeId)) setSelected2DId(sCfg.shapeId);
      if (SHAPES_3D.some((s) => s.id === sCfg.shapeId)) setSelected3DId(sCfg.shapeId);
    }
    if (typeof sCfg.showLabels === "boolean") setShowLabels(sCfg.showLabels);
    if (typeof sCfg.showRightAngles === "boolean") setShowRightAngles(sCfg.showRightAngles);
    if (typeof sCfg.showNet === "boolean") setShowNet(sCfg.showNet);
  }, [sKey]);

  const active2D = SHAPES_2D.find((s) => s.id === selected2DId) ?? SHAPES_2D[0];
  const active3D = SHAPES_3D.find((s) => s.id === selected3DId) ?? SHAPES_3D[0];

  return (
    <div className="space-y-5">
      {/* Top Mode & Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setDimension("2D")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
                dimension === "2D" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Shapes className="w-3.5 h-3.5" />
              2D Flat Shapes
            </button>
            <button
              type="button"
              onClick={() => setDimension("3D")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
                dimension === "3D" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D Solids &amp; Nets
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${
              showLabels
                ? "bg-teal-700 text-white border-teal-700"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {dimension === "2D" ? "Sides & Vertices" : "Vertices & Labels"}
          </button>

          {dimension === "2D" && (
            <button
              type="button"
              onClick={() => setShowRightAngles((v) => !v)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold ${
                showRightAngles
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-white text-slate-700 border-slate-300"
              }`}
            >
              Right Angles (90°)
            </button>
          )}

          {dimension === "3D" && active3D.hasNet && (
            <button
              type="button"
              onClick={() => setShowNet((v) => !v)}
              className={`px-3.5 py-2 rounded-xl border-2 text-xs font-bold ${
                showNet
                  ? "bg-amber-400 text-slate-950 border-amber-500"
                  : "bg-slate-900 text-white border-slate-900"
              }`}
            >
              {showNet ? "Fold Back to 3D Solid" : "Unfold 3D Net"}
            </button>
          )}
        </div>
      </div>

      {/* Shape Picker Chips */}
      <div className="flex flex-wrap gap-2">
        {dimension === "2D"
          ? SHAPES_2D.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelected2DId(s.id)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  selected2DId === s.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {s.name}
              </button>
            ))
          : SHAPES_3D.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelected3DId(s.id);
                  if (!s.hasNet) setShowNet(false);
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  selected3DId === s.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {s.name}
              </button>
            ))}
      </div>

      {/* Two-Zone Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 bg-white border-2 border-slate-200 rounded-2xl p-6 flex items-center justify-center min-h-[320px]">
          {dimension === "2D" ? (
            <svg viewBox="0 0 380 280" className="w-full max-w-[360px] select-none">
              {active2D.id === "circle" ? (
                <>
                  <circle cx="190" cy="140" r="95" fill="#CCFBF1" stroke="#0F172A" strokeWidth="4" />
                  {showLabels && (
                    <text x="190" y="145" textAnchor="middle" className="fill-teal-950 text-[14px] font-extrabold">
                      1 Curved Side · 0 Vertices
                    </text>
                  )}
                </>
              ) : (
                <>
                  <polygon
                    points={active2D.points.map(([x, y]) => `${x},${y}`).join(" ")}
                    fill="#CCFBF1"
                    stroke="#0F172A"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />

                  {/* Right Angle Square Markers */}
                  {showRightAngles &&
                    active2D.rightAngleIndices?.map((idx) =>
                      renderRightAngleMarker(active2D.points, idx)
                    )}

                  {/* Side Midpoint Number Badges */}
                  {showLabels &&
                    active2D.points.map(([x1, y1], i) => {
                      const [x2, y2] = active2D.points[(i + 1) % active2D.points.length];
                      const mx = (x1 + x2) / 2;
                      const my = (y1 + y2) / 2;
                      return (
                        <g key={`side-${i}`}>
                          <circle cx={mx} cy={my} r="12" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" />
                          <text
                            x={mx}
                            y={my + 4}
                            textAnchor="middle"
                            className="fill-white text-[11px] font-extrabold"
                          >
                            {i + 1}
                          </text>
                        </g>
                      );
                    })}

                  {/* Vertex Markers */}
                  {showLabels &&
                    active2D.points.map(([x, y], i) => (
                      <circle
                        key={`v-${i}`}
                        cx={x}
                        cy={y}
                        r="7"
                        fill="#D97706"
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                      />
                    ))}
                </>
              )}
            </svg>
          ) : showNet && active3D.hasNet ? (
            render3DNetSvg(active3D.id)
          ) : (
            render3DSolidSvg(active3D.id, showLabels)
          )}
        </div>

        {/* Property Cards Deck */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-2xl font-extrabold text-slate-900">
              {dimension === "2D" ? active2D.name : active3D.name}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {dimension === "2D" ? active2D.note : active3D.note}
            </p>

            {dimension === "2D" ? (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Sides</div>
                  <div className="font-display text-2xl font-extrabold text-teal-800 tabular-nums">
                    {active2D.sides}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Vertices (Corners)</div>
                  <div className="font-display text-2xl font-extrabold text-amber-700 tabular-nums">
                    {active2D.vertices}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Right Angles (90°)</div>
                  <div className="font-display text-2xl font-extrabold text-rose-700 tabular-nums">
                    {active2D.rightAngles}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Lines of Symmetry</div>
                  <div className="font-display text-lg font-extrabold text-slate-900">
                    {active2D.linesOfSymmetry}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="col-span-2 p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Faces / Surfaces</div>
                  <div className="font-display text-lg font-extrabold text-teal-800">
                    {active3D.faces}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Edges</div>
                  <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                    {active3D.edges}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500">Vertices</div>
                  <div className="font-display text-2xl font-extrabold text-rose-700 tabular-nums">
                    {active3D.vertices}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// 2. INTERACTIVE SYMMETRY MIRROR GRID
// ===========================================================================
const SYMMETRY_COLORS = [
  { id: "#0D9488", label: "Teal" },
  { id: "#F59E0B", label: "Amber" },
  { id: "#4F46E5", label: "Indigo" },
  { id: "#E11D48", label: "Coral" },
];

const DEFAULT_SYMMETRY_PATTERN: Array<{ r: number; c: number; color: string }> = [
  { r: 1, c: 3, color: "#0D9488" },
  { r: 2, c: 2, color: "#0D9488" },
  { r: 2, c: 3, color: "#F59E0B" },
  { r: 3, c: 1, color: "#0D9488" },
  { r: 3, c: 2, color: "#F59E0B" },
  { r: 3, c: 3, color: "#E11D48" },
  { r: 4, c: 2, color: "#4F46E5" },
  { r: 4, c: 3, color: "#F59E0B" },
  { r: 5, c: 3, color: "#0D9488" },
];

export function SymmetryMirrorGridTool({ config }: ShapeSpaceToolProps) {
  const symCfg = config?.symmetry;
  const symKey = JSON.stringify(symCfg ?? null);

  const [gridSize, setGridSize] = useState<8 | 10>(symCfg?.gridSize ?? 8);
  const [axis, setAxis] = useState<"vertical" | "horizontal" | "diagonal">(
    symCfg?.axis ?? "vertical"
  );
  const [challengeMode, setChallengeMode] = useState<boolean>(
    symCfg?.challengeMode ?? true
  );
  const [activeColor, setActiveColor] = useState<string>("#0D9488");
  const [cells, setCells] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    const src = symCfg?.cells && symCfg.cells.length > 0 ? symCfg.cells : DEFAULT_SYMMETRY_PATTERN;
    src.forEach((cell) => {
      map[`${cell.r},${cell.c}`] = cell.color || "#0D9488";
    });
    return map;
  });
  const [checkResult, setCheckResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    if (!symCfg) return;
    if (symCfg.gridSize === 8 || symCfg.gridSize === 10) setGridSize(symCfg.gridSize);
    if (symCfg.axis) setAxis(symCfg.axis);
    if (typeof symCfg.challengeMode === "boolean") setChallengeMode(symCfg.challengeMode);
    if (Array.isArray(symCfg.cells) && symCfg.cells.length > 0) {
      const map: Record<string, string> = {};
      symCfg.cells.forEach((c) => {
        map[`${c.r},${c.c}`] = c.color || "#0D9488";
      });
      setCells(map);
      setCheckResult(null);
    }
  }, [symKey]);

  function getReflectedCoord(r: number, c: number): [number, number] {
    if (axis === "vertical") return [r, gridSize - 1 - c];
    if (axis === "horizontal") return [gridSize - 1 - r, c];
    return [c, r]; // diagonal y = x
  }

  function isPromptSide(r: number, c: number): boolean {
    if (axis === "vertical") return c < gridSize / 2;
    if (axis === "horizontal") return r < gridSize / 2;
    return c < r;
  }

  function toggleCell(r: number, c: number) {
    setCheckResult(null);
    const key = `${r},${c}`;
    setCells((prev) => {
      const next = { ...prev };
      const nextColor = next[key] === activeColor ? undefined : activeColor;
      if (nextColor) next[key] = nextColor;
      else delete next[key];

      if (!challengeMode) {
        const [rr, rc] = getReflectedCoord(r, c);
        const rKey = `${rr},${rc}`;
        if (nextColor) next[rKey] = nextColor;
        else delete next[rKey];
      }
      return next;
    });
  }

  function checkSymmetry() {
    const keys = Object.keys(cells);
    if (keys.length === 0) {
      setCheckResult({ ok: false, msg: "Paint some tiles first to test symmetry." });
      return;
    }
    let mismatches = 0;
    for (const key of keys) {
      const [r, c] = key.split(",").map(Number);
      const [rr, rc] = getReflectedCoord(r, c);
      if (!cells[`${rr},${rc}`]) {
        mismatches += 1;
      }
    }
    if (mismatches === 0) {
      setCheckResult({
        ok: true,
        msg: "Perfect reflection! Every coloured square matches across the mirror line.",
      });
    } else {
      setCheckResult({
        ok: false,
        msg: `${mismatches} square${mismatches === 1 ? "" : "s"} still need a matching reflection across the red mirror line.`,
      });
    }
  }

  function revealReflection() {
    setCells((prev) => {
      const next = { ...prev };
      for (const [key, col] of Object.entries(prev)) {
        const [r, c] = key.split(",").map(Number);
        const [rr, rc] = getReflectedCoord(r, c);
        next[`${rr},${rc}`] = col;
      }
      return next;
    });
    setCheckResult({ ok: true, msg: "Mirror reflection revealed!" });
  }

  const cellPx = 44;
  const boardPx = gridSize * cellPx;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            {(
              [
                { id: "vertical", label: "Vertical Mirror" },
                { id: "horizontal", label: "Horizontal Mirror" },
                { id: "diagonal", label: "Diagonal Mirror" },
              ] as const
            ).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setAxis(a.id);
                  setCheckResult(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  axis === a.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setChallengeMode((m) => !m);
              setCheckResult(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 text-xs font-bold ${
              challengeMode
                ? "bg-amber-400 text-slate-950 border-amber-500"
                : "bg-teal-700 text-white border-teal-700"
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            {challengeMode ? "Pupil Challenge (Manual Reflect)" : "Auto-Mirror Paint"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SYMMETRY_COLORS.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => setActiveColor(col.id)}
              className={`w-7 h-7 rounded-full border-2 ${
                activeColor === col.id ? "ring-2 ring-offset-2 ring-slate-900 border-white" : "border-slate-300"
              }`}
              style={{ backgroundColor: col.id }}
              aria-label={`Select ${col.label} tile`}
            />
          ))}
          <button
            type="button"
            onClick={checkSymmetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Check Symmetry
          </button>
          <button
            type="button"
            onClick={revealReflection}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
          >
            Reveal
          </button>
          <button
            type="button"
            onClick={() => {
              setCells({});
              setCheckResult(null);
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {checkResult && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm font-bold flex items-center gap-2 ${
            checkResult.ok
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-amber-50 border-amber-300 text-amber-950"
          }`}
        >
          <span>{checkResult.ok ? "✓" : "▲"}</span>
          <span>{checkResult.msg}</span>
        </div>
      )}

      {/* Interactive SVG Mirror Grid */}
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 flex flex-col items-center gap-3">
        <svg
          viewBox={`0 0 ${boardPx + 8} ${boardPx + 8}`}
          className="w-full max-w-[430px] select-none"
        >
          <g transform="translate(4,4)">
            {Array.from({ length: gridSize }).map((_, r) =>
              Array.from({ length: gridSize }).map((__, c) => {
                const fill = cells[`${r},${c}`];
                const promptHalf = isPromptSide(r, c);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={c * cellPx}
                    y={r * cellPx}
                    width={cellPx}
                    height={cellPx}
                    fill={fill ?? (promptHalf ? "#F8FAFC" : "#FFFFFF")}
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                    onClick={() => toggleCell(r, c)}
                    className="cursor-pointer hover:opacity-85"
                  />
                );
              })
            )}

            {/* Bold Outer Frame */}
            <rect
              x="0"
              y="0"
              width={boardPx}
              height={boardPx}
              fill="none"
              stroke="#0F172A"
              strokeWidth="3.5"
            />

            {/* Red Dashed Mirror Line */}
            {axis === "vertical" && (
              <line
                x1={boardPx / 2}
                y1="-2"
                x2={boardPx / 2}
                y2={boardPx + 2}
                stroke="#DC2626"
                strokeWidth="5"
                strokeDasharray="10 6"
              />
            )}
            {axis === "horizontal" && (
              <line
                x1="-2"
                y1={boardPx / 2}
                x2={boardPx + 2}
                y2={boardPx / 2}
                stroke="#DC2626"
                strokeWidth="5"
                strokeDasharray="10 6"
              />
            )}
            {axis === "diagonal" && (
              <line
                x1="-2"
                y1="-2"
                x2={boardPx + 2}
                y2={boardPx + 2}
                stroke="#DC2626"
                strokeWidth="5"
                strokeDasharray="10 6"
              />
            )}
          </g>
        </svg>
        <p className="text-xs text-slate-500 text-center">
          Count squares perpendicular to the red dashed mirror line and tap tiles to complete the reflection.
        </p>
      </div>
    </div>
  );
}

// ===========================================================================
// 3. ANGLE COMPARER (ACUTE, RIGHT ANGLE 90°, OBTUSE)
// ===========================================================================
export function AngleComparerTool({ config }: ShapeSpaceToolProps) {
  const aCfg = config?.angleComparer;
  const aKey = JSON.stringify(aCfg ?? null);

  const [angleDeg, setAngleDeg] = useState<number>(aCfg?.angleDeg ?? 55);
  const [showRightAngleTester, setShowRightAngleTester] = useState<boolean>(
    aCfg?.showRightAngleTester ?? true
  );
  const [hideReading, setHideReading] = useState<boolean>(aCfg?.hideReading ?? false);

  useEffect(() => {
    if (!aCfg) return;
    if (typeof aCfg.angleDeg === "number") {
      setAngleDeg(Math.max(5, Math.min(175, Math.round(aCfg.angleDeg))));
    }
    if (typeof aCfg.showRightAngleTester === "boolean") {
      setShowRightAngleTester(aCfg.showRightAngleTester);
    }
    if (typeof aCfg.hideReading === "boolean") setHideReading(aCfg.hideReading);
  }, [aKey]);

  const category =
    angleDeg < 90
      ? { label: "Acute Angle", desc: "Smaller than a right angle (< 90°)", color: "#0D9488", badge: "bg-teal-100 text-teal-900 border-teal-300" }
      : angleDeg === 90
      ? { label: "Right Angle", desc: "Exact quarter-turn corner (90°)", color: "#DC2626", badge: "bg-rose-100 text-rose-900 border-rose-300" }
      : { label: "Obtuse Angle", desc: "Greater than 90° and less than 180°", color: "#D97706", badge: "bg-amber-100 text-amber-950 border-amber-300" };

  const cx = 200;
  const cy = 220;
  const rayLen = 155;
  const rad = (-angleDeg * Math.PI) / 180;
  const endX = cx + rayLen * Math.cos(rad);
  const endY = cy + rayLen * Math.sin(rad);

  const arcR = 52;
  const arcX = cx + arcR * Math.cos(rad);
  const arcY = cy + arcR * Math.sin(rad);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-600 mr-1">Quick Angles:</span>
          {[30, 45, 60, 90, 120, 135, 150].map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => setAngleDeg(deg)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold tabular-nums ${
                angleDeg === deg
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {deg}°
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRightAngleTester((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold ${
              showRightAngleTester
                ? "bg-rose-600 text-white border-rose-600"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            <Triangle className="w-3.5 h-3.5" />
            90° Right-Angle Tester
          </button>
          <button
            type="button"
            onClick={() => setHideReading((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 text-xs font-bold ${
              hideReading
                ? "bg-amber-400 text-slate-950 border-amber-500"
                : "bg-slate-900 text-white border-slate-900"
            }`}
          >
            {hideReading ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {hideReading ? "Reveal Angle" : "Hide Angle (Quiz)"}
          </button>
        </div>
      </div>

      {/* Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 bg-white border-2 border-slate-200 rounded-2xl p-5 flex items-center justify-center">
          <svg viewBox="0 0 400 265" className="w-full max-w-[420px] select-none">
            {/* Protractor faint semicircle */}
            <path
              d={`M ${cx - 150} ${cy} A 150 150 0 0 1 ${cx + 150} ${cy}`}
              fill="#F8FAFC"
              stroke="#CBD5E1"
              strokeWidth="2"
            />
            {[30, 60, 90, 120, 150].map((d) => {
              const r = (-d * Math.PI) / 180;
              return (
                <line
                  key={d}
                  x1={cx + 138 * Math.cos(r)}
                  y1={cy + 138 * Math.sin(r)}
                  x2={cx + 150 * Math.cos(r)}
                  y2={cy + 150 * Math.sin(r)}
                  stroke="#94A3B8"
                  strokeWidth="2"
                />
              );
            })}

            {/* Right-Angle Corner Tester Overlay */}
            {showRightAngleTester && (
              <g>
                <rect
                  x={cx}
                  y={cy - 110}
                  width="110"
                  height="110"
                  fill="#FEE2E2"
                  fillOpacity="0.35"
                  stroke="#DC2626"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
                <text x={cx + 55} y={cy - 116} textAnchor="middle" className="fill-rose-700 text-[11px] font-bold">
                  90° Right-Angle Corner
                </text>
              </g>
            )}

            {/* Angle Arc or Square Box */}
            {angleDeg === 90 ? (
              <rect x={cx} y={cy - 34} width="34" height="34" fill="#DC2626" fillOpacity="0.2" stroke="#DC2626" strokeWidth="3.5" />
            ) : (
              <path
                d={`M ${cx} ${cy} L ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${arcX} ${arcY} Z`}
                fill={category.color}
                fillOpacity="0.22"
                stroke={category.color}
                strokeWidth="3.5"
              />
            )}

            {/* Base Horizontal Ray */}
            <line x1={cx} y1={cy} x2={cx + rayLen} y2={cy} stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />

            {/* Rotatable Ray */}
            <line x1={cx} y1={cy} x2={endX} y2={endY} stroke={category.color} strokeWidth="6" strokeLinecap="round" />

            {/* Vertex Pin */}
            <circle cx={cx} cy={cy} r="9" fill="#0F172A" stroke="#FFFFFF" strokeWidth="3" />
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl p-5 text-center space-y-2.5">
            {hideReading ? (
              <div className="font-display text-3xl font-extrabold text-amber-700 py-3">
                Acute, Right, or Obtuse?
              </div>
            ) : (
              <>
                <div className="font-display text-5xl font-extrabold text-slate-900 tabular-nums">
                  {angleDeg}°
                </div>
                <span
                  className={`inline-block px-4 py-1.5 rounded-xl border text-sm font-extrabold ${category.badge}`}
                >
                  {category.label}
                </span>
                <p className="text-xs text-slate-600">{category.desc}</p>
              </>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Rotate Angle Ray</span>
              <span className="font-mono tabular-nums">{hideReading ? "Hidden" : `${angleDeg}°`}</span>
            </div>
            <input
              type="range"
              min={5}
              max={175}
              step={5}
              value={angleDeg}
              onChange={(e) => setAngleDeg(Number(e.target.value))}
              className="w-full accent-teal-700"
              aria-label="Angle in degrees"
            />
            <div className="grid grid-cols-4 gap-2">
              {[-15, -5, 5, 15].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setAngleDeg((v) => Math.max(5, Math.min(175, v + d)))}
                  className="py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-900"
                >
                  {d > 0 ? `+${d}°` : `${d}°`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// 4. 1ST-QUADRANT COORDINATE & COMPASS-TURN GRID
// ===========================================================================
const COMPASS_POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
type CompassFacing = (typeof COMPASS_POINTS)[number];

export function CoordinateCompassTool({ config }: ShapeSpaceToolProps) {
  const ccCfg = config?.coordCompass;
  const ccKey = JSON.stringify(ccCfg ?? null);

  const [mode, setMode] = useState<"coordinates" | "compass">(
    ccCfg?.mode ?? "coordinates"
  );
  const [gridMax, setGridMax] = useState<6 | 8>(ccCfg?.gridMax ?? 6);
  const [points, setPoints] = useState<Array<{ x: number; y: number; label: string }>>(
    () =>
      ccCfg?.points && ccCfg.points.length > 0
        ? ccCfg.points.map((p, i) => ({
            x: p.x,
            y: p.y,
            label: p.label ?? String.fromCharCode(65 + i),
          }))
        : [
            { x: 1, y: 1, label: "A" },
            { x: 5, y: 1, label: "B" },
            { x: 5, y: 4, label: "C" },
            { x: 1, y: 4, label: "D" },
          ]
  );
  const [connectPolygon, setConnectPolygon] = useState<boolean>(
    ccCfg?.connectPolygon ?? true
  );

  // Compass state
  const [facingIdx, setFacingIdx] = useState<number>(() => {
    const found = COMPASS_POINTS.indexOf(ccCfg?.startFacing ?? "N");
    return found >= 0 ? found : 0;
  });
  const [turnLog, setTurnLog] = useState<string[]>([]);

  useEffect(() => {
    if (!ccCfg) return;
    if (ccCfg.mode === "coordinates" || ccCfg.mode === "compass") setMode(ccCfg.mode);
    if (ccCfg.gridMax === 6 || ccCfg.gridMax === 8) setGridMax(ccCfg.gridMax);
    if (Array.isArray(ccCfg.points) && ccCfg.points.length > 0) {
      setPoints(
        ccCfg.points.map((p, i) => ({
          x: p.x,
          y: p.y,
          label: p.label ?? String.fromCharCode(65 + i),
        }))
      );
    }
    if (typeof ccCfg.connectPolygon === "boolean") setConnectPolygon(ccCfg.connectPolygon);
    if (ccCfg.startFacing) {
      const idx = COMPASS_POINTS.indexOf(ccCfg.startFacing);
      if (idx >= 0) {
        setFacingIdx(idx);
        setTurnLog([]);
      }
    }
  }, [ccKey]);

  function toggleCoordPoint(x: number, y: number) {
    setPoints((prev) => {
      const exists = prev.findIndex((p) => p.x === x && p.y === y);
      if (exists >= 0) {
        return prev.filter((_, i) => i !== exists);
      }
      const nextLabel = String.fromCharCode(65 + (prev.length % 26));
      return [...prev, { x, y, label: nextLabel }];
    });
  }

  function applyCompassTurn(steps45: number, desc: string) {
    setFacingIdx((prev) => (prev + steps45 + 8) % 8);
    setTurnLog((prev) => [...prev.slice(-4), desc]);
  }

  const pad = 44;
  const gridPx = 320;
  const stepPx = gridPx / gridMax;
  const toSvgX = (x: number) => pad + x * stepPx;
  const toSvgY = (y: number) => pad + (gridMax - y) * stepPx;

  const currentFacing: CompassFacing = COMPASS_POINTS[facingIdx];
  const facingAngleDeg = facingIdx * 45;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setMode("coordinates")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
                mode === "coordinates" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              1st-Quadrant Coordinates
            </button>
            <button
              type="button"
              onClick={() => setMode("compass")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
                mode === "compass" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              Compass Turns (N / E / S / W)
            </button>
          </div>

          {mode === "coordinates" && (
            <>
              <button
                type="button"
                onClick={() => setGridMax((g) => (g === 6 ? 8 : 6))}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Grid: 0–{gridMax}
              </button>
              <button
                type="button"
                onClick={() => setConnectPolygon((v) => !v)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                  connectPolygon
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                {connectPolygon ? "Polygon Connected" : "Points Only"}
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (mode === "coordinates") setPoints([]);
            else {
              setFacingIdx(0);
              setTurnLog([]);
            }
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {mode === "coordinates" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white border-2 border-slate-200 rounded-2xl p-5 flex items-center justify-center">
            <svg viewBox="0 0 410 410" className="w-full max-w-[400px] select-none">
              {/* Grid lines */}
              {Array.from({ length: gridMax + 1 }, (_, i) => (
                <g key={i}>
                  <line
                    x1={toSvgX(i)}
                    y1={pad}
                    x2={toSvgX(i)}
                    y2={pad + gridPx}
                    stroke={i === 0 ? "#0F172A" : "#CBD5E1"}
                    strokeWidth={i === 0 ? 3.5 : 1.5}
                  />
                  <line
                    x1={pad}
                    y1={toSvgY(i)}
                    x2={pad + gridPx}
                    y2={toSvgY(i)}
                    stroke={i === 0 ? "#0F172A" : "#CBD5E1"}
                    strokeWidth={i === 0 ? 3.5 : 1.5}
                  />
                  {/* X labels */}
                  <text
                    x={toSvgX(i)}
                    y={pad + gridPx + 24}
                    textAnchor="middle"
                    className="fill-slate-800 text-[14px] font-extrabold"
                  >
                    {i}
                  </text>
                  {/* Y labels */}
                  <text
                    x={pad - 20}
                    y={toSvgY(i) + 5}
                    textAnchor="middle"
                    className="fill-slate-800 text-[14px] font-extrabold"
                  >
                    {i}
                  </text>
                </g>
              ))}

              <text x={pad + gridPx / 2} y="402" textAnchor="middle" className="fill-teal-800 text-[12px] font-bold">
                x-axis (Along the corridor →)
              </text>

              {/* Connected Polygon */}
              {connectPolygon && points.length >= 2 && (
                <polygon
                  points={points.map((p) => `${toSvgX(p.x)},${toSvgY(p.y)}`).join(" ")}
                  fill="#0D9488"
                  fillOpacity="0.18"
                  stroke="#0D9488"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              )}

              {/* Clickable Intersections */}
              {Array.from({ length: gridMax + 1 }, (_, x) =>
                Array.from({ length: gridMax + 1 }, (__, y) => (
                  <circle
                    key={`${x}-${y}`}
                    cx={toSvgX(x)}
                    cy={toSvgY(y)}
                    r="11"
                    fill="transparent"
                    onClick={() => toggleCoordPoint(x, y)}
                    className="cursor-pointer hover:fill-teal-200/50"
                  />
                ))
              )}

              {/* Plotted Points */}
              {points.map((p) => (
                <g
                  key={`${p.x}-${p.y}`}
                  onClick={() => toggleCoordPoint(p.x, p.y)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={toSvgX(p.x)}
                    cy={toSvgY(p.y)}
                    r="8"
                    fill="#E11D48"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    x={toSvgX(p.x) + 12}
                    y={toSvgY(p.y) - 10}
                    className="fill-slate-900 text-[13px] font-extrabold"
                  >
                    {p.label} ({p.x},{p.y})
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl p-5 space-y-3">
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                Plotted Coordinates (x, y)
              </h3>
              {points.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Tap any grid intersection to plot coordinate points. Remember: &ldquo;Along the corridor (x), then up the stairs (y)&rdquo;.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {points.map((p) => (
                    <span
                      key={`${p.x}-${p.y}`}
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-mono text-sm font-bold text-slate-900"
                    >
                      {p.label}: ({p.x}, {p.y})
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs text-slate-600 pt-1">
                Tap a plotted dot again to remove it, or connect 3–4 points to name polygons.
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* Compass-Turn Explorer */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 bg-white border-2 border-slate-200 rounded-2xl p-6 flex items-center justify-center">
            <svg viewBox="0 0 360 360" className="w-full max-w-[340px] select-none">
              <circle cx="180" cy="180" r="144" fill="#F8FAFC" stroke="#0F172A" strokeWidth="3.5" />
              <circle cx="180" cy="180" r="106" fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="5 5" />

              {/* 8 Compass Direction Spokes & Labels */}
              {COMPASS_POINTS.map((dir, i) => {
                const rad = ((i * 45 - 90) * Math.PI) / 180;
                const isMain = i % 2 === 0;
                const isFacing = i === facingIdx;
                return (
                  <g
                    key={dir}
                    onClick={() => setFacingIdx(i)}
                    className="cursor-pointer"
                  >
                    <line
                      x1="180"
                      y1="180"
                      x2={180 + (isMain ? 102 : 84) * Math.cos(rad)}
                      y2={180 + (isMain ? 102 : 84) * Math.sin(rad)}
                      stroke={isMain ? "#94A3B8" : "#CBD5E1"}
                      strokeWidth={isMain ? 2.5 : 1.5}
                    />
                    <text
                      x={180 + 124 * Math.cos(rad)}
                      y={180 + 124 * Math.sin(rad) + 6}
                      textAnchor="middle"
                      className={`font-display font-extrabold ${
                        isFacing
                          ? "fill-teal-700 text-[22px]"
                          : isMain
                          ? "fill-slate-900 text-[18px]"
                          : "fill-slate-500 text-[13px]"
                      }`}
                    >
                      {dir}
                    </text>
                  </g>
                );
              })}

              {/* Rotating Direction Arrow */}
              <g transform={`rotate(${facingAngleDeg} 180 180)`}>
                <polygon points="180,68 196,184 180,168 164,184" fill="#0D9488" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
                <polygon points="180,248 190,180 170,180" fill="#CBD5E1" stroke="#0F172A" strokeWidth="2.5" />
              </g>
              <circle cx="180" cy="180" r="10" fill="#F59E0B" stroke="#0F172A" strokeWidth="3" />
            </svg>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl p-5 text-center space-y-1.5">
              <div className="text-xs font-bold text-slate-500 uppercase">Currently Facing</div>
              <div className="font-display text-5xl font-extrabold text-teal-800">
                {currentFacing}
              </div>
              {ccCfg?.targetInstruction && (
                <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 mt-2">
                  {ccCfg.targetInstruction}
                </p>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="text-xs font-bold text-slate-700">Clockwise Turns (→)</div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => applyCompassTurn(2, "¼ Turn CW (90°)")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
                >
                  <RotateCw className="w-3.5 h-3.5" />¼ (90°)
                </button>
                <button
                  type="button"
                  onClick={() => applyCompassTurn(4, "½ Turn CW (180°)")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-teal-700 text-white text-xs font-bold hover:bg-teal-800"
                >
                  <RotateCw className="w-3.5 h-3.5" />½ (180°)
                </button>
                <button
                  type="button"
                  onClick={() => applyCompassTurn(6, "¾ Turn CW (270°)")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-teal-800 text-white text-xs font-bold hover:bg-teal-900"
                >
                  <RotateCw className="w-3.5 h-3.5" />¾ (270°)
                </button>
              </div>

              <div className="text-xs font-bold text-slate-700 pt-1">Anticlockwise Turns (←)</div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => applyCompassTurn(-2, "¼ Turn ACW (90°)")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />¼ (90°)
                </button>
                <button
                  type="button"
                  onClick={() => applyCompassTurn(-4, "½ Turn ACW (180°)")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-indigo-700 text-white text-xs font-bold hover:bg-indigo-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />½ (180°)
                </button>
                <button
                  type="button"
                  onClick={() => applyCompassTurn(-6, "¾ Turn ACW (270°)")}
                  className="inline-flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-indigo-800 text-white text-xs font-bold hover:bg-indigo-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" />¾ (270°)
                </button>
              </div>

              {turnLog.length > 0 && (
                <div className="text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                  <strong>Turn Trail:</strong> {turnLog.join(" → ")}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
