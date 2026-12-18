import React from "react";
import { SpiralQuestionVisual } from "../types";
import { formatMathUnits } from "../utils/questionEnhancer";

interface SpiralQuestionVisualCardProps {
  visual: SpiralQuestionVisual;
  featured?: boolean;
}

const DEFAULT_BAR_COLOURS = ["#0D9488", "#F59E0B", "#3B82F6", "#8B5CF6", "#F97316", "#EC4899"];

function renderTenFrame(red: number, yellow: number, frames: 1 | 2) {
  const totalSlots = frames * 10;
  const cells = Array.from({ length: totalSlots }, (_, idx) => {
    if (idx < red) return "red";
    if (idx < red + yellow) return "yellow";
    return "empty";
  });

  const renderFrame = (slice: string[], offset: number) => (
    <div
      key={offset}
      className="grid grid-cols-5 gap-2.5 p-3.5 bg-white border-[3px] border-[#1E293B] rounded-2xl shadow-xs"
    >
      {slice.map((state, idx) => (
        <div
          key={idx}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 border-slate-300 bg-slate-50 flex items-center justify-center"
        >
          {state === "red" && (
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-rose-500 border-2 border-rose-700 shadow-inner" />
          )}
          {state === "yellow" && (
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-amber-400 border-2 border-amber-600 shadow-inner" />
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      {renderFrame(cells.slice(0, 10), 0)}
      {frames === 2 && renderFrame(cells.slice(10, 20), 10)}
    </div>
  );
}

function renderBase10(
  hundreds: number,
  tens: number,
  ones: number,
  featured = false
) {
  const flatSize = featured ? 104 : 84;
  const rodW = featured ? 22 : 18;
  return (
    <div
      className={`inline-flex flex-wrap items-end justify-center bg-white border-2 border-slate-200 rounded-2xl ${
        featured
          ? "w-full max-w-4xl mx-auto gap-10 px-8 sm:px-10 py-7 sm:py-8"
          : "gap-8 px-7 py-5"
      }`}
    >
      {hundreds > 0 && (
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex flex-wrap gap-3 justify-center">
            {Array.from({ length: hundreds }).map((_, i) => (
              <svg
                key={i}
                width={flatSize}
                height={flatSize}
                viewBox="0 0 100 100"
                className="rounded-sm border-2 border-sky-800 bg-sky-500"
              >
                {Array.from({ length: 9 }).map((__, g) => (
                  <React.Fragment key={g}>
                    <line
                      x1={(g + 1) * 10}
                      y1="0"
                      x2={(g + 1) * 10}
                      y2="100"
                      stroke="#075985"
                      strokeWidth="1.2"
                    />
                    <line
                      x1="0"
                      y1={(g + 1) * 10}
                      x2="100"
                      y2={(g + 1) * 10}
                      stroke="#075985"
                      strokeWidth="1.2"
                    />
                  </React.Fragment>
                ))}
              </svg>
            ))}
          </div>
          <span className={`${featured ? "text-sm sm:text-base" : "text-xs"} font-extrabold text-slate-600`}>
            Hundreds
          </span>
        </div>
      )}

      {tens > 0 && (
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex gap-2.5 items-end">
            {Array.from({ length: tens }).map((_, i) => (
              <svg
                key={i}
                width={rodW}
                height={flatSize}
                viewBox="0 0 18 100"
                className="rounded-xs border-2 border-teal-800 bg-teal-500"
              >
                {Array.from({ length: 9 }).map((__, g) => (
                  <line
                    key={g}
                    x1="0"
                    y1={(g + 1) * 10}
                    x2="18"
                    y2={(g + 1) * 10}
                    stroke="#115E59"
                    strokeWidth="1.3"
                  />
                ))}
              </svg>
            ))}
          </div>
          <span className={`${featured ? "text-sm sm:text-base" : "text-xs"} font-extrabold text-slate-600`}>
            Tens
          </span>
        </div>
      )}

      {ones > 0 && (
        <div className="flex flex-col items-center gap-2.5">
          <div className="grid grid-cols-5 gap-2.5">
            {Array.from({ length: ones }).map((_, i) => (
              <div
                key={i}
                className={`${
                  featured ? "w-8 h-8" : "w-6 h-6"
                } rounded-xs bg-amber-400 border-2 border-amber-700`}
              />
            ))}
          </div>
          <span className={`${featured ? "text-sm sm:text-base" : "text-xs"} font-extrabold text-slate-600`}>
            Ones
          </span>
        </div>
      )}
    </div>
  );
}

function renderBarModel(
  whole: number | "?",
  parts: Array<number | "?">,
  label?: string,
  featured = false
) {
  const numericWhole = typeof whole === "number" ? whole : null;
  const weights = parts.map((p) => {
    if (typeof p === "number" && p > 0) return p;
    if (numericWhole) {
      const knownSum = parts.reduce<number>((s, x) => (typeof x === "number" ? s + x : s), 0);
      const unknownCount = parts.filter((x) => x === "?").length || 1;
      return Math.max(1, (numericWhole - knownSum) / unknownCount);
    }
    return 1;
  });
  const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;
  const partColours = [
    "bg-teal-100 border-teal-600 text-teal-950",
    "bg-amber-100 border-amber-600 text-amber-950",
    "bg-sky-100 border-sky-600 text-sky-950",
    "bg-violet-100 border-violet-600 text-violet-950",
  ];

  return (
    <div
      className={`w-full mx-auto bg-white border-2 border-slate-200 rounded-2xl space-y-3 ${
        featured ? "max-w-4xl px-7 sm:px-9 py-6 sm:py-7" : "max-w-2xl p-5"
      }`}
    >
      {label && (
        <div
          className={`${
            featured ? "text-sm sm:text-base" : "text-xs"
          } font-extrabold text-slate-600 text-center`}
        >
          {formatMathUnits(label)}
        </div>
      )}
      {/* Top Whole Bar */}
      <div
        className={`w-full rounded-xl border-[3px] flex items-center justify-center font-display font-extrabold tabular-nums ${
          featured ? "h-16 sm:h-20 text-3xl sm:text-4xl" : "h-14 text-2xl"
        } ${
          whole === "?"
            ? "bg-rose-50 border-rose-500 text-rose-700"
            : "bg-slate-900 border-slate-900 text-white"
        }`}
      >
        {whole}
      </div>
      {/* Bottom Part Bars */}
      <div className={`flex gap-2 w-full ${featured ? "h-16 sm:h-20" : "h-14"}`}>
        {parts.map((part, idx) => {
          const pct = Math.max(16, (weights[idx] / totalWeight) * 100);
          const isUnknown = part === "?";
          return (
            <div
              key={idx}
              style={{ flexBasis: `${pct}%`, flexGrow: weights[idx] }}
              className={`rounded-xl border-[3px] flex items-center justify-center font-display font-extrabold tabular-nums ${
                featured ? "text-3xl sm:text-4xl" : "text-2xl"
              } ${
                isUnknown
                  ? "bg-rose-50 border-rose-500 text-rose-700"
                  : partColours[idx % partColours.length]
              }`}
            >
              {part}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function renderNumberLine(
  min: number,
  max: number,
  step: number,
  start: number,
  jump?: number,
  mystery?: boolean,
  featured = false
) {
  const endVal = jump !== undefined ? start + jump : start;
  const safeStep = Math.max(1, step);
  const effectiveMin = Math.min(min, Math.floor(Math.min(start, endVal) / safeStep) * safeStep);
  const effectiveMax = Math.max(max, Math.ceil(Math.max(start, endVal) / safeStep) * safeStep);
  const span = Math.max(1, effectiveMax - effectiveMin);

  const width = 580;
  const pad = 44;
  const toX = (val: number) => pad + ((val - effectiveMin) / span) * (width - pad * 2);
  const ticks: number[] = [];
  for (let v = effectiveMin; v <= effectiveMax + 0.0001; v += safeStep) {
    ticks.push(Number(v.toFixed(2)));
  }
  const startX = toX(start);
  const endX = toX(endVal);
  const midX = Math.max(36, Math.min(width - 36, (startX + endX) / 2));

  return (
    <svg
      viewBox={`0 0 ${width} 145`}
      className={`w-full mx-auto bg-white border-2 border-slate-200 rounded-2xl p-3 ${
        featured ? "max-w-4xl" : "max-w-2xl"
      }`}
      role="img"
      aria-label={`Number line from ${effectiveMin} to ${effectiveMax}`}
    >
      <line
        x1={pad}
        y1="92"
        x2={width - pad}
        y2="92"
        stroke="#1E293B"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {ticks.map((t) => {
        const x = toX(t);
        return (
          <g key={t}>
            <line x1={x} y1="81" x2={x} y2="103" stroke="#1E293B" strokeWidth="3" />
            <text
              x={x}
              y="128"
              textAnchor="middle"
              className="fill-[#1E293B] text-[15px] font-extrabold"
            >
              {t}
            </text>
          </g>
        );
      })}
      <circle cx={startX} cy="92" r="8" fill="#0D9488" />
      <text
        x={startX}
        y="74"
        textAnchor="middle"
        className="fill-teal-800 text-[15px] font-extrabold"
      >
        {start}
      </text>

      {jump !== undefined && (
        <>
          <path
            d={`M ${startX} 84 Q ${midX} 16 ${endX} 84`}
            fill="none"
            stroke="#2563EB"
            strokeWidth="4"
            strokeDasharray="7 5"
          />
          <rect
            x={midX - 32}
            y="14"
            width="64"
            height="30"
            rx="10"
            fill="#2563EB"
          />
          <text
            x={midX}
            y="34"
            textAnchor="middle"
            className="fill-white text-[15px] font-extrabold"
          >
            {jump > 0 ? `+${jump}` : jump}
          </text>
          <circle cx={endX} cy="92" r="13" fill="#E11D48" />
          <text
            x={endX}
            y="97"
            textAnchor="middle"
            className="fill-white text-[14px] font-extrabold"
          >
            {mystery ? "?" : endVal}
          </text>
        </>
      )}
    </svg>
  );
}

function renderClock(hour: number, minute: number, featured = false) {
  const minuteAngle = minute * 6;
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const clockSize = featured ? 260 : 210;

  return (
    <div
      className={`inline-flex items-center justify-center bg-white border-2 border-slate-200 rounded-3xl shadow-xs ${
        featured ? "p-6" : "p-4"
      }`}
    >
      <svg
        width={clockSize}
        height={clockSize}
        viewBox="0 0 200 200"
        role="img"
        aria-label="Analogue clock face"
      >
        <circle cx="100" cy="100" r="92" fill="#FFFFFF" stroke="#1E293B" strokeWidth="6" />
        {Array.from({ length: 60 }).map((_, i) => {
          const angle = (i * 6 * Math.PI) / 180;
          const isMajor = i % 5 === 0;
          const r1 = isMajor ? 77 : 83;
          const r2 = 88;
          return (
            <line
              key={i}
              x1={100 + r1 * Math.sin(angle)}
              y1={100 - r1 * Math.cos(angle)}
              x2={100 + r2 * Math.sin(angle)}
              y2={100 - r2 * Math.cos(angle)}
              stroke={isMajor ? "#1E293B" : "#94A3B8"}
              strokeWidth={isMajor ? 3.2 : 1.5}
            />
          );
        })}
        {Array.from({ length: 12 }).map((_, idx) => {
          const num = idx + 1;
          const angle = (num * 30 * Math.PI) / 180;
          return (
            <text
              key={num}
              x={100 + 62 * Math.sin(angle)}
              y={100 - 62 * Math.cos(angle) + 6}
              textAnchor="middle"
              className="fill-[#1E293B] font-extrabold text-[17px]"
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
          stroke="#1E293B"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        {/* Minute Hand */}
        <line
          x1="100"
          y1="100"
          x2={100 + 68 * Math.sin((minuteAngle * Math.PI) / 180)}
          y2={100 - 68 * Math.cos((minuteAngle * Math.PI) / 180)}
          stroke="#0D9488"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="100" cy="100" r="6.5" fill="#1E293B" />
      </svg>
    </div>
  );
}

function renderUKCoins(
  coins: Array<"1p" | "2p" | "5p" | "10p" | "20p" | "50p" | "£1" | "£2" | "£5" | "£10">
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
      case "£5":
        return { bg: "bg-teal-600", ring: "border-teal-800", text: "text-white", size: "w-24 h-14", shape: "rounded-xl" };
      case "£10":
        return { bg: "bg-amber-600", ring: "border-amber-800", text: "text-white", size: "w-26 h-14", shape: "rounded-xl" };
      default:
        return { bg: "bg-slate-200", ring: "border-slate-500", text: "text-slate-900", size: "w-16 h-16", shape: "rounded-full" };
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-4 py-4 px-7 bg-white border-2 border-amber-200/80 rounded-2xl">
      {coins.map((coin, idx) => {
        const s = coinStyle(coin);
        const isBimetallic = coin === "£1" || coin === "£2";
        return (
          <div
            key={`${coin}-${idx}`}
            className={`${s.size} ${s.shape} ${s.bg} border-4 ${s.ring} flex items-center justify-center shadow-xs`}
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

function PictogramGlyph({
  symbol,
  half = false,
  size = 32,
}: {
  symbol: "star" | "apple" | "book" | "circle";
  half?: boolean;
  size?: number;
}) {
  const clipId = React.useId();

  const renderShapePath = (ghost = false) => {
    const strokeOpacity = ghost ? 0.35 : 1;
    const fillOpacity = ghost ? 0.08 : 1;
    return (
      <>
        {symbol === "star" && (
          <polygon
            points="14,2 17.6,9.5 26,10.6 19.9,16.4 21.4,24.6 14,20.6 6.6,24.6 8.1,16.4 2,10.6 10.4,9.5"
            fill={ghost ? "#F59E0B" : "#F59E0B"}
            fillOpacity={fillOpacity}
            stroke={ghost ? "#94A3B8" : "#B45309"}
            strokeOpacity={strokeOpacity}
            strokeDasharray={ghost ? "2.5 2" : undefined}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}
        {symbol === "apple" && (
          <g>
            <circle
              cx="14"
              cy="16"
              r="9.5"
              fill="#EF4444"
              fillOpacity={fillOpacity}
              stroke={ghost ? "#94A3B8" : "#991B1B"}
              strokeOpacity={strokeOpacity}
              strokeDasharray={ghost ? "2.5 2" : undefined}
              strokeWidth="1.8"
            />
            {!ghost && (
              <path
                d="M14 6.5 Q16 2 20 3"
                fill="none"
                stroke="#15803D"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}
          </g>
        )}
        {symbol === "book" && (
          <g>
            <rect
              x="4"
              y="4"
              width="20"
              height="20"
              rx="3"
              fill="#3B82F6"
              fillOpacity={fillOpacity}
              stroke={ghost ? "#94A3B8" : "#1D4ED8"}
              strokeOpacity={strokeOpacity}
              strokeDasharray={ghost ? "2.5 2" : undefined}
              strokeWidth="1.8"
            />
            {!ghost && (
              <line x1="14" y1="4" x2="14" y2="24" stroke="#DBEAFE" strokeWidth="2" />
            )}
          </g>
        )}
        {symbol === "circle" && (
          <circle
            cx="14"
            cy="14"
            r="10"
            fill="#14B8A6"
            fillOpacity={fillOpacity}
            stroke={ghost ? "#94A3B8" : "#0F766E"}
            strokeOpacity={strokeOpacity}
            strokeDasharray={ghost ? "2.5 2" : undefined}
            strokeWidth="2"
          />
        )}
      </>
    );
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      className="shrink-0"
      aria-label={half ? `Half ${symbol}` : `Full ${symbol}`}
    >
      {half && (
        <defs>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="14" height="28" />
          </clipPath>
        </defs>
      )}
      {half && renderShapePath(true)}
      <g clipPath={half ? `url(#${clipId})` : undefined}>
        {renderShapePath(false)}
      </g>
      {half && (
        <line
          x1="14"
          y1="4"
          x2="14"
          y2="25.5"
          stroke="#1E293B"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

function renderPictogram(
  title: string,
  keyVal: number,
  symbol: "star" | "apple" | "book" | "circle",
  rows: Array<{ label: string; value: number }>,
  featured = false
) {
  const glyphSize = featured ? 48 : 34;
  const keyGlyphSize = featured ? 34 : 26;

  return (
    <div
      className={`w-full mx-auto bg-white border-2 border-slate-200 rounded-2xl text-left ${
        featured
          ? "max-w-4xl px-6 sm:px-9 py-6 sm:py-7 space-y-4"
          : "max-w-2xl p-5 space-y-3"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200">
        <span
          className={`font-display font-extrabold text-[#1E293B] ${
            featured ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
          }`}
        >
          {title}
        </span>
        <span
          className={`inline-flex items-center gap-2.5 font-extrabold text-[#1E293B] bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-1.5 ${
            featured ? "text-base sm:text-lg" : "text-xs sm:text-sm"
          }`}
        >
          <span className="text-slate-600">Key:</span>
          <PictogramGlyph symbol={symbol} size={keyGlyphSize} />
          <span className="font-mono tabular-nums">= {keyVal}</span>
        </span>
      </div>

      <div className="divide-y divide-slate-200/80">
        {rows.map((row) => {
          const wholeCount = Math.floor(row.value / keyVal);
          const hasHalf = row.value % keyVal >= keyVal / 2;
          return (
            <div
              key={row.label}
              className={`flex items-center ${
                featured ? "py-4 sm:py-5 gap-5 sm:gap-7" : "py-3 gap-4"
              }`}
            >
              <div
                className={`font-display font-extrabold text-[#1E293B] shrink-0 ${
                  featured
                    ? "w-32 sm:w-44 text-lg sm:text-2xl"
                    : "w-28 sm:w-36 text-sm sm:text-base"
                }`}
              >
                {row.label}
              </div>
              <div
                className={`flex flex-wrap items-center ${
                  featured ? "gap-3 sm:gap-4" : "gap-2.5"
                }`}
              >
                {Array.from({ length: Math.min(wholeCount, 12) }).map((_, i) => (
                  <PictogramGlyph key={i} symbol={symbol} size={glyphSize} />
                ))}
                {hasHalf && <PictogramGlyph symbol={symbol} half size={glyphSize} />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function renderBarChart(
  title: string,
  unit: string,
  bars: Array<{ label: string; value: number; color?: string }>,
  hideValues = true,
  featured = false
) {
  const maxVal = Math.max(...bars.map((b) => b.value), 10);
  const step = maxVal <= 12 ? 2 : maxVal <= 25 ? 5 : 10;
  const niceMax = Math.ceil(maxVal / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= niceMax; v += step) ticks.push(v);

  return (
    <div
      className={`w-full mx-auto bg-white border-2 border-slate-200 rounded-2xl ${
        featured ? "max-w-4xl px-7 sm:px-9 py-6 sm:py-7" : "max-w-2xl p-5"
      }`}
    >
      <div
        className={`text-center font-display font-extrabold text-[#1E293B] mb-5 ${
          featured ? "text-xl sm:text-2xl" : "text-base"
        }`}
      >
        {title} ({unit})
      </div>
      <div
        className={`flex items-end gap-5 pl-12 pr-4 border-b-[3px] border-l-[3px] border-[#1E293B] relative ml-4 ${
          featured ? "h-56 sm:h-64" : "h-48"
        }`}
      >
        {ticks.map((t) => (
          <div
            key={t}
            style={{ bottom: `${(t / niceMax) * 100}%` }}
            className="absolute left-0 right-0 border-t border-dashed border-slate-200 pointer-events-none"
          >
            <span
              className={`absolute -left-11 -top-2.5 font-mono font-extrabold text-slate-600 tabular-nums w-9 text-right ${
                featured ? "text-sm sm:text-base" : "text-xs"
              }`}
            >
              {t}
            </span>
          </div>
        ))}
        {bars.map((bar, idx) => {
          const heightPct = Math.max(4, (bar.value / niceMax) * 100);
          const barColor = bar.color || DEFAULT_BAR_COLOURS[idx % DEFAULT_BAR_COLOURS.length];
          return (
            <div key={bar.label} className="flex-1 flex flex-col items-center justify-end h-full z-10">
              {!hideValues && (
                <span className="text-sm font-extrabold text-[#1E293B] mb-1 tabular-nums">
                  {bar.value}
                </span>
              )}
              <div
                style={{ height: `${heightPct}%`, backgroundColor: barColor }}
                className={`w-full rounded-t-xl border-2 border-slate-900/20 ${
                  featured ? "max-w-[92px]" : "max-w-[68px]"
                }`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-5 pl-12 pr-4 pt-3 ml-4">
        {bars.map((bar) => (
          <div
            key={bar.label}
            className={`flex-1 text-center font-extrabold text-[#1E293B] ${
              featured ? "text-base sm:text-lg" : "text-sm"
            }`}
          >
            {bar.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function renderShape(
  shape: Extract<SpiralQuestionVisual, { type: "shape" }>["shape"],
  dimensionLabels?: string[],
  featured = false
) {
  return (
    <div
      className={`inline-flex items-center justify-center bg-white border-2 border-slate-200 rounded-2xl ${
        featured ? "px-10 py-6" : "px-7 py-5"
      }`}
    >
      <svg
        width={featured ? 300 : 240}
        height={featured ? 210 : 170}
        viewBox="0 0 240 170"
        role="img"
        aria-label={shape}
      >
        {shape === "triangle" && (
          <polygon
            points="120,18 205,146 35,146"
            fill="#CCFBF1"
            stroke="#0F766E"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {shape === "square" && (
          <rect
            x="60"
            y="25"
            width="120"
            height="120"
            rx="4"
            fill="#FEF3C7"
            stroke="#D97706"
            strokeWidth="5"
          />
        )}
        {shape === "rectangle" && (
          <g>
            <rect
              x="35"
              y="38"
              width="165"
              height="92"
              rx="4"
              fill="#DBEAFE"
              stroke="#1D4ED8"
              strokeWidth="5"
            />
            {dimensionLabels?.[0] && (
              <text x="117" y="28" textAnchor="middle" className="fill-[#1E293B] text-[15px] font-extrabold">
                {formatMathUnits(dimensionLabels[0])}
              </text>
            )}
            {dimensionLabels?.[1] && (
              <text x="216" y="88" textAnchor="middle" className="fill-[#1E293B] text-[15px] font-extrabold">
                {formatMathUnits(dimensionLabels[1])}
              </text>
            )}
          </g>
        )}
        {shape === "pentagon" && (
          <polygon
            points="120,16 196,70 167,150 73,150 44,70"
            fill="#FEF3C7"
            stroke="#B45309"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {shape === "hexagon" && (
          <polygon
            points="120,16 188,52 188,118 120,154 52,118 52,52"
            fill="#EDE9FE"
            stroke="#6D28D9"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {shape === "octagon" && (
          <polygon
            points="92,20 148,20 188,60 188,112 148,152 92,152 52,112 52,60"
            fill="#FFEDD5"
            stroke="#C2410C"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
        {shape === "cube" && (
          <g>
            <polygon points="60,58 148,58 148,146 60,146" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="4" />
            <polygon points="60,58 92,28 180,28 148,58" fill="#BFDBFE" stroke="#1D4ED8" strokeWidth="4" />
            <polygon points="148,58 180,28 180,116 148,146" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="4" />
          </g>
        )}
        {shape === "cuboid" && (
          <g>
            <polygon points="42,62 152,62 152,140 42,140" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="4" />
            <polygon points="42,62 78,32 188,32 152,62" fill="#BFDBFE" stroke="#1D4ED8" strokeWidth="4" />
            <polygon points="152,62 188,32 188,110 152,140" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="4" />
          </g>
        )}
        {shape === "cylinder" && (
          <g>
            <path d="M 70 42 L 70 126 A 50 18 0 0 0 170 126 L 170 42 Z" fill="#CCFBF1" stroke="#0F766E" strokeWidth="4" />
            <ellipse cx="120" cy="42" rx="50" ry="18" fill="#99F6E4" stroke="#0F766E" strokeWidth="4" />
          </g>
        )}
        {shape === "square-pyramid" && (
          <g>
            <polygon points="120,20 55,134 150,144" fill="#FFEDD5" stroke="#C2410C" strokeWidth="4" strokeLinejoin="round" />
            <polygon points="120,20 150,144 190,114" fill="#FED7AA" stroke="#C2410C" strokeWidth="4" strokeLinejoin="round" />
          </g>
        )}
        {shape === "symmetry-butterfly" && (
          <g>
            <ellipse cx="80" cy="64" rx="38" ry="28" fill="#FDE68A" stroke="#B45309" strokeWidth="3.5" />
            <ellipse cx="160" cy="64" rx="38" ry="28" fill="#FDE68A" stroke="#B45309" strokeWidth="3.5" />
            <ellipse cx="86" cy="112" rx="26" ry="22" fill="#FCD34D" stroke="#B45309" strokeWidth="3.5" />
            <ellipse cx="154" cy="112" rx="26" ry="22" fill="#FCD34D" stroke="#B45309" strokeWidth="3.5" />
            <rect x="114" y="38" width="12" height="96" rx="6" fill="#1E293B" />
            <line x1="120" y1="8" x2="120" y2="162" stroke="#DC2626" strokeWidth="3.5" strokeDasharray="7 5" />
          </g>
        )}
        {shape === "right-angle" && (
          <g>
            <line x1="58" y1="24" x2="58" y2="138" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
            <line x1="58" y1="138" x2="192" y2="138" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
            <rect x="58" y="106" width="32" height="32" fill="#FEF3C7" stroke="#DC2626" strokeWidth="4" />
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
  label?: string,
  hideReading = true,
  featured = false
) {
  if (kind === "ruler") {
    const pct = Math.min(100, (value / max) * 100);
    return (
      <div
        className={`w-full mx-auto bg-white border-2 border-slate-200 rounded-2xl space-y-3 ${
          featured ? "max-w-4xl px-7 sm:px-9 py-6" : "max-w-2xl p-5"
        }`}
      >
        <div
          className={`${
            featured ? "text-sm sm:text-base" : "text-xs"
          } font-extrabold text-slate-600 text-left`}
        >
          {label || "Object to measure"}
        </div>
        <div className="h-9 bg-slate-100 rounded-xl relative overflow-hidden">
          <div
            style={{ width: `${pct}%` }}
            className="h-full bg-teal-600 rounded-r-full border-r-4 border-teal-900 flex items-center justify-end pr-3 text-white text-xs font-extrabold"
          >
            {label}
          </div>
        </div>
        <div className="bg-amber-100 border-2 border-amber-700 rounded-lg px-2.5 py-2">
          <div className="flex justify-between text-xs font-mono font-extrabold text-amber-950 tabular-nums">
            {Array.from({ length: 11 }).map((_, idx) => {
              const tickVal = Math.round((idx / 10) * max);
              return (
                <div key={idx} className="flex flex-col items-center">
                  <div className="w-0.5 h-3 bg-amber-900 mb-1" />
                  <span>{tickVal}</span>
                </div>
              );
            })}
          </div>
          <div className="text-right text-[11px] font-bold text-amber-900 mt-1">
            Scale ({unit})
          </div>
        </div>
      </div>
    );
  }

  if (kind === "jug") {
    const pct = Math.min(100, (value / max) * 100);
    const marks = [0.2, 0.4, 0.6, 0.8, 1].map((f) => Math.round(max * f));
    return (
      <div className="inline-flex items-center justify-center gap-7 bg-white border-2 border-amber-200/80 rounded-2xl px-8 py-5">
        <div className="w-32 h-44 border-4 border-[#1E293B] border-t-0 rounded-b-2xl relative overflow-hidden bg-slate-50">
          <div
            style={{ height: `${pct}%` }}
            className="absolute bottom-0 left-0 right-0 bg-sky-400/85 border-t-4 border-sky-600"
          />
          {marks.map((mark) => (
            <div
              key={mark}
              style={{ bottom: `${(mark / max) * 100}%` }}
              className="absolute left-0 right-0 flex items-center"
            >
              <div className="w-3.5 h-0.5 bg-[#1E293B]" />
              <span className="text-[11px] font-mono font-extrabold text-[#1E293B] ml-1.5 bg-white/85 px-1 rounded tabular-nums">
                {mark}
              </span>
            </div>
          ))}
        </div>
        <div className="text-left space-y-1">
          <div className="text-base font-extrabold text-[#1E293B]">
            {label || "Measuring Jug"}
          </div>
          <div className="text-xs font-semibold text-slate-600">
            Capacity: {`${max}\u00A0${unit}`}
          </div>
          {!hideReading && (
            <div className="text-sm font-mono font-extrabold text-sky-800">
              {`${value}\u00A0${unit}`}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Scale dial (spoiler-free when hideReading = true)
  const angle = -120 + (value / max) * 240;
  const dialTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  return (
    <div className="inline-flex items-center justify-center gap-7 bg-white border-2 border-amber-200/80 rounded-2xl px-8 py-5">
      <svg width="175" height="175" viewBox="0 0 180 180" role="img" aria-label="Weighing scales dial">
        <circle cx="90" cy="90" r="80" fill="#F8FAFC" stroke="#1E293B" strokeWidth="5.5" />
        {dialTicks.map((v) => {
          const deg = -120 + (v / max) * 240;
          const rad = (deg * Math.PI) / 180;
          return (
            <text
              key={v}
              x={90 + 56 * Math.sin(rad)}
              y={90 - 56 * Math.cos(rad) + 4}
              textAnchor="middle"
              className="fill-[#1E293B] text-[12px] font-mono font-extrabold"
            >
              {v}
            </text>
          );
        })}
        <line
          x1="90"
          y1="90"
          x2={90 + 55 * Math.sin((angle * Math.PI) / 180)}
          y2={90 - 55 * Math.cos((angle * Math.PI) / 180)}
          stroke="#DC2626"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <circle cx="90" cy="90" r="7.5" fill="#1E293B" />
      </svg>
      <div className="text-left space-y-1">
        <div className="text-base font-extrabold text-[#1E293B]">
          {label || "Weighing Scales"}
        </div>
        <div className="text-xs font-semibold text-slate-600">Unit: {unit}</div>
        {!hideReading && (
          <div className="text-sm font-mono font-extrabold text-rose-700">
            {`${value}\u00A0${unit}`}
          </div>
        )}
      </div>
    </div>
  );
}

function renderFractionBar(
  totalParts: number,
  shadedParts: number,
  label?: string,
  secondBar?: { totalParts: number; shadedParts: number; label?: string },
  featured = false
) {
  const drawStrip = (total: number, shaded: number, colour: string, caption?: string) => (
    <div className="space-y-2">
      {caption && (
        <div
          className={`${
            featured ? "text-sm sm:text-base" : "text-xs"
          } font-extrabold text-slate-600 text-left`}
        >
          {caption}
        </div>
      )}
      <div
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        className={`grid border-[3px] border-[#1E293B] rounded-xl overflow-hidden ${
          featured ? "h-16 sm:h-20" : "h-14"
        }`}
      >
        {Array.from({ length: total }).map((_, idx) => (
          <div
            key={idx}
            className={`border-r-2 last:border-r-0 border-[#1E293B] ${
              idx < shaded ? colour : "bg-slate-50"
            }`}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div
      className={`w-full mx-auto bg-white border-2 border-slate-200 rounded-2xl space-y-4 ${
        featured ? "max-w-4xl px-7 sm:px-9 py-6 sm:py-7" : "max-w-2xl p-5"
      }`}
    >
      {drawStrip(totalParts, shadedParts, "bg-teal-500", label)}
      {secondBar &&
        drawStrip(secondBar.totalParts, secondBar.shadedParts, "bg-amber-400", secondBar.label)}
    </div>
  );
}

export default function SpiralQuestionVisualCard({
  visual,
  featured = false,
}: SpiralQuestionVisualCardProps) {
  switch (visual.type) {
    case "ten-frame":
      return renderTenFrame(visual.red, visual.yellow ?? 0, visual.frames);
    case "base-10":
      return renderBase10(visual.hundreds, visual.tens, visual.ones, featured);
    case "bar-model":
      return renderBarModel(visual.whole, visual.parts, visual.label, featured);
    case "number-line":
      return renderNumberLine(
        visual.min,
        visual.max,
        visual.step,
        visual.start,
        visual.jump,
        visual.mystery,
        featured
      );
    case "clock":
      return renderClock(visual.hour, visual.minute, featured);
    case "uk-coins":
      return renderUKCoins(visual.coins);
    case "pictogram":
      return renderPictogram(visual.title, visual.keyVal, visual.symbol, visual.rows, featured);
    case "bar-chart":
      return renderBarChart(visual.title, visual.unit, visual.bars, visual.hideValues, featured);
    case "shape":
      return renderShape(visual.shape, visual.dimensionLabels, featured);
    case "measure":
      return renderMeasure(
        visual.kind,
        visual.value,
        visual.max,
        visual.unit,
        visual.label,
        visual.hideReading,
        featured
      );
    case "fraction-bar":
      return renderFractionBar(
        visual.totalParts,
        visual.shadedParts,
        visual.label,
        visual.secondBar,
        featured
      );
  }
}
