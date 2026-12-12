import React from "react";
import { QuestionVisual } from "../data/questionBank";

interface QuestionVisualAidProps {
  visual: QuestionVisual;
}

function renderTenFrame(red: number, yellow: number, frames: 1 | 2) {
  const totalSlots = frames * 10;
  const cells = Array.from({ length: totalSlots }, (_, idx) => {
    if (idx < red) return "red";
    if (idx < red + yellow) return "yellow";
    return "empty";
  });

  const renderSingleFrame = (slice: string[], offset: number) => (
    <div
      key={offset}
      className="grid grid-cols-5 gap-2 p-3 bg-white border-2 border-slate-800 rounded-xl shadow-sm"
    >
      {slice.map((state, idx) => (
        <div
          key={idx}
          className="w-11 h-11 sm:w-13 sm:h-13 rounded-lg border-2 border-slate-300 bg-slate-50 flex items-center justify-center"
        >
          {state === "red" && (
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-red-600 border-2 border-red-800 shadow-inner" />
          )}
          {state === "yellow" && (
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-amber-400 border-2 border-amber-600 shadow-inner" />
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {renderSingleFrame(cells.slice(0, 10), 0)}
      {frames === 2 && renderSingleFrame(cells.slice(10, 20), 10)}
    </div>
  );
}

function renderBase10(hundreds: number, tens: number, ones: number) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-6 bg-white border border-slate-200 rounded-2xl px-6 py-5">
      {hundreds > 0 && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex flex-wrap gap-2 justify-center">
            {Array.from({ length: hundreds }).map((_, i) => (
              <svg
                key={i}
                width="74"
                height="74"
                viewBox="0 0 100 100"
                className="rounded-sm border-2 border-blue-800 bg-blue-500"
              >
                {Array.from({ length: 9 }).map((__, g) => (
                  <React.Fragment key={g}>
                    <line
                      x1={(g + 1) * 10}
                      y1="0"
                      x2={(g + 1) * 10}
                      y2="100"
                      stroke="#1e40af"
                      strokeWidth="1.2"
                    />
                    <line
                      x1="0"
                      y1={(g + 1) * 10}
                      x2="100"
                      y2={(g + 1) * 10}
                      stroke="#1e40af"
                      strokeWidth="1.2"
                    />
                  </React.Fragment>
                ))}
              </svg>
            ))}
          </div>
          <span className="text-xs font-bold text-slate-600">Hundreds</span>
        </div>
      )}

      {tens > 0 && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-1.5 items-end">
            {Array.from({ length: tens }).map((_, i) => (
              <svg
                key={i}
                width="16"
                height="74"
                viewBox="0 0 16 100"
                className="rounded-xs border border-emerald-800 bg-emerald-500"
              >
                {Array.from({ length: 9 }).map((__, g) => (
                  <line
                    key={g}
                    x1="0"
                    y1={(g + 1) * 10}
                    x2="16"
                    y2={(g + 1) * 10}
                    stroke="#065f46"
                    strokeWidth="1.2"
                  />
                ))}
              </svg>
            ))}
          </div>
          <span className="text-xs font-bold text-slate-600">Tens</span>
        </div>
      )}

      {ones > 0 && (
        <div className="flex flex-col items-center gap-2">
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: ones }).map((_, i) => (
              <div
                key={i}
                className="w-5 h-5 rounded-xs bg-amber-400 border-2 border-amber-700"
              />
            ))}
          </div>
          <span className="text-xs font-bold text-slate-600">Ones</span>
        </div>
      )}
    </div>
  );
}

