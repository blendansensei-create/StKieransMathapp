import React, { useEffect, useState } from "react";
import {
  Clock,
  Coins,
  Eye,
  EyeOff,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Scale,
} from "lucide-react";
import { LessonVisualConfig } from "../../types";

interface MeasuresToolProps {
  config?: LessonVisualConfig;
}

// ===========================================================================
// 1. INTERACTIVE RULER (0–30 cm with mm & 0.5 cm ticks + movable objects)
// ===========================================================================
type RulerObjectType = "pencil" | "crayon" | "ribbon" | "paperclip" | "leaf" | "bar";

const RULER_OBJECTS: Array<{
  id: RulerObjectType;
  label: string;
  defaultCm: number;
  colour: string;
}> = [
  { id: "pencil", label: "Pencil", defaultCm: 14.5, colour: "#F59E0B" },
  { id: "crayon", label: "Wax Crayon", defaultCm: 9.5, colour: "#EF4444" },
  { id: "ribbon", label: "Ribbon Strip", defaultCm: 18.0, colour: "#0D9488" },
  { id: "paperclip", label: "Giant Paperclip", defaultCm: 5.5, colour: "#3B82F6" },
  { id: "leaf", label: "Oak Leaf", defaultCm: 11.2, colour: "#16A34A" },
  { id: "bar", label: "Measure Bar", defaultCm: 12.0, colour: "#6366F1" },
];

