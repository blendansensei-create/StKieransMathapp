import React, { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  CircleDot,
  Grid2X2,
  ListChecks,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { LessonVisualConfig } from "../../types";

interface HandlingDataProps {
  config?: LessonVisualConfig;
}

type ChartMode = "bar" | "pictogram" | "venn" | "carroll" | "tally";
type PictogramSymbol = "star" | "apple" | "book" | "leaf" | "circle";

interface DataCategory {
  label: string;
  value: number;
  color: string;
}

interface SortTile {
  id: string;
  label: string;
  inA: boolean;
  inB: boolean;
}

type SortZone = "pool" | "onlyA" | "both" | "onlyB" | "neither";

const BAR_PALETTE = ["#0D9488", "#2563EB", "#D97706", "#7C3AED", "#E11D48", "#059669"];

const DEFAULT_CATEGORIES: DataCategory[] = [
  { label: "P3", value: 35, color: "#0D9488" },
  { label: "P4", value: 48, color: "#2563EB" },
  { label: "P5", value: 65, color: "#D97706" },
  { label: "P6", value: 55, color: "#7C3AED" },
];

const SORT_PRESETS: Record<
  "even-mult5" | "shapes-4sides-right",
  {
    labelA: string;
    labelB: string;
    items: SortTile[];
  }
> = {
  "even-mult5": {
    labelA: "Even Numbers",
    labelB: "Multiples of 5",
    items: [
      { id: "n4", label: "4", inA: true, inB: false },
      { id: "n10", label: "10", inA: true, inB: true },
      { id: "n15", label: "15", inA: false, inB: true },
      { id: "n7", label: "7", inA: false, inB: false },
      { id: "n20", label: "20", inA: true, inB: true },
      { id: "n12", label: "12", inA: true, inB: false },
      { id: "n25", label: "25", inA: false, inB: true },
      { id: "n9", label: "9", inA: false, inB: false },
    ],
  },
  "shapes-4sides-right": {
    labelA: "4 Sides (Quadrilateral)",
    labelB: "Has Right Angle(s)",
    items: [
      { id: "s1", label: "Square", inA: true, inB: true },
      { id: "s2", label: "Rectangle", inA: true, inB: true },
      { id: "s3", label: "Rhombus", inA: true, inB: false },
      { id: "s4", label: "Right Triangle", inA: false, inB: true },
      { id: "s5", label: "Hexagon", inA: false, inB: false },
      { id: "s6", label: "Trapezium", inA: true, inB: false },
      { id: "s7", label: "Circle", inA: false, inB: false },
      { id: "s8", label: "L-Shape", inA: false, inB: true },
    ],
  },
};

function PictogramIconSvg({
  symbol,
  fraction,
  clipId,
}: {
  symbol: PictogramSymbol;
  fraction: 1 | 0.5;
  clipId: string;
}) {
  const renderGlyph = () => {
    if (symbol === "star") {
      return (
        <polygon
          points="16,2 20,11 30,12 22,19 24,29 16,24 8,29 10,19 2,12 12,11"
          fill="#F59E0B"
          stroke="#92400E"
          strokeWidth="1.8"
        />
      );
    }
    if (symbol === "apple") {
      return (
        <g>
          <path
            d="M 16 9 C 10 6 5 11 6 18 C 7 25 12 29 16 27 C 20 29 25 25 26 18 C 27 11 22 6 16 9 Z"
            fill="#EF4444"
            stroke="#991B1B"
            strokeWidth="1.8"
          />
          <path d="M 16 8 Q 18 3 22 4" fill="none" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    }
    if (symbol === "book") {
      return (
        <g>
          <rect x="4" y="6" width="24" height="20" rx="3" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="1.8" />
          <line x1="16" y1="6" x2="16" y2="26" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );
    }
    if (symbol === "leaf") {
      return (
        <path
          d="M 6 26 C 6 12 16 4 27 5 C 27 17 20 27 6 26 Z"
          fill="#10B981"
          stroke="#065F46"
          strokeWidth="1.8"
        />
      );
    }
    return <circle cx="16" cy="16" r="12" fill="#0D9488" stroke="#115E59" strokeWidth="2" />;
  };

  return (
    <svg width="30" height="30" viewBox="0 0 32 32" className="shrink-0">
      {fraction === 0.5 && (
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="16" height="32" />
          </clipPath>
        </defs>
      )}
      <g clipPath={fraction === 0.5 ? `url(#${clipId})` : undefined}>{renderGlyph()}</g>
    </svg>
  );
}

function TallyGateSvg({ count }: { count: number }) {
  const fullGates = Math.floor(count / 5);
  const remainder = count % 5;
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {Array.from({ length: fullGates }).map((_, g) => (
        <svg key={`g-${g}`} width="42" height="28" viewBox="0 0 42 28">
          <line x1="6" y1="4" x2="6" y2="24" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <line x1="14" y1="4" x2="14" y2="24" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <line x1="22" y1="4" x2="22" y2="24" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <line x1="30" y1="4" x2="30" y2="24" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <line x1="2" y1="22" x2="36" y2="6" stroke="#0D9488" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      ))}
      {remainder > 0 && (
        <svg width={remainder * 9 + 6} height="28" viewBox={`0 0 ${remainder * 9 + 6} 28`}>
          {Array.from({ length: remainder }).map((_, r) => (
            <line
              key={r}
              x1={6 + r * 8}
              y1="4"
              x2={6 + r * 8}
              y2="24"
              stroke="#0F172A"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}
      {count === 0 && <span className="text-xs text-slate-400 italic">None</span>}
    </div>
  );
}

export function InteractiveDataVisualizerTool({ config }: HandlingDataProps) {
  const dv = config?.dataVisualizer;
  const dvKey = JSON.stringify(dv ?? null);

  const [chartType, setChartType] = useState<ChartMode>(dv?.chartType ?? "bar");
  const [title, setTitle] = useState<string>(
    dv?.title ?? "St Kieran's Eco-Club Recycling (kg)"
  );
  const [yAxisLabel, setYAxisLabel] = useState<string>(dv?.yAxisLabel ?? "Mass (kg)");
  const [axisStep, setAxisStep] = useState<2 | 5 | 10 | 20>(dv?.axisStep ?? 10);
  const [categories, setCategories] = useState<DataCategory[]>(() =>
    dv?.categories && dv.categories.length > 0
      ? dv.categories.map((c, i) => ({
          label: c.label,
          value: Math.max(0, c.value),
          color: c.color ?? BAR_PALETTE[i % BAR_PALETTE.length],
        }))
      : DEFAULT_CATEGORIES
  );
  const [guideValue, setGuideValue] = useState<number>(dv?.guideValue ?? 45);
  const [draggingGuide, setDraggingGuide] = useState<boolean>(false);

  // Pictogram state
  const [pictogramKey, setPictogramKey] = useState<1 | 2 | 5 | 10>(dv?.pictogramKey ?? 10);
  const [pictogramSymbol, setPictogramSymbol] = useState<PictogramSymbol>(
    dv?.pictogramSymbol ?? "leaf"
  );

  // Venn / Carroll state
  const [sortPreset, setSortPreset] = useState<"even-mult5" | "shapes-4sides-right">(
    dv?.sortPreset === "shapes-4sides-right" ? "shapes-4sides-right" : "even-mult5"
  );
  const [labelA, setLabelA] = useState<string>(
    dv?.vennLeftLabel ?? SORT_PRESETS["even-mult5"].labelA
  );
  const [labelB, setLabelB] = useState<string>(
    dv?.vennRightLabel ?? SORT_PRESETS["even-mult5"].labelB
  );
  const [sortItems, setSortItems] = useState<SortTile[]>(
    dv?.sortItems && dv.sortItems.length > 0
      ? dv.sortItems
      : SORT_PRESETS["even-mult5"].items
  );
  const [placements, setPlacements] = useState<Record<string, SortZone>>({});
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [checkedSorting, setCheckedSorting] = useState<boolean>(false);

  const barSvgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!dv) return;
    if (dv.chartType) setChartType(dv.chartType);
    if (dv.title) setTitle(dv.title);
    if (dv.yAxisLabel) setYAxisLabel(dv.yAxisLabel);
    if (dv.axisStep && [2, 5, 10, 20].includes(dv.axisStep)) setAxisStep(dv.axisStep);
    if (Array.isArray(dv.categories) && dv.categories.length > 0) {
      setCategories(
        dv.categories.map((c, i) => ({
          label: c.label,
          value: Math.max(0, c.value),
          color: c.color ?? BAR_PALETTE[i % BAR_PALETTE.length],
        }))
      );
    }
    if (typeof dv.guideValue === "number") setGuideValue(dv.guideValue);
    if (dv.pictogramKey && [1, 2, 5, 10].includes(dv.pictogramKey)) {
      setPictogramKey(dv.pictogramKey);
    }
    if (dv.pictogramSymbol) setPictogramSymbol(dv.pictogramSymbol);
    if (dv.vennLeftLabel) setLabelA(dv.vennLeftLabel);
    if (dv.vennRightLabel) setLabelB(dv.vennRightLabel);
    if (Array.isArray(dv.sortItems) && dv.sortItems.length > 0) {
      setSortItems(dv.sortItems);
      setPlacements({});
      setCheckedSorting(false);
    } else if (dv.sortPreset && dv.sortPreset !== "custom") {
      const p = SORT_PRESETS[dv.sortPreset];
      setSortPreset(dv.sortPreset);
      setLabelA(dv.vennLeftLabel ?? p.labelA);
      setLabelB(dv.vennRightLabel ?? p.labelB);
      setSortItems(p.items);
      setPlacements({});
      setCheckedSorting(false);
    }
  }, [dvKey]);

  // Derived Bar Chart geometry
  const maxDataVal = Math.max(...categories.map((c) => c.value), axisStep * 4);
  const yMax = Math.ceil((maxDataVal + axisStep * 0.5) / axisStep) * axisStep;
  const chartW = 760;
  const chartH = 340;
  const margin = { top: 28, right: 32, bottom: 52, left: 72 };
  const plotW = chartW - margin.left - margin.right;
  const plotH = chartH - margin.top - margin.bottom;

  const valToY = (v: number) => margin.top + plotH - (v / yMax) * plotH;
  const clampedGuide = Math.max(0, Math.min(yMax, guideValue));

  function updateGuideFromPointer(clientY: number) {
    const svg = barSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const svgY = ((clientY - rect.top) / rect.height) * chartH;
    const ratio = (margin.top + plotH - svgY) / plotH;
    const rawVal = Math.max(0, Math.min(yMax, ratio * yMax));
    const snap = axisStep === 2 ? 0.5 : 1;
    setGuideValue(Math.round(rawVal / snap) * snap);
  }

  function updateCategoryValue(idx: number, delta: number) {
    setCategories((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, value: Math.max(0, c.value + delta) } : c))
    );
  }

  // Venn / Carroll placement helpers
  function expectedZone(tile: SortTile): SortZone {
    if (tile.inA && tile.inB) return "both";
    if (tile.inA) return "onlyA";
    if (tile.inB) return "onlyB";
    return "neither";
  }

  function placeTile(tileId: string, zone: SortZone) {
    setPlacements((prev) => ({ ...prev, [tileId]: zone }));
    setSelectedTileId(null);
    setCheckedSorting(false);
  }

  function loadSortPreset(presetKey: "even-mult5" | "shapes-4sides-right") {
    const p = SORT_PRESETS[presetKey];
    setSortPreset(presetKey);
    setLabelA(p.labelA);
    setLabelB(p.labelB);
    setSortItems(p.items);
    setPlacements({});
    setSelectedTileId(null);
    setCheckedSorting(false);
  }

  function renderTileChip(tile: SortTile) {
    const zone = placements[tile.id] ?? "pool";
    const isCorrect = zone === expectedZone(tile);
    const isSelected = selectedTileId === tile.id;
    return (
      <button
        key={tile.id}
        type="button"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", tile.id);
          setSelectedTileId(tile.id);
        }}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedTileId((cur) => (cur === tile.id ? null : tile.id));
        }}
        className={`px-3 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold transition-all cursor-grab active:cursor-grabbing ${
          checkedSorting && zone !== "pool"
            ? isCorrect
              ? "bg-emerald-100 border-emerald-500 text-emerald-950"
              : "bg-rose-100 border-rose-500 text-rose-950"
            : isSelected
            ? "bg-amber-300 border-slate-900 text-slate-950 scale-105 shadow-sm"
            : "bg-white border-slate-300 text-slate-900 hover:border-teal-500"
        }`}
      >
        {tile.label}
        {checkedSorting && zone !== "pool" && (
          <span className="ml-1.5">{isCorrect ? "✓" : "✗"}</span>
        )}
      </button>
    );
  }

  const tilesInZone = (zone: SortZone) =>
    sortItems.filter((t) => (placements[t.id] ?? "pool") === zone);

  const totalCount = categories.reduce((s, c) => s + c.value, 0);

  return (
    <div className="space-y-5">
      {/* 5-Mode Handling Data Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "bar", label: "Scaled Bar Chart", icon: BarChart3 },
              { id: "pictogram", label: "Pictogram", icon: Sparkles },
              { id: "venn", label: "Venn Diagram", icon: CircleDot },
              { id: "carroll", label: "Carroll Diagram", icon: Grid2X2 },
              { id: "tally", label: "Tally & Frequency", icon: ListChecks },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setChartType(m.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  chartType === m.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>

        {chartType === "bar" && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600">Y-Axis Step:</span>
            {([2, 5, 10, 20] as const).map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => setAxisStep(step)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold tabular-nums ${
                  axisStep === step
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                {step}s
              </button>
            ))}
          </div>
        )}

        {chartType === "pictogram" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Key (1 symbol =):</span>
            {([1, 2, 5, 10] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setPictogramKey(k)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold tabular-nums ${
                  pictogramKey === k
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                {k}
              </button>
            ))}
            <select
              value={pictogramSymbol}
              onChange={(e) => setPictogramSymbol(e.target.value as PictogramSymbol)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
              aria-label="Pictogram symbol"
            >
              <option value="leaf">Leaves</option>
              <option value="star">Stars</option>
              <option value="apple">Apples</option>
              <option value="book">Books</option>
              <option value="circle">Counters</option>
            </select>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* VIEW 1: SCALED BAR CHART WITH DRAGGABLE HORIZONTAL RULER GUIDE LINE */}
      {/* =================================================================== */}
      {chartType === "bar" && (
        <div className="space-y-4">
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-extrabold text-slate-900">{title}</h3>
                <p className="text-xs text-slate-500">
                  Drag the coral horizontal ruler guide line up/down across the chart to read exact bar heights!
                </p>
              </div>
              <div className="flex items-center gap-3 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2">
                <span className="text-xs font-bold text-rose-900">Ruler Guide:</span>
                <span className="font-mono text-lg font-extrabold text-rose-700 tabular-nums">
                  {clampedGuide}
                </span>
                <input
                  type="range"
                  min={0}
                  max={yMax}
                  step={axisStep === 2 ? 0.5 : 1}
                  value={clampedGuide}
                  onChange={(e) => setGuideValue(Number(e.target.value))}
                  className="w-28 accent-rose-600"
                  aria-label="Horizontal ruler guide height"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <svg
                ref={barSvgRef}
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full min-w-[560px] select-none touch-none"
                onPointerMove={(e) => {
                  if (draggingGuide) updateGuideFromPointer(e.clientY);
                }}
                onPointerUp={() => setDraggingGuide(false)}
                onPointerLeave={() => setDraggingGuide(false)}
              >
                {/* Y-axis Horizontal Grid Lines + Half-step faint lines */}
                {Array.from({ length: Math.round(yMax / axisStep) + 1 }, (_, i) => i * axisStep).map(
                  (tickVal) => {
                    const y = valToY(tickVal);
                    const halfVal = tickVal + axisStep / 2;
                    return (
                      <g key={tickVal}>
                        <line
                          x1={margin.left}
                          y1={y}
                          x2={chartW - margin.right}
                          y2={y}
                          stroke={tickVal === 0 ? "#0F172A" : "#CBD5E1"}
                          strokeWidth={tickVal === 0 ? 3 : 1.5}
                        />
                        {halfVal < yMax && (
                          <line
                            x1={margin.left}
                            y1={valToY(halfVal)}
                            x2={chartW - margin.right}
                            y2={valToY(halfVal)}
                            stroke="#E2E8F0"
                            strokeWidth="1"
                            strokeDasharray="4 4"
                          />
                        )}
                        <text
                          x={margin.left - 12}
                          y={y + 5}
                          textAnchor="end"
                          className="fill-slate-800 text-[13px] font-extrabold"
                        >
                          {tickVal}
                        </text>
                      </g>
                    );
                  }
                )}

                {/* Y-Axis Line + Rotated Label */}
                <line
                  x1={margin.left}
                  y1={margin.top}
                  x2={margin.left}
                  y2={margin.top + plotH}
                  stroke="#0F172A"
                  strokeWidth="3"
                />
                <text
                  x="20"
                  y={margin.top + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 20 ${margin.top + plotH / 2})`}
                  className="fill-slate-600 text-[12px] font-bold"
                >
                  {yAxisLabel}
                </text>

                {/* Bars */}
                {categories.map((cat, idx) => {
                  const slotW = plotW / categories.length;
                  const barW = Math.min(82, slotW * 0.58);
                  const x = margin.left + idx * slotW + (slotW - barW) / 2;
                  const y = valToY(cat.value);
                  const h = Math.max(0, margin.top + plotH - y);
                  return (
                    <g key={`${cat.label}-${idx}`}>
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={h}
                        rx="6"
                        fill={cat.color}
                        stroke="#0F172A"
                        strokeWidth="2.5"
                      />
                      <text
                        x={x + barW / 2}
                        y={chartH - 18}
                        textAnchor="middle"
                        className="fill-slate-900 font-display text-[15px] font-extrabold"
                      >
                        {cat.label}
                      </text>
                    </g>
                  );
                })}

                {/* DRAGGABLE HORIZONTAL RULER GUIDE LINE */}
                {(() => {
                  const gy = valToY(clampedGuide);
                  return (
                    <g
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        setDraggingGuide(true);
                        updateGuideFromPointer(e.clientY);
                      }}
                      className="cursor-ns-resize"
                    >
                      {/* Wide invisible hit target for easy touch/mouse grabbing */}
                      <rect
                        x={margin.left - 8}
                        y={gy - 14}
                        width={plotW + 16}
                        height="28"
                        fill="transparent"
                      />
                      <line
                        x1={margin.left}
                        y1={gy}
                        x2={chartW - margin.right}
                        y2={gy}
                        stroke="#E11D48"
                        strokeWidth="3.5"
                        strokeDasharray="9 5"
                      />
                      <rect
                        x={chartW - margin.right - 68}
                        y={gy - 13}
                        width="68"
                        height="26"
                        rx="8"
                        fill="#E11D48"
                      />
                      <text
                        x={chartW - margin.right - 34}
                        y={gy + 5}
                        textAnchor="middle"
                        className="fill-white text-[13px] font-extrabold"
                      >
                        ↕ {clampedGuide}
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </div>
          </div>

          {/* Interactive Bar Value Editor Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {categories.map((cat, idx) => (
              <div
                key={`${cat.label}-${idx}`}
                className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-sm shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="font-bold text-sm text-slate-900 truncate">{cat.label}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateCategoryValue(idx, -(axisStep >= 10 ? 5 : 1))}
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
                    aria-label={`Decrease ${cat.label}`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono font-extrabold text-sm tabular-nums min-w-[28px] text-center">
                    {cat.value}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCategoryValue(idx, axisStep >= 10 ? 5 : 1)}
                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
                    aria-label={`Increase ${cat.label}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW 2: PICTOGRAM WITH KEY SELECTOR & ACCURATE HALF-SYMBOLS         */}
      {/* =================================================================== */}
      {chartType === "pictogram" && (
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <h3 className="font-display text-xl font-extrabold text-slate-900">{title}</h3>
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-950">
              <div className="inline-flex items-center gap-1.5">
                <PictogramIconSvg symbol={pictogramSymbol} fraction={1} clipId="key-full" />
                <span>= {pictogramKey}</span>
              </div>
              {pictogramKey >= 2 && (
                <div className="inline-flex items-center gap-1.5 pl-2 border-l border-amber-300">
                  <PictogramIconSvg symbol={pictogramSymbol} fraction={0.5} clipId="key-half" />
                  <span>= {pictogramKey / 2}</span>
                </div>
              )}
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {categories.map((cat, idx) => {
              const fullCount = Math.floor(cat.value / pictogramKey);
              const remainder = cat.value % pictogramKey;
              const hasHalf = pictogramKey >= 2 && remainder >= pictogramKey / 2;
              return (
                <div
                  key={`${cat.label}-${idx}`}
                  className="py-4 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  <div className="w-28 shrink-0 font-display text-lg font-extrabold text-slate-900">
                    {cat.label}
                  </div>
                  <div className="flex-1 flex flex-wrap items-center gap-2 min-h-[36px]">
                    {Array.from({ length: Math.min(20, fullCount) }).map((_, sIdx) => (
                      <PictogramIconSvg
                        key={`f-${sIdx}`}
                        symbol={pictogramSymbol}
                        fraction={1}
                        clipId={`pic-${idx}-${sIdx}`}
                      />
                    ))}
                    {hasHalf && (
                      <PictogramIconSvg
                        symbol={pictogramSymbol}
                        fraction={0.5}
                        clipId={`pic-half-${idx}`}
                      />
                    )}
                    {fullCount === 0 && !hasHalf && (
                      <span className="text-xs text-slate-400 italic">0 symbols</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCategoryValue(idx, -Math.max(1, pictogramKey / 2))}
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono font-extrabold text-sm text-teal-800 min-w-[36px] text-center tabular-nums">
                      {cat.value}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCategoryValue(idx, Math.max(1, pictogramKey / 2))}
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW 3 & 4: VENN & CARROLL DIAGRAMS WITH DRAGGABLE / CLICKABLE TILES */}
      {/* =================================================================== */}
      {(chartType === "venn" || chartType === "carroll") && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFDF7] border border-slate-200 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Sorting Challenge:</span>
              <button
                type="button"
                onClick={() => loadSortPreset("even-mult5")}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${
                  sortPreset === "even-mult5"
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                Numbers (Even &amp; ×5)
              </button>
              <button
                type="button"
                onClick={() => loadSortPreset("shapes-4sides-right")}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${
                  sortPreset === "shapes-4sides-right"
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                Shapes (4 Sides &amp; Right Angles)
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCheckedSorting(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Check Sorting
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlacements({});
                  setCheckedSorting(false);
                  setSelectedTileId(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Tiles
              </button>
            </div>
          </div>

          {/* Unsorted Tile Pool */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain");
              if (id) placeTile(id, "pool");
            }}
            onClick={() => {
              if (selectedTileId) placeTile(selectedTileId, "pool");
            }}
            className="bg-white border-2 border-dashed border-slate-300 rounded-2xl p-4 space-y-2"
          >
            <div className="text-xs font-bold text-slate-600">
              Drag any tile (or tap a tile, then tap a region below):
            </div>
            <div className="flex flex-wrap gap-2 min-h-[38px]">
              {tilesInZone("pool").length === 0 ? (
                <span className="text-xs text-emerald-700 font-bold">
                  All tiles sorted! Click &ldquo;Check Sorting&rdquo; to verify.
                </span>
              ) : (
                tilesInZone("pool").map(renderTileChip)
              )}
            </div>
          </div>

          {chartType === "venn" ? (
            /* 2-Circle Venn Diagram + Outside Universe Box */
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (id) placeTile(id, "neither");
              }}
              onClick={() => {
                if (selectedTileId) placeTile(selectedTileId, "neither");
              }}
              className="bg-slate-50 border-2 border-slate-400 rounded-2xl p-5 space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
                {/* Left Circle (Only A) */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const id = e.dataTransfer.getData("text/plain");
                    if (id) placeTile(id, "onlyA");
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (selectedTileId) placeTile(selectedTileId, "onlyA");
                  }}
                  className="rounded-3xl border-4 border-teal-600 bg-teal-50/70 p-4 min-h-[210px] flex flex-col gap-3 cursor-pointer hover:bg-teal-50"
                >
                  <div className="font-display text-sm font-extrabold text-teal-900 text-center">
                    Only: {labelA}
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center content-start flex-1">
                    {tilesInZone("onlyA").map(renderTileChip)}
                  </div>
                </div>

                {/* Overlap Intersection (Both A & B) */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const id = e.dataTransfer.getData("text/plain");
                    if (id) placeTile(id, "both");
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (selectedTileId) placeTile(selectedTileId, "both");
                  }}
                  className="rounded-3xl border-4 border-amber-500 bg-amber-50/85 p-4 min-h-[210px] flex flex-col gap-3 cursor-pointer hover:bg-amber-100/70"
                >
                  <div className="font-display text-sm font-extrabold text-amber-950 text-center">
                    BOTH ({labelA} &amp; {labelB})
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center content-start flex-1">
                    {tilesInZone("both").map(renderTileChip)}
                  </div>
                </div>

                {/* Right Circle (Only B) */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const id = e.dataTransfer.getData("text/plain");
                    if (id) placeTile(id, "onlyB");
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (selectedTileId) placeTile(selectedTileId, "onlyB");
                  }}
                  className="rounded-3xl border-4 border-indigo-600 bg-indigo-50/70 p-4 min-h-[210px] flex flex-col gap-3 cursor-pointer hover:bg-indigo-50"
                >
                  <div className="font-display text-sm font-extrabold text-indigo-900 text-center">
                    Only: {labelB}
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center content-start flex-1">
                    {tilesInZone("onlyB").map(renderTileChip)}
                  </div>
                </div>
              </div>

              {/* Outside Both Circles */}
              <div className="pt-3 border-t border-dashed border-slate-300 flex flex-wrap items-center gap-2 min-h-[46px]">
                <span className="text-xs font-bold text-slate-600 mr-2">
                  Outside (Neither):
                </span>
                {tilesInZone("neither").map(renderTileChip)}
              </div>
            </div>
          ) : (
            /* 2x2 Carroll Diagram Table */
            <div className="bg-white border-2 border-slate-300 rounded-2xl overflow-hidden">
              <div className="grid grid-cols-12 border-b-2 border-slate-300 bg-slate-100 text-xs sm:text-sm font-extrabold text-slate-900">
                <div className="col-span-4 p-3 border-r-2 border-slate-300">Carroll Diagram</div>
                <div className="col-span-4 p-3 border-r-2 border-slate-300 text-center text-teal-900">
                  {labelA}
                </div>
                <div className="col-span-4 p-3 text-center text-slate-700">
                  NOT {labelA}
                </div>
              </div>

              {/* Row 1: Is B */}
              <div className="grid grid-cols-12 border-b-2 border-slate-300 min-h-[120px]">
                <div className="col-span-4 p-4 bg-slate-50 border-r-2 border-slate-300 font-extrabold text-sm text-indigo-900 flex items-center">
                  {labelB}
                </div>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain");
                    if (id) placeTile(id, "both");
                  }}
                  onClick={() => selectedTileId && placeTile(selectedTileId, "both")}
                  className="col-span-4 p-3 border-r-2 border-slate-300 flex flex-wrap gap-2 content-start cursor-pointer hover:bg-teal-50/40"
                >
                  {tilesInZone("both").map(renderTileChip)}
                </div>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain");
                    if (id) placeTile(id, "onlyB");
                  }}
                  onClick={() => selectedTileId && placeTile(selectedTileId, "onlyB")}
                  className="col-span-4 p-3 flex flex-wrap gap-2 content-start cursor-pointer hover:bg-indigo-50/40"
                >
                  {tilesInZone("onlyB").map(renderTileChip)}
                </div>
              </div>

              {/* Row 2: NOT B */}
              <div className="grid grid-cols-12 min-h-[120px]">
                <div className="col-span-4 p-4 bg-slate-50 border-r-2 border-slate-300 font-extrabold text-sm text-slate-700 flex items-center">
                  NOT {labelB}
                </div>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain");
                    if (id) placeTile(id, "onlyA");
                  }}
                  onClick={() => selectedTileId && placeTile(selectedTileId, "onlyA")}
                  className="col-span-4 p-3 border-r-2 border-slate-300 flex flex-wrap gap-2 content-start cursor-pointer hover:bg-teal-50/40"
                >
                  {tilesInZone("onlyA").map(renderTileChip)}
                </div>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain");
                    if (id) placeTile(id, "neither");
                  }}
                  onClick={() => selectedTileId && placeTile(selectedTileId, "neither")}
                  className="col-span-4 p-3 flex flex-wrap gap-2 content-start cursor-pointer hover:bg-slate-50"
                >
                  {tilesInZone("neither").map(renderTileChip)}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW 5: INTERACTIVE TALLY & FREQUENCY TABLE                         */}
      {/* =================================================================== */}
      {chartType === "tally" && (
        <div className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-extrabold text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500">
                Tap +1 to record live class tallies — updates sync automatically with the Bar Chart &amp; Pictogram.
              </p>
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 font-mono text-sm font-extrabold text-teal-900 tabular-nums">
              Total Frequency: {totalCount}
            </span>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-600 bg-slate-50/60">
                <th className="py-3 px-5 w-36">Category</th>
                <th className="py-3 px-4">Tally Marks (Groups of 5)</th>
                <th className="py-3 px-4 w-28 text-center">Frequency</th>
                <th className="py-3 px-5 w-36 text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {categories.map((cat, idx) => (
                <tr key={`${cat.label}-${idx}`}>
                  <td className="py-3.5 px-5 font-display font-extrabold text-slate-900">
                    {cat.label}
                  </td>
                  <td className="py-3.5 px-4">
                    <TallyGateSvg count={Math.min(65, cat.value)} />
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono text-xl font-extrabold text-teal-800 tabular-nums">
                    {cat.value}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateCategoryValue(idx, -1)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold"
                      >
                        −1
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCategoryValue(idx, 1)}
                        className="px-2.5 py-1.5 rounded-lg bg-teal-600 text-white hover:bg-teal-700 text-xs font-bold"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCategoryValue(idx, 5)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold"
                      >
                        +5
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