function renderUKCoins(
  coins: Array<"1p" | "2p" | "5p" | "10p" | "20p" | "50p" | "£1" | "£2">
) {
  const coinStyle = (coin: string) => {
    switch (coin) {
      case "1p":
        return { bg: "bg-amber-700", ring: "border-amber-900", text: "text-amber-50", size: "w-14 h-14", shape: "rounded-full" };
      case "2p":
        return { bg: "bg-amber-700", ring: "border-amber-900", text: "text-amber-50", size: "w-16 h-16", shape: "rounded-full" };
      case "5p":
        return { bg: "bg-slate-200", ring: "border-slate-500", text: "text-slate-900", size: "w-14 h-14", shape: "rounded-full" };
      case "10p":
        return { bg: "bg-slate-200", ring: "border-slate-500", text: "text-slate-900", size: "w-16 h-16", shape: "rounded-full" };
      case "20p":
        return { bg: "bg-slate-200", ring: "border-slate-600", text: "text-slate-900", size: "w-15 h-15", shape: "rounded-xl" };
      case "50p":
        return { bg: "bg-slate-200", ring: "border-slate-600", text: "text-slate-900", size: "w-18 h-18", shape: "rounded-xl" };
      case "£1":
        return { bg: "bg-amber-300", ring: "border-amber-600", text: "text-slate-900", size: "w-17 h-17", shape: "rounded-2xl" };
      case "£2":
        return { bg: "bg-amber-300", ring: "border-amber-600", text: "text-slate-900", size: "w-20 h-20", shape: "rounded-full" };
      default:
        return { bg: "bg-slate-200", ring: "border-slate-500", text: "text-slate-900", size: "w-16 h-16", shape: "rounded-full" };
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-4 py-3 px-6 bg-white border border-slate-200 rounded-2xl">
      {coins.map((coin, idx) => {
        const s = coinStyle(coin);
        const isBimetallic = coin === "£1" || coin === "£2";
        return (
          <div
            key={`${coin}-${idx}`}
            className={`${s.size} ${s.shape} ${s.bg} border-4 ${s.ring} flex items-center justify-center shadow-sm relative`}
          >
            {isBimetallic ? (
              <div className="w-[70%] h-[70%] rounded-full bg-slate-100 border border-slate-400 flex items-center justify-center">
                <span className="font-display font-extrabold text-base text-slate-900">
                  {coin}
                </span>
              </div>
            ) : (
              <span className={`font-display font-extrabold text-lg ${s.text}`}>
                {coin}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function renderClock(hour: number, minute: number) {
  const minuteAngle = minute * 6;
  const hourAngle = ((hour % 12) + minute / 60) * 30;

  return (
    <svg width="180" height="180" viewBox="0 0 200 200" className="mx-auto drop-shadow-xs">
      <circle cx="100" cy="100" r="92" fill="#FFFFFF" stroke="#0F172A" strokeWidth="6" />
      {Array.from({ length: 60 }).map((_, i) => {
        const angle = (i * 6 * Math.PI) / 180;
        const isMajor = i % 5 === 0;
        const r1 = isMajor ? 78 : 83;
        const r2 = 88;
        return (
          <line
            key={i}
            x1={100 + r1 * Math.sin(angle)}
            y1={100 - r1 * Math.cos(angle)}
            x2={100 + r2 * Math.sin(angle)}
            y2={100 - r2 * Math.cos(angle)}
            stroke={isMajor ? "#0F172A" : "#94A3B8"}
            strokeWidth={isMajor ? 3 : 1.5}
          />
        );
      })}
      {Array.from({ length: 12 }).map((_, idx) => {
        const num = idx + 1;
        const angle = (num * 30 * Math.PI) / 180;
        return (
          <text
            key={num}
            x={100 + 64 * Math.sin(angle)}
            y={100 - 64 * Math.cos(angle) + 6}
            textAnchor="middle"
            className="fill-slate-900 font-bold text-[16px]"
          >
            {num}
          </text>
        );
      })}
      {/* Hour Hand */}
      <line
        x1="100"
        y1="100"
        x2={100 + 44 * Math.sin((hourAngle * Math.PI) / 180)}
        y2={100 - 44 * Math.cos((hourAngle * Math.PI) / 180)}
        stroke="#0F172A"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Minute Hand */}
      <line
        x1="100"
        y1="100"
        x2={100 + 68 * Math.sin((minuteAngle * Math.PI) / 180)}
        y2={100 - 68 * Math.cos((minuteAngle * Math.PI) / 180)}
        stroke="#DC2626"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="100" cy="100" r="6" fill="#0F172A" />
    </svg>
  );
}

function renderNumberLine(
  min: number,
  max: number,
  step: number,
  start: number,
  jump?: number,
  mystery?: boolean
) {
  const width = 460;
  const pad = 34;
  const toX = (val: number) => pad + ((val - min) / (max - min)) * (width - pad * 2);
  const ticks: number[] = [];
  for (let v = min; v <= max; v += step) ticks.push(v);
  const startX = toX(start);
  const endVal = jump ? start + jump : start;
  const endX = toX(endVal);

  return (
    <svg viewBox={`0 0 ${width} 125`} className="w-full max-w-lg mx-auto bg-white border border-slate-200 rounded-2xl p-2">
      <line x1={pad} y1="80" x2={width - pad} y2="80" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
      {ticks.map((t) => {
        const x = toX(t);
        return (
          <g key={t}>
            <line x1={x} y1="70" x2={x} y2="90" stroke="#0F172A" strokeWidth="3" />
            <text x={x} y="112" textAnchor="middle" className="fill-slate-800 text-[14px] font-bold">
              {t}
            </text>
          </g>
        );
      })}
      {/* Start point */}
      <circle cx={startX} cy="80" r="7" fill="#0D9488" />
      <text x={startX} y="64" textAnchor="middle" className="fill-teal-800 text-[13px] font-bold">
        {start}
      </text>

      {jump !== undefined && (
        <>
          <path
            d={`M ${startX} 74 Q ${(startX + endX) / 2} 14 ${endX} 74`}
            fill="none"
            stroke="#2563EB"
            strokeWidth="3.5"
            strokeDasharray="6 4"
          />
          <rect
            x={(startX + endX) / 2 - 26}
            y="16"
            width="52"
            height="24"
            rx="8"
            fill="#2563EB"
          />
          <text
            x={(startX + endX) / 2}
            y="33"
            textAnchor="middle"
            className="fill-white text-[13px] font-bold"
          >
            {jump > 0 ? `+${jump}` : jump}
          </text>
          <circle cx={endX} cy="80" r="10" fill="#DC2626" />
          <text x={endX} y="85" textAnchor="middle" className="fill-white text-[13px] font-bold">
            {mystery ? "?" : endVal}
          </text>
        </>
      )}
    </svg>
  );
}

function renderBarChart(
  title: string,
  unit: string,
  bars: Array<{ label: string; value: number; color: string }>
) {
  const maxVal = Math.max(...bars.map((b) => b.value), 10);
  const niceMax = Math.ceil(maxVal / 5) * 5;
  const ticks = [0, Math.round(niceMax / 2), niceMax];

  return (
    <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-4">
      <div className="text-center text-sm font-bold text-slate-800 mb-3">
        {title} ({unit})
      </div>
      <div className="flex items-end gap-4 h-40 px-4 border-b-2 border-l-2 border-slate-700 relative">
        {ticks.map((t) => (
          <div
            key={t}
            style={{ bottom: `${(t / niceMax) * 100}%` }}
            className="absolute left-0 right-0 border-t border-dashed border-slate-200 pointer-events-none"
          >
            <span className="absolute -left-7 -top-2.5 text-[11px] font-mono font-bold text-slate-600 tabular-nums">
              {t}
            </span>
          </div>
        ))}
        {bars.map((bar) => {
          const heightPct = Math.max(8, (bar.value / niceMax) * 100);
          return (
            <div key={bar.label} className="flex-1 flex flex-col items-center justify-end h-full z-10">
              <span className="text-xs font-extrabold text-slate-900 mb-1 tabular-nums">
                {bar.value}
              </span>
              <div
                style={{ height: `${heightPct}%`, backgroundColor: bar.color }}
                className="w-full max-w-[64px] rounded-t-lg border-2 border-slate-900/20"
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-4 px-4 pt-2">
        {bars.map((bar) => (
          <div key={bar.label} className="flex-1 text-center text-xs font-bold text-slate-800">
            {bar.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function renderShape(
  shape:
    | "triangle"
    | "pentagon"
    | "hexagon"
    | "rectangle"
    | "cylinder"
    | "cuboid"
    | "symmetry-butterfly"
    | "right-angle"
) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-center">
      <svg width="200" height="150" viewBox="0 0 200 150">
        {shape === "triangle" && (
          <polygon
            points="100,18 175,132 25,132"
            fill="#CCFBF1"
            stroke="#0F766E"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {shape === "rectangle" && (
          <rect
            x="25"
            y="32"
            width="150"
            height="86"
            rx="4"
            fill="#DBEAFE"
            stroke="#1D4ED8"
            strokeWidth="5"
          />
        )}
        {shape === "pentagon" && (
          <polygon
            points="100,15 170,64 144,136 56,136 30,64"
            fill="#FEF3C7"
            stroke="#B45309"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {shape === "hexagon" && (
          <polygon
            points="100,14 162,48 162,108 100,140 38,108 38,48"
            fill="#E0E7FF"
            stroke="#4338CA"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {shape === "cylinder" && (
          <g>
            <path
              d="M 55 38 L 55 112 A 45 16 0 0 0 145 112 L 145 38 Z"
              fill="#CCFBF1"
              stroke="#0F766E"
              strokeWidth="4"
            />
            <ellipse
              cx="100"
              cy="38"
              rx="45"
              ry="16"
              fill="#99F6E4"
              stroke="#0F766E"
              strokeWidth="4"
            />
          </g>
        )}
        {shape === "cuboid" && (
          <g>
            <polygon
              points="40,55 130,55 130,125 40,125"
              fill="#DBEAFE"
              stroke="#1D4ED8"
              strokeWidth="4"
            />
            <polygon
              points="40,55 72,28 162,28 130,55"
              fill="#BFDBFE"
              stroke="#1D4ED8"
              strokeWidth="4"
            />
            <polygon
              points="130,55 162,28 162,98 130,125"
              fill="#93C5FD"
              stroke="#1D4ED8"
              strokeWidth="4"
            />
          </g>
        )}
        {shape === "symmetry-butterfly" && (
          <g>
            <ellipse cx="64" cy="58" rx="34" ry="26" fill="#FDE68A" stroke="#B45309" strokeWidth="3.5" />
            <ellipse cx="136" cy="58" rx="34" ry="26" fill="#FDE68A" stroke="#B45309" strokeWidth="3.5" />
            <ellipse cx="70" cy="100" rx="24" ry="20" fill="#FCD34D" stroke="#B45309" strokeWidth="3.5" />
            <ellipse cx="130" cy="100" rx="24" ry="20" fill="#FCD34D" stroke="#B45309" strokeWidth="3.5" />
            <rect x="94" y="34" width="12" height="86" rx="6" fill="#0F172A" />
            <line
              x1="100"
              y1="8"
              x2="100"
              y2="142"
              stroke="#DC2626"
              strokeWidth="3.5"
              strokeDasharray="6 5"
            />
          </g>
        )}
        {shape === "right-angle" && (
          <g>
            <line x1="45" y1="24" x2="45" y2="122" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
            <line x1="45" y1="122" x2="165" y2="122" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
            <rect x="45" y="94" width="28" height="28" fill="#FEF3C7" stroke="#DC2626" strokeWidth="4" />
          </g>
        )}
      </svg>
    </div>
  );
}

function renderMeasure(
  kind: "ruler" | "jug" | "scale",
  value: number,
  max: number,
  unit: string,
  label?: string
) {
  if (kind === "ruler") {
    const pct = Math.min(100, (value / max) * 100);
    return (
      <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <div className="text-xs font-bold text-slate-600">{label || "Measure Length"}</div>
        <div className="h-8 bg-slate-100 rounded-lg relative overflow-hidden">
          <div
            style={{ width: `${pct}%` }}
            className="h-full bg-teal-600 rounded-r-full border-r-4 border-teal-900 flex items-center justify-end pr-3 text-white text-xs font-bold"
          >
            {label}
          </div>
        </div>
        <div className="bg-amber-100 border-2 border-amber-700 rounded-md px-2 py-2">
          <div className="flex justify-between text-[11px] font-mono font-bold text-amber-950 tabular-nums">
            {Array.from({ length: 11 }).map((_, idx) => {
              const tickVal = Math.round((idx / 10) * max);
              return (
                <div key={idx} className="flex flex-col items-center">
                  <div className="w-0.5 h-2.5 bg-amber-900 mb-1" />
                  <span>{tickVal}</span>
                </div>
              );
            })}
          </div>
          <div className="text-right text-[10px] font-bold text-amber-900 mt-1">
            Scale ({unit})
          </div>
        </div>
      </div>
    );
  }

  if (kind === "jug") {
    const pct = Math.min(100, (value / max) * 100);
    return (
      <div className="bg-white border border-slate-200 rounded-2xl px-8 py-5 flex items-center justify-center gap-6">
        <div className="w-28 h-40 border-4 border-slate-700 border-t-0 rounded-b-2xl relative overflow-hidden bg-slate-50">
          <div
            style={{ height: `${pct}%` }}
            className="absolute bottom-0 left-0 right-0 bg-sky-400/80 border-t-4 border-sky-600 transition-all"
          />
          {[200, 400, 600, 800, 1000].map((mark) => (
            <div
              key={mark}
              style={{ bottom: `${(mark / max) * 100}%` }}
              className="absolute left-0 right-0 flex items-center"
            >
              <div className="w-3 h-0.5 bg-slate-800" />
              <span className="text-[10px] font-mono font-bold text-slate-900 ml-1 bg-white/75 px-1 rounded">
                {mark}
              </span>
            </div>
          ))}
        </div>
        <div className="text-left space-y-1">
          <div className="text-sm font-bold text-slate-900">{label || "Measuring Jug"}</div>
          <div className="text-xs text-slate-600">Max: {max} {unit} (1 litre)</div>
          <div className="text-xs font-mono font-semibold text-sky-800">
            Level marked at {value} {unit}
          </div>
        </div>
      </div>
    );
  }

  // Scale dial
  const angle = -120 + (value / max) * 240;
  return (
    <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 flex items-center justify-center gap-6">
      <svg width="150" height="150" viewBox="0 0 180 180">
        <circle cx="90" cy="90" r="78" fill="#F8FAFC" stroke="#0F172A" strokeWidth="5" />
        {[0, 250, 500, 750, 1000].map((v) => {
          const deg = -120 + (v / 1000) * 240;
          const rad = (deg * Math.PI) / 180;
          return (
            <text
              key={v}
              x={90 + 56 * Math.sin(rad)}
              y={90 - 56 * Math.cos(rad) + 4}
              textAnchor="middle"
              className="fill-slate-800 text-[11px] font-mono font-bold"
            >
              {v}
            </text>
          );
        })}
        <line
          x1="90"
          y1="90"
          x2={90 + 54 * Math.sin((angle * Math.PI) / 180)}
          y2={90 - 54 * Math.cos((angle * Math.PI) / 180)}
          stroke="#DC2626"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="90" cy="90" r="7" fill="#0F172A" />
      </svg>
      <div className="text-left">
        <div className="text-sm font-bold text-slate-900">{label || "Kitchen Scale"}</div>
        <div className="text-xs text-slate-600">Dial unit: {unit}</div>
        <div className="text-xs font-mono font-semibold text-red-700 mt-1">
          Pointer: {value} {unit}
        </div>
      </div>
    </div>
  );
}

function renderFractionBar(totalParts: number, shadedParts: number, label?: string) {
  return (
    <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
      {label && <div className="text-xs font-bold text-slate-600 text-center">{label}</div>}
      <div
        style={{ gridTemplateColumns: `repeat(${totalParts}, minmax(0, 1fr))` }}
        className="grid h-14 border-2 border-slate-800 rounded-lg overflow-hidden"
      >
        {Array.from({ length: totalParts }).map((_, idx) => (
          <div
            key={idx}
            className={`border-r last:border-r-0 border-slate-800 ${
              idx < shadedParts ? "bg-teal-600" : "bg-slate-50"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default function QuestionVisualAid({ visual }: QuestionVisualAidProps) {
  switch (visual.type) {
    case "ten-frame":
      return renderTenFrame(visual.red, visual.yellow ?? 0, visual.frames);
    case "base-10":
      return renderBase10(visual.hundreds, visual.tens, visual.ones);
    case "uk-coins":
      return renderUKCoins(visual.coins);
    case "clock":
      return renderClock(visual.hour, visual.minute);
    case "number-line":
      return renderNumberLine(
        visual.min,
        visual.max,
        visual.step,
        visual.start,
        visual.jump,
        visual.mystery
      );
    case "bar-chart":
      return renderBarChart(visual.title, visual.unit, visual.bars);
    case "shape":
      return renderShape(visual.shape);
    case "measure":
      return renderMeasure(
        visual.kind,
        visual.value,
        visual.max,
        visual.unit,
        visual.label
      );
    case "fraction-bar":
      return renderFractionBar(visual.totalParts, visual.shadedParts, visual.label);
  }
}