export function InteractiveRulerTool({ config }: MeasuresToolProps) {
  const rCfg = config?.ruler;
  const rKey = JSON.stringify(rCfg ?? null);

  const [objectType, setObjectType] = useState<RulerObjectType>(
    rCfg?.objectType ?? "pencil"
  );
  const [lengthCm, setLengthCm] = useState<number>(rCfg?.lengthCm ?? 14.5);
  const [startOffsetCm, setStartOffsetCm] = useState<number>(rCfg?.startOffsetCm ?? 0);
  const [hideReading, setHideReading] = useState<boolean>(rCfg?.hideReading ?? false);
  const [showGuides, setShowGuides] = useState<boolean>(true);

  useEffect(() => {
    if (!rCfg) return;
    if (rCfg.objectType) setObjectType(rCfg.objectType);
    if (typeof rCfg.lengthCm === "number") {
      setLengthCm(Math.max(1, Math.min(28, Number(rCfg.lengthCm.toFixed(1)))));
    }
    if (typeof rCfg.startOffsetCm === "number") {
      setStartOffsetCm(Math.max(0, Math.min(15, Number(rCfg.startOffsetCm.toFixed(1)))));
    }
    if (typeof rCfg.hideReading === "boolean") setHideReading(rCfg.hideReading);
  }, [rKey]);

  // Keep object within 30 cm bounds
  const safeStart = Math.max(0, Math.min(30 - lengthCm, startOffsetCm));
  const endCm = Number((safeStart + lengthCm).toFixed(1));
  const lengthMm = Math.round(lengthCm * 10);

  // SVG Geometry: 0..30 cm mapped cleanly
  const svgW = 1000;
  const padX = 40;
  const pxPerCm = (svgW - padX * 2) / 30; // 30.67 px per cm
  const cmToX = (cm: number) => padX + cm * pxPerCm;

  const objX = cmToX(safeStart);
  const objW = lengthCm * pxPerCm;
  const objMeta = RULER_OBJECTS.find((o) => o.id === objectType) ?? RULER_OBJECTS[0];

  function renderObjectSvg() {
    const yTop = 58;
    const h = 44;
    if (objectType === "pencil") {
      const tipW = Math.min(28, objW * 0.16);
      const eraserW = Math.min(24, objW * 0.12);
      const bodyW = Math.max(10, objW - tipW - eraserW);
      return (
        <g>
          {/* Eraser */}
          <rect x={objX} y={yTop + 4} width={eraserW} height={h - 8} rx="5" fill="#F472B6" stroke="#831843" strokeWidth="2.5" />
          {/* Metal Ferrule */}
          <rect x={objX + eraserW - 3} y={yTop + 4} width="10" height={h - 8} fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
          {/* Yellow Pencil Body */}
          <rect x={objX + eraserW + 7} y={yTop + 4} width={bodyW - 7} height={h - 8} fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" />
          <line x1={objX + eraserW + 7} y1={yTop + h / 2} x2={objX + eraserW + bodyW} y2={yTop + h / 2} stroke="#B45309" strokeWidth="2" />
          {/* Wood Cone + Graphite Tip */}
          <polygon
            points={`${objX + eraserW + bodyW},${yTop + 4} ${objX + objW},${yTop + h / 2} ${objX + eraserW + bodyW},${yTop + h - 4}`}
            fill="#FDE68A"
            stroke="#78350F"
            strokeWidth="2.5"
          />
          <polygon
            points={`${objX + objW - tipW * 0.38},${yTop + h / 2 - 5} ${objX + objW},${yTop + h / 2} ${objX + objW - tipW * 0.38},${yTop + h / 2 + 5}`}
            fill="#1E293B"
          />
        </g>
      );
    }
    if (objectType === "crayon") {
      const tipW = Math.min(22, objW * 0.18);
      return (
        <g>
          <rect x={objX} y={yTop + 6} width={objW - tipW} height={h - 12} rx="4" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2.5" />
          <rect x={objX + 18} y={yTop + 6} width={Math.max(12, objW - tipW - 36)} height={h - 12} fill="#FCA5A5" stroke="#7F1D1D" strokeWidth="2" />
          <polygon
            points={`${objX + objW - tipW},${yTop + 8} ${objX + objW},${yTop + h / 2 - 4} ${objX + objW},${yTop + h / 2 + 4} ${objX + objW - tipW},${yTop + h - 8}`}
            fill="#DC2626"
            stroke="#7F1D1D"
            strokeWidth="2.5"
          />
        </g>
      );
    }
    if (objectType === "ribbon") {
      return (
        <g>
          <rect x={objX} y={yTop + 8} width={objW} height={h - 16} rx="3" fill="#0D9488" stroke="#115E59" strokeWidth="2.5" />
          <line x1={objX + 4} y1={yTop + 14} x2={objX + objW - 4} y2={yTop + 14} stroke="#99F6E4" strokeWidth="2" strokeDasharray="6 4" />
          <line x1={objX + 4} y1={yTop + h - 14} x2={objX + objW - 4} y2={yTop + h - 14} stroke="#99F6E4" strokeWidth="2" strokeDasharray="6 4" />
        </g>
      );
    }
    if (objectType === "paperclip") {
      return (
        <g>
          <rect x={objX + 3} y={yTop + 10} width={objW - 6} height={h - 20} rx="12" fill="none" stroke="#2563EB" strokeWidth="6" />
          <rect x={objX + 16} y={yTop + 17} width={Math.max(14, objW - 32)} height={h - 34} rx="5" fill="none" stroke="#1E40AF" strokeWidth="3.5" />
        </g>
      );
    }
    if (objectType === "leaf") {
      const midY = yTop + h / 2;
      return (
        <g>
          <path
            d={`M ${objX} ${midY} Q ${objX + objW * 0.45} ${yTop - 8} ${objX + objW} ${midY} Q ${objX + objW * 0.45} ${yTop + h + 8} ${objX} ${midY} Z`}
            fill="#22C55E"
            stroke="#14532D"
            strokeWidth="2.5"
          />
          <line x1={objX + 4} y1={midY} x2={objX + objW - 6} y2={midY} stroke="#14532D" strokeWidth="2.5" />
        </g>
      );
    }
    return (
      <rect
        x={objX}
        y={yTop + 6}
        width={objW}
        height={h - 12}
        rx="8"
        fill={objMeta.colour}
        stroke="#0F172A"
        strokeWidth="3"
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-600 mr-1">Object:</span>
          {RULER_OBJECTS.map((obj) => (
            <button
              key={obj.id}
              type="button"
              onClick={() => {
                setObjectType(obj.id);
                setLengthCm(obj.defaultCm);
                setStartOffsetCm(0);
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                objectType === obj.id
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {obj.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuides((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold ${
              showGuides
                ? "bg-teal-50 border-teal-300 text-teal-900"
                : "bg-white border-slate-300 text-slate-700"
            }`}
          >
            {showGuides ? "Hide Drop Lines" : "Show Drop Lines"}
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
            {hideReading ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {hideReading ? "Reveal Length" : "Hide Reading (Mystery)"}
          </button>
        </div>
      </div>

      {/* Live Length Readout + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl p-4">
        <div className="lg:col-span-4 text-center lg:text-left">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            Measured Length ({objMeta.label})
          </div>
          {hideReading ? (
            <div className="font-display text-3xl font-extrabold text-amber-700 mt-0.5">
              ? cm (? mm)
            </div>
          ) : (
            <div className="font-display text-3xl font-extrabold text-teal-800 mt-0.5 tabular-nums">
              {lengthCm.toFixed(1)} cm{" "}
              <span className="text-lg font-bold text-slate-500">({lengthMm} mm)</span>
            </div>
          )}
          {safeStart > 0 && (
            <div className="text-xs font-semibold text-amber-800 mt-0.5 tabular-nums">
              Broken-ruler challenge: starts at {safeStart.toFixed(1)} cm → ends at{" "}
              {hideReading ? "?" : `${endCm.toFixed(1)} cm`}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>Object Length</span>
            <span className="font-mono tabular-nums">
              {hideReading ? "Hidden" : `${lengthCm.toFixed(1)} cm`}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={28}
            step={0.1}
            value={lengthCm}
            onChange={(e) => setLengthCm(Number(e.target.value))}
            className="w-full accent-teal-700"
            aria-label="Object length in centimetres"
          />
          <div className="flex items-center gap-1.5">
            {[-1, -0.5, -0.1, 0.1, 0.5, 1].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() =>
                  setLengthCm((v) =>
                    Math.max(1, Math.min(28, Number((v + d).toFixed(1))))
                  )
                }
                className="flex-1 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
              >
                {d > 0 ? `+${d}` : d}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>Slide Object Along Ruler (Start Position)</span>
            <span className="font-mono tabular-nums">{safeStart.toFixed(1)} cm</span>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(0, Number((30 - lengthCm).toFixed(1)))}
            step={0.5}
            value={safeStart}
            onChange={(e) => setStartOffsetCm(Number(e.target.value))}
            className="w-full accent-amber-600"
            aria-label="Slide object along ruler"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStartOffsetCm(0)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              Align to 0 cm
            </button>
            <button
              type="button"
              onClick={() => setStartOffsetCm(Math.min(4, Math.max(0, 30 - lengthCm)))}
              className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
            >
              Offset Start (4 cm)
            </button>
          </div>
        </div>
      </div>

      {/* Crisp 0–30 cm Interactive SVG Ruler */}
      <div className="bg-white border-2 border-slate-300 rounded-2xl p-4 overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} 255`} className="w-full min-w-[760px] select-none">
          {/* Movable Object */}
          {renderObjectSvg()}

          {/* Vertical Drop Guides */}
          {showGuides && (
            <g>
              <line
                x1={objX}
                y1="104"
                x2={objX}
                y2="132"
                stroke="#0F766E"
                strokeWidth="2.5"
                strokeDasharray="4 3"
              />
              <line
                x1={objX + objW}
                y1="104"
                x2={objX + objW}
                y2="132"
                stroke="#E11D48"
                strokeWidth="2.5"
                strokeDasharray="4 3"
              />
              <circle cx={objX} cy="132" r="4.5" fill="#0F766E" />
              <circle cx={objX + objW} cy="132" r="4.5" fill="#E11D48" />
            </g>
          )}

          {/* Wooden / Classroom Clear Yellow 30 cm Ruler Body */}
          <rect
            x={padX - 18}
            y="132"
            width={svgW - (padX - 18) * 2}
            height="104"
            rx="10"
            fill="#FEF3C7"
            stroke="#92400E"
            strokeWidth="3.5"
          />

          {/* 300 mm Ticks (1 mm, 0.5 cm, and 1 cm steps) */}
          {Array.from({ length: 301 }, (_, mm) => {
            const x = padX + (mm / 10) * pxPerCm;
            const isCm = mm % 10 === 0;
            const isHalf = mm % 10 === 5;
            const tickH = isCm ? 38 : isHalf ? 26 : 15;
            return (
              <g key={mm}>
                <line
                  x1={x}
                  y1="132"
                  x2={x}
                  y2={132 + tickH}
                  stroke={isCm ? "#0F172A" : isHalf ? "#475569" : "#94A3B8"}
                  strokeWidth={isCm ? 2.4 : isHalf ? 1.8 : 1}
                />
                {isCm && (
                  <text
                    x={x}
                    y="194"
                    textAnchor="middle"
                    className="fill-slate-900 text-[15px] font-extrabold"
                  >
                    {mm / 10}
                  </text>
                )}
              </g>
            );
          })}

          <text
            x={padX}
            y="222"
            className="fill-amber-900 text-[13px] font-bold"
          >
            cm (10 mm = 1 cm)
          </text>
          <text
            x={svgW - padX}
            y="222"
            textAnchor="end"
            className="fill-amber-900 text-[13px] font-bold"
          >
            St Kieran&apos;s Classroom 30 cm Ruler
          </text>
        </svg>
      </div>
    </div>
  );
}

// ===========================================================================
// 2. MEASURING JUG (ml / l) & WEIGHING SCALES (g / kg) WITH MYSTERY TOGGLE
// ===========================================================================
export function JugAndScalesTool({ config }: MeasuresToolProps) {
  const jsCfg = config?.jugScales;
  const jsKey = JSON.stringify(jsCfg ?? null);

  const [mode, setMode] = useState<"jug" | "scales">(jsCfg?.mode ?? "jug");
  const [capacityMax, setCapacityMax] = useState<500 | 1000 | 2000>(
    jsCfg?.capacityMax ?? 1000
  );
  const [value, setValue] = useState<number>(jsCfg?.value ?? 650);
  const [step, setStep] = useState<number>(jsCfg?.step ?? 50);
  const [hideReading, setHideReading] = useState<boolean>(jsCfg?.hideReading ?? false);

  useEffect(() => {
    if (!jsCfg) return;
    if (jsCfg.mode === "jug" || jsCfg.mode === "scales") setMode(jsCfg.mode);
    const maxCap = jsCfg.capacityMax ?? capacityMax;
    if (jsCfg.capacityMax === 500 || jsCfg.capacityMax === 1000 || jsCfg.capacityMax === 2000) {
      setCapacityMax(jsCfg.capacityMax);
    }
    if (typeof jsCfg.value === "number") {
      setValue(Math.max(0, Math.min(maxCap, jsCfg.value)));
    }
    if (typeof jsCfg.step === "number" && jsCfg.step > 0) setStep(jsCfg.step);
    if (typeof jsCfg.hideReading === "boolean") setHideReading(jsCfg.hideReading);
  }, [jsKey]);

  const unitSmall = mode === "jug" ? "ml" : "g";
  const unitLarge = mode === "jug" ? "l" : "kg";
  const clampedVal = Math.max(0, Math.min(capacityMax, value));
  const fillPct = clampedVal / capacityMax;

  const majorStep = capacityMax === 500 ? 100 : capacityMax === 1000 ? 200 : 500;
  const minorStep = capacityMax === 500 ? 25 : capacityMax === 1000 ? 50 : 100;

  function formatDualMetric(val: number) {
    const large = (val / 1000).toFixed(val % 100 === 0 ? 1 : 2);
    return `${val} ${unitSmall} (${large} ${unitLarge})`;
  }

  return (
    <div className="space-y-5">
      {/* Mode & Scale Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setMode("jug")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
                mode === "jug" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              Measuring Jug (ml / l)
            </button>
            <button
              type="button"
              onClick={() => setMode("scales")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold ${
                mode === "scales" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              Weighing Scales (g / kg)
            </button>
          </div>

          <div className="flex items-center gap-1">
            {([500, 1000, 2000] as const).map((cap) => (
              <button
                key={cap}
                type="button"
                onClick={() => {
                  setCapacityMax(cap);
                  setValue((v) => Math.min(cap, v));
                }}
                className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                  capacityMax === cap
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                {cap === 500 ? `500 ${unitSmall}` : cap === 1000 ? `1 ${unitLarge}` : `2 ${unitLarge}`}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setHideReading((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border-2 text-xs font-bold ${
            hideReading
              ? "bg-amber-400 text-slate-950 border-amber-500"
              : "bg-slate-900 text-white border-slate-900"
          }`}
        >
          {hideReading ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          {hideReading ? "Reveal Mystery Reading" : "Hide Reading (Mystery)"}
        </button>
      </div>

      {/* Two-Zone Sandbox Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Interactive SVG Canvas (7 cols) */}
        <div className="lg:col-span-7 bg-white border-2 border-slate-200 rounded-2xl p-6 flex items-center justify-center min-h-[380px]">
          {mode === "jug" ? (
            <svg viewBox="0 0 420 380" className="w-full max-w-[390px] select-none">
              <defs>
                <clipPath id="jug-interior-clip">
                  <path d="M 108 55 L 288 55 L 270 336 Q 268 346 254 346 L 142 346 Q 128 346 126 336 Z" />
                </clipPath>
              </defs>

              {/* Jug Handle */}
              <path
                d="M 285 95 C 362 95 362 275 274 275"
                fill="none"
                stroke="#64748B"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 285 95 C 350 95 350 275 274 275"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="8"
                strokeLinecap="round"
              />

              {/* Pouring Spout + Glass Body */}
              <path
                d="M 86 55 L 108 82 L 126 336 Q 128 346 142 346 L 254 346 Q 268 346 270 336 L 288 55 Z"
                fill="#F8FAFC"
                stroke="#334155"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />

              {/* Animated Liquid Fill */}
              {(() => {
                const topY = 80;
                const bottomY = 344;
                const liquidH = fillPct * (bottomY - topY);
                const liquidY = bottomY - liquidH;
                return (
                  <g clipPath="url(#jug-interior-clip)">
                    <rect
                      x="90"
                      y={liquidY}
                      width="210"
                      height={liquidH + 6}
                      fill="#0EA5E9"
                      fillOpacity="0.72"
                    />
                    {clampedVal > 0 && (
                      <ellipse
                        cx="198"
                        cy={liquidY}
                        rx="94"
                        ry="7"
                        fill="#38BDF8"
                        stroke="#0284C7"
                        strokeWidth="2"
                      />
                    )}
                  </g>
                );
              })()}

              {/* Graduated Scale Markings (Major labelled + Minor unmarked!) */}
              {Array.from(
                { length: Math.floor(capacityMax / minorStep) + 1 },
                (_, i) => i * minorStep
              ).map((tickVal) => {
                const y = 344 - (tickVal / capacityMax) * (344 - 80);
                const isMajor = tickVal % majorStep === 0;
                return (
                  <g key={tickVal}>
                    <line
                      x1={isMajor ? 156 : 178}
                      y1={y}
                      x2="218"
                      y2={y}
                      stroke={isMajor ? "#0F172A" : "#475569"}
                      strokeWidth={isMajor ? 3 : 1.8}
                    />
                    {isMajor && (
                      <text
                        x="226"
                        y={y + 5}
                        className="fill-slate-900 text-[14px] font-extrabold"
                      >
                        {tickVal === 0 ? "0" : `${tickVal} ml`}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Glass Outline Re-stroke for crispness */}
              <path
                d="M 86 55 L 108 82 L 126 336 Q 128 346 142 346 L 254 346 Q 268 346 270 336 L 288 55"
                fill="none"
                stroke="#0F172A"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            /* Kitchen Weighing Scales Dial SVG (0 to capacityMax g) */
            <svg viewBox="0 0 380 380" className="w-full max-w-[360px] select-none">
              {/* Top Weighing Pan */}
              <path
                d="M 96 42 L 284 42 L 266 64 L 114 64 Z"
                fill="#CBD5E1"
                stroke="#0F172A"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <rect x="176" y="64" width="28" height="24" fill="#64748B" stroke="#0F172A" strokeWidth="3" />

              {/* Scale Casing */}
              <circle cx="190" cy="222" r="134" fill="#0F172A" />
              <circle cx="190" cy="222" r="122" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="4" />

              {/* Dial Ticks (0 at top, clockwise full 320 deg sweep or 360 deg) */}
              {Array.from(
                { length: Math.floor(capacityMax / minorStep) },
                (_, i) => i * minorStep
              ).map((tickVal) => {
                const angleDeg = (tickVal / capacityMax) * 360;
                const rad = ((angleDeg - 90) * Math.PI) / 180;
                const isMajor = tickVal % majorStep === 0;
                const rOuter = 114;
                const rInner = isMajor ? 94 : 103;
                const rLabel = 76;
                return (
                  <g key={tickVal}>
                    <line
                      x1={190 + rInner * Math.cos(rad)}
                      y1={222 + rInner * Math.sin(rad)}
                      x2={190 + rOuter * Math.cos(rad)}
                      y2={222 + rOuter * Math.sin(rad)}
                      stroke={isMajor ? "#0F172A" : "#64748B"}
                      strokeWidth={isMajor ? 3.2 : 1.6}
                    />
                    {isMajor && (
                      <text
                        x={190 + rLabel * Math.cos(rad)}
                        y={222 + rLabel * Math.sin(rad) + 5}
                        textAnchor="middle"
                        className="fill-slate-900 text-[13px] font-extrabold"
                      >
                        {tickVal === 0 ? "0" : tickVal >= 1000 && tickVal % 1000 === 0 ? `${tickVal / 1000}kg` : tickVal}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Unit Stamp */}
              <text x="190" y="274" textAnchor="middle" className="fill-slate-500 text-[12px] font-bold">
                grams (g) · max {capacityMax / 1000} kg
              </text>

              {/* Rotating Red Pointer Needle */}
              {(() => {
                const angleDeg = (clampedVal / capacityMax) * 360;
                return (
                  <g transform={`rotate(${angleDeg} 190 222)`}>
                    <polygon
                      points="185,232 190,120 195,232"
                      fill="#DC2626"
                      stroke="#7F1D1D"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })()}
              <circle cx="190" cy="222" r="11" fill="#0F172A" stroke="#F8FAFC" strokeWidth="3" />
            </svg>
          )}
        </div>

        {/* Control & Concept Deck (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl p-5 text-center space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
              {mode === "jug" ? "Liquid Volume" : "Object Mass"}
            </div>
            {hideReading ? (
              <div className="font-display text-4xl font-extrabold text-amber-700 py-2">
                ? {unitSmall}
              </div>
            ) : (
              <div className="space-y-1">
                <div className="font-display text-4xl font-extrabold text-teal-800 tabular-nums">
                  {clampedVal} {unitSmall}
                </div>
                <div className="text-sm font-bold text-slate-600 tabular-nums">
                  = {(clampedVal / 1000).toFixed(clampedVal % 100 === 0 ? 1 : 2)} {unitLarge} ·{" "}
                  Remaining to {capacityMax} {unitSmall}:{" "}
                  <span className="text-slate-900">
                    {capacityMax - clampedVal} {unitSmall}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Adjust Reading (step {minorStep} {unitSmall})</span>
              <span className="font-mono tabular-nums">
                {hideReading ? "Hidden" : formatDualMetric(clampedVal)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={capacityMax}
              step={step}
              value={clampedVal}
              onChange={(e) => setValue(Number(e.target.value))}
              className="w-full accent-teal-700"
              aria-label="Adjust scale reading"
            />
            <div className="grid grid-cols-4 gap-2">
              {[-100, -50, 50, 100].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() =>
                    setValue((v) => Math.max(0, Math.min(capacityMax, v + delta)))
                  }
                  className="py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-900 tabular-nums"
                >
                  {delta > 0 ? `+${delta}` : delta}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const steps = Math.floor(capacityMax / minorStep);
                  const rand = (Math.floor(Math.random() * (steps - 1)) + 1) * minorStep;
                  setValue(rand);
                  setHideReading(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold hover:bg-amber-200"
              >
                Random Mystery Reading
              </button>
              <button
                type="button"
                onClick={() => {
                  setValue(0);
                  setHideReading(false);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Zero
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-950 leading-relaxed">
            <strong>Scale Strategy:</strong> Count the gaps between two labelled marks (here{" "}
            <strong>{majorStep / minorStep} gaps</strong> across{" "}
            <strong>
              {majorStep} {unitSmall}
            </strong>
            ), so each unmarked line equals{" "}
            <strong>
              {minorStep} {unitSmall}
            </strong>
            .
          </div>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// 3. ANALOGUE & DIGITAL CLOCK (5-MIN & 1-MIN STEPS)
// ===========================================================================
function formatWordsTime(hours12: number, minutes: number): string {
  const nextHr = hours12 === 12 ? 1 : hours12 + 1;
  if (minutes === 0) return `${hours12} o'clock`;
  if (minutes === 15) return `Quarter past ${hours12}`;
  if (minutes === 30) return `Half past ${hours12}`;
  if (minutes === 45) return `Quarter to ${nextHr}`;
  if (minutes < 30) return `${minutes} minute${minutes === 1 ? "" : "s"} past ${hours12}`;
  const toMin = 60 - minutes;
  return `${toMin} minute${toMin === 1 ? "" : "s"} to ${nextHr}`;
}

export function AnalogueDigitalClockTool({ config }: MeasuresToolProps) {
  const cCfg = config?.clock;
  const cKey = JSON.stringify(cCfg ?? null);

  const [totalMinutes, setTotalMinutes] = useState<number>(
    ((cCfg?.hours ?? 10) % 12) * 60 + (cCfg?.minutes ?? 45)
  );
  const [stepMode, setStepMode] = useState<5 | 1>(cCfg?.stepMode ?? 5);
  const [showDigital, setShowDigital] = useState<boolean>(cCfg?.showDigital ?? true);
  const [showPastTo, setShowPastTo] = useState<boolean>(cCfg?.showPastTo ?? true);

  useEffect(() => {
    if (!cCfg) return;
    if (typeof cCfg.hours === "number" || typeof cCfg.minutes === "number") {
      const h = ((cCfg.hours ?? 10) % 12 + 12) % 12;
      const m = ((cCfg.minutes ?? 0) % 60 + 60) % 60;
      setTotalMinutes(h * 60 + m);
    }
    if (cCfg.stepMode === 5 || cCfg.stepMode === 1) setStepMode(cCfg.stepMode);
    if (typeof cCfg.showDigital === "boolean") setShowDigital(cCfg.showDigital);
    if (typeof cCfg.showPastTo === "boolean") setShowPastTo(cCfg.showPastTo);
  }, [cKey]);

  const normalized = ((totalMinutes % 720) + 720) % 720;
  const rawHour = Math.floor(normalized / 60);
  const displayHour = rawHour === 0 ? 12 : rawHour;
  const minutes = normalized % 60;

  const minuteAngle = minutes * 6;
  const hourAngle = rawHour * 30 + minutes * 0.5;

  function adjustMinutes(delta: number) {
    setTotalMinutes((prev) => prev + delta);
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setStepMode(5)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                stepMode === 5 ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              5-Min Steps
            </button>
            <button
              type="button"
              onClick={() => setStepMode(1)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                stepMode === 1 ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              1-Min Steps
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowPastTo((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold ${
              showPastTo
                ? "bg-teal-50 border-teal-300 text-teal-900"
                : "bg-white border-slate-300 text-slate-700"
            }`}
          >
            Past / To Colour Face
          </button>

          <button
            type="button"
            onClick={() => setShowDigital((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 text-xs font-bold ${
              !showDigital
                ? "bg-amber-400 text-slate-950 border-amber-500"
                : "bg-slate-900 text-white border-slate-900"
            }`}
          >
            {showDigital ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showDigital ? "Hide Digital Time" : "Reveal Digital Time"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: "o'clock", m: 0 },
            { label: "Quarter past", m: 15 },
            { label: "Half past", m: 30 },
            { label: "Quarter to", m: 45 },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setTotalMinutes(rawHour * 60 + p.m)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Clock Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 bg-white border-2 border-slate-200 rounded-2xl p-6 flex items-center justify-center">
          <svg viewBox="0 0 360 360" className="w-full max-w-[340px] select-none">
            {/* Outer Bezel */}
            <circle cx="180" cy="180" r="164" fill="#0F172A" />
            <circle cx="180" cy="180" r="152" fill="#FFFFFF" />

            {/* Past / To Semi-Circle Highlight */}
            {showPastTo && (
              <g opacity="0.22">
                <path d="M 180 28 A 152 152 0 0 1 180 332 Z" fill="#14B8A6" />
                <path d="M 180 332 A 152 152 0 0 1 180 28 Z" fill="#F59E0B" />
              </g>
            )}

            {/* Past / To Helper Labels */}
            {showPastTo && (
              <>
                <text x="242" y="184" textAnchor="middle" className="fill-teal-800 text-[12px] font-extrabold opacity-65">
                  PAST
                </text>
                <text x="118" y="184" textAnchor="middle" className="fill-amber-800 text-[12px] font-extrabold opacity-65">
                  TO
                </text>
              </>
            )}

            {/* 60 Minute Ticks (clickable to set minutes!) */}
            {Array.from({ length: 60 }, (_, m) => {
              const rad = ((m * 6 - 90) * Math.PI) / 180;
              const isFive = m % 5 === 0;
              const r1 = isFive ? 132 : 140;
              const r2 = 148;
              return (
                <line
                  key={m}
                  x1={180 + r1 * Math.cos(rad)}
                  y1={180 + r1 * Math.sin(rad)}
                  x2={180 + r2 * Math.cos(rad)}
                  y2={180 + r2 * Math.sin(rad)}
                  stroke={isFive ? "#0F172A" : "#94A3B8"}
                  strokeWidth={isFive ? 3.5 : 1.5}
                />
              );
            })}

            {/* Numbers 1–12 + Outer 5-min labels */}
            {Array.from({ length: 12 }, (_, idx) => {
              const num = idx === 0 ? 12 : idx;
              const rad = ((idx * 30 - 90) * Math.PI) / 180;
              const rx = 180 + 112 * Math.cos(rad);
              const ry = 180 + 112 * Math.sin(rad) + 7;
              return (
                <g
                  key={num}
                  onClick={() => setTotalMinutes(rawHour * 60 + idx * 5)}
                  className="cursor-pointer"
                >
                  <text
                    x={rx}
                    y={ry}
                    textAnchor="middle"
                    className="fill-slate-900 font-display text-[22px] font-extrabold hover:fill-teal-700"
                  >
                    {num}
                  </text>
                </g>
              );
            })}

            {/* Hour Hand (Short, Slate/Navy) */}
            <g transform={`rotate(${hourAngle} 180 180)`}>
              <line
                x1="180"
                y1="194"
                x2="180"
                y2="104"
                stroke="#0F172A"
                strokeWidth="10"
                strokeLinecap="round"
              />
            </g>

            {/* Minute Hand (Long, Teal) */}
            <g transform={`rotate(${minuteAngle} 180 180)`}>
              <line
                x1="180"
                y1="196"
                x2="180"
                y2="56"
                stroke="#0D9488"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
            </g>

            {/* Centre Cap */}
            <circle cx="180" cy="180" r="10" fill="#F59E0B" stroke="#0F172A" strokeWidth="3" />
          </svg>
        </div>

        {/* Digital Readout + Step Buttons */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 text-white rounded-2xl p-6 text-center space-y-2 border-2 border-slate-800">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-300 uppercase tracking-wide">
              <Clock className="w-4 h-4" />
              Digital Display
            </div>
            {showDigital ? (
              <>
                <div className="font-mono text-5xl font-extrabold tracking-wider text-white tabular-nums">
                  {String(displayHour).padStart(2, "0")}:{String(minutes).padStart(2, "0")}
                </div>
                <div className="text-base font-bold text-amber-300">
                  {formatWordsTime(displayHour, minutes)}
                </div>
              </>
            ) : (
              <div className="font-mono text-5xl font-extrabold tracking-wider text-amber-300 py-2">
                ??:??
              </div>
            )}
          </div>

          {cCfg?.elapsedPrompt && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 font-semibold">
              <strong>Lesson Challenge:</strong> {cCfg.elapsedPrompt}
            </div>
          )}

          {/* Step Controls */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="text-xs font-bold text-slate-600">
              Step Time ({stepMode}-minute intervals or quick jumps)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => adjustMinutes(-stepMode)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 font-bold text-sm hover:bg-rose-100"
              >
                <Minus className="w-4 h-4" />
                {stepMode} min{stepMode > 1 ? "s" : ""}
              </button>
              <button
                type="button"
                onClick={() => adjustMinutes(stepMode)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-teal-600 text-white font-bold text-sm hover:bg-teal-700"
              >
                <Plus className="w-4 h-4" />
                {stepMode} min{stepMode > 1 ? "s" : ""}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[-60, -15, 15, 60].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => adjustMinutes(d)}
                  className="py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800"
                >
                  {d === -60 ? "−1 hr" : d === 60 ? "+1 hr" : d > 0 ? `+${d}m` : `${d}m`}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">
              Tip: Tap any number (1–12) around the clock face to snap the minute hand directly to that 5-minute mark.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// 4. UK COINS & NOTES (£ / p) INTERACTIVE TRAY
// ===========================================================================
interface UkDenom {
  pence: number;
  label: string;
  kind: "copper" | "silver-round" | "silver-heptagon" | "bimetallic" | "note";
  size: number;
  fill: string;
  stroke: string;
  text: string;
}

const UK_DENOMINATIONS: UkDenom[] = [
  { pence: 1, label: "1p", kind: "copper", size: 46, fill: "#D97706", stroke: "#78350F", text: "#FFFBEB" },
  { pence: 2, label: "2p", kind: "copper", size: 54, fill: "#B45309", stroke: "#78350F", text: "#FFFBEB" },
  { pence: 5, label: "5p", kind: "silver-round", size: 44, fill: "#E2E8F0", stroke: "#475569", text: "#0F172A" },
  { pence: 10, label: "10p", kind: "silver-round", size: 52, fill: "#CBD5E1", stroke: "#475569", text: "#0F172A" },
  { pence: 20, label: "20p", kind: "silver-heptagon", size: 50, fill: "#E2E8F0", stroke: "#334155", text: "#0F172A" },
  { pence: 50, label: "50p", kind: "silver-heptagon", size: 58, fill: "#CBD5E1", stroke: "#334155", text: "#0F172A" },
  { pence: 100, label: "£1", kind: "bimetallic", size: 54, fill: "#FACC15", stroke: "#854D0E", text: "#422006" },
  { pence: 200, label: "£2", kind: "bimetallic", size: 60, fill: "#F59E0B", stroke: "#713F12", text: "#422006" },
  { pence: 500, label: "£5", kind: "note", size: 84, fill: "#0D9488", stroke: "#115E59", text: "#FFFFFF" },
  { pence: 1000, label: "£10", kind: "note", size: 90, fill: "#EA580C", stroke: "#7C2D12", text: "#FFFFFF" },
];

function formatGBP(pence: number): string {
  const abs = Math.abs(pence);
  const sign = pence < 0 ? "−" : "";
  if (abs < 100) return `${sign}${abs}p`;
  return `${sign}£${(abs / 100).toFixed(2)}`;
}

function CoinSvg({ denom }: { denom: UkDenom }) {
  if (denom.kind === "note") {
    return (
      <svg width={denom.size} height="48" viewBox="0 0 90 48" className="drop-shadow-xs">
        <rect x="2" y="2" width="86" height="44" rx="6" fill={denom.fill} stroke={denom.stroke} strokeWidth="2.5" />
        <rect x="7" y="7" width="76" height="34" rx="3" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" />
        <text x="45" y="30" textAnchor="middle" fill={denom.text} className="font-display text-[17px] font-extrabold">
          {denom.label}
        </text>
      </svg>
    );
  }
  if (denom.kind === "silver-heptagon") {
    return (
      <svg width={denom.size} height={denom.size} viewBox="0 0 60 60" className="drop-shadow-xs">
        <polygon
          points="30,3 51,12 57,34 43,54 17,54 3,34 9,12"
          fill={denom.fill}
          stroke={denom.stroke}
          strokeWidth="3"
        />
        <text x="30" y="35" textAnchor="middle" fill={denom.text} className="font-display text-[15px] font-extrabold">
          {denom.label}
        </text>
      </svg>
    );
  }
  if (denom.kind === "bimetallic") {
    return (
      <svg width={denom.size} height={denom.size} viewBox="0 0 60 60" className="drop-shadow-xs">
        <circle cx="30" cy="30" r="27" fill={denom.fill} stroke={denom.stroke} strokeWidth="3" />
        <circle cx="30" cy="30" r="18" fill="#E2E8F0" stroke={denom.stroke} strokeWidth="1.8" />
        <text x="30" y="35" textAnchor="middle" fill="#0F172A" className="font-display text-[15px] font-extrabold">
          {denom.label}
        </text>
      </svg>
    );
  }
  return (
    <svg width={denom.size} height={denom.size} viewBox="0 0 60 60" className="drop-shadow-xs">
      <circle cx="30" cy="30" r="27" fill={denom.fill} stroke={denom.stroke} strokeWidth="3" />
      <circle cx="30" cy="30" r="22" fill="none" stroke={denom.text} strokeOpacity="0.25" strokeWidth="1.5" />
      <text x="30" y="35" textAnchor="middle" fill={denom.text} className="font-display text-[15px] font-extrabold">
        {denom.label}
      </text>
    </svg>
  );
}

export function UkMoneyTool({ config }: MeasuresToolProps) {
  const mCfg = config?.ukMoney;
  const mKey = JSON.stringify(mCfg ?? null);

  const [trayCoins, setTrayCoins] = useState<number[]>(
    mCfg?.coins && mCfg.coins.length > 0 ? mCfg.coins : [20, 20, 10, 10, 5]
  );
  const [targetPence, setTargetPence] = useState<number>(mCfg?.targetPence ?? 65);
  const [paidPence, setPaidPence] = useState<number>(mCfg?.paidPence ?? 100);
  const [hideTotal, setHideTotal] = useState<boolean>(mCfg?.hideTotal ?? false);

  useEffect(() => {
    if (!mCfg) return;
    if (Array.isArray(mCfg.coins)) setTrayCoins(mCfg.coins);
    if (typeof mCfg.targetPence === "number") setTargetPence(mCfg.targetPence);
    if (typeof mCfg.paidPence === "number") setPaidPence(mCfg.paidPence);
    if (typeof mCfg.hideTotal === "boolean") setHideTotal(mCfg.hideTotal);
  }, [mKey]);

  const totalPence = trayCoins.reduce((acc, v) => acc + v, 0);
  const changePence = paidPence - totalPence;

  return (
    <div className="space-y-5">
      {/* Bank of UK Coins & Notes */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Coins className="w-4 h-4 text-amber-600" />
            Tap any UK Coin or Note to add to the mat:
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHideTotal((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-bold ${
                hideTotal
                  ? "bg-amber-400 text-slate-950 border-amber-500"
                  : "bg-slate-900 text-white border-slate-900"
              }`}
            >
              {hideTotal ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {hideTotal ? "Reveal Total" : "Hide Total"}
            </button>
            <button
              type="button"
              onClick={() => setTrayCoins([])}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Mat
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {UK_DENOMINATIONS.map((denom) => (
            <button
              key={denom.pence}
              type="button"
              onClick={() => setTrayCoins((prev) => [...prev, denom.pence])}
              className="p-1.5 rounded-xl hover:bg-slate-100 active:scale-95 transition-transform"
              title={`Add ${denom.label}`}
            >
              <CoinSvg denom={denom} />
            </button>
          ))}
        </div>
      </div>

      {/* Live Total + Tuck Shop Target & Change Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl p-4 text-center">
          <div className="text-xs font-bold text-slate-500 uppercase">Total on Mat</div>
          <div className="font-display text-4xl font-extrabold text-teal-800 mt-1 tabular-nums">
            {hideTotal ? "?" : formatGBP(totalPence)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {trayCoins.length} {trayCoins.length === 1 ? "item" : "items"}
            {!hideTotal && totalPence >= 100 ? ` (${totalPence}p)` : ""}
          </div>
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 text-center space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase">
            {mCfg?.shopItemLabel ? `Target: ${mCfg.shopItemLabel}` : "Target Price"}
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setTargetPence((t) => Math.max(5, t - 5))}
              className="w-7 h-7 rounded-lg bg-slate-100 font-bold hover:bg-slate-200"
            >
              −
            </button>
            <span className="font-display text-2xl font-extrabold text-slate-900 tabular-nums min-w-[74px]">
              {formatGBP(targetPence)}
            </span>
            <button
              type="button"
              onClick={() => setTargetPence((t) => Math.min(2000, t + 5))}
              className="w-7 h-7 rounded-lg bg-slate-100 font-bold hover:bg-slate-200"
            >
              +
            </button>
          </div>
          {!hideTotal && (
            <div
              className={`text-xs font-bold ${
                totalPence === targetPence
                  ? "text-emerald-700"
                  : totalPence < targetPence
                  ? "text-amber-700"
                  : "text-indigo-700"
              }`}
            >
              {totalPence === targetPence
                ? "✓ Exact amount!"
                : totalPence < targetPence
                ? `Need ${formatGBP(targetPence - totalPence)} more`
                : `${formatGBP(totalPence - targetPence)} over target`}
            </div>
          )}
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 text-center space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase">Change From</div>
          <div className="flex items-center justify-center gap-1.5">
            {[50, 100, 200, 500, 1000].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPaidPence(p)}
                className={`px-2 py-1 rounded-lg text-xs font-bold border ${
                  paidPence === p
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                {formatGBP(p)}
              </button>
            ))}
          </div>
          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums">
            {hideTotal
              ? "Change: ?"
              : changePence >= 0
              ? `Change: ${formatGBP(changePence)}`
              : `Short by ${formatGBP(Math.abs(changePence))}`}
          </div>
        </div>
      </div>

      {/* Interactive Money Mat */}
      <div className="bg-emerald-950/95 border-4 border-emerald-800 rounded-2xl p-6 min-h-[190px] flex flex-wrap items-center justify-center gap-4">
        {trayCoins.length === 0 ? (
          <p className="text-sm font-semibold text-emerald-200/80">
            Tap coins or notes above to place them onto the St Kieran&apos;s Money Mat. Tap any coin on the mat to remove it.
          </p>
        ) : (
          trayCoins.map((penceVal, idx) => {
            const denom =
              UK_DENOMINATIONS.find((d) => d.pence === penceVal) ?? UK_DENOMINATIONS[0];
            return (
              <button
                key={`${penceVal}-${idx}`}
                type="button"
                onClick={() =>
                  setTrayCoins((prev) => prev.filter((_, i) => i !== idx))
                }
                title={`Remove ${denom.label}`}
                className="hover:scale-105 active:scale-95 transition-transform"
              >
                <CoinSvg denom={denom} />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
