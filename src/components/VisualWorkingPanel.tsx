import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FastForward,
  RotateCcw,
} from "lucide-react";
import {
  ArrayGroupsWorking,
  BarModelWorking,
  ColumnArithmeticWorking,
  DiagramSpotlightWorking,
  NumberLineWorking,
  PartitionBranchWorking,
  VisualWorkingPlan,
} from "../utils/visualWorkingBuilder";
import { formatMathUnits } from "../utils/questionEnhancer";

interface VisualWorkingPanelProps {
  plan: VisualWorkingPlan;
  questionId: string;
}

const COLUMN_HEADER_STYLES: Record<string, string> = {
  TTh: "text-purple-700 bg-purple-50",
  Th: "text-violet-700 bg-violet-50",
  H: "text-sky-800 bg-sky-50",
  T: "text-teal-800 bg-teal-50",
  U: "text-amber-800 bg-amber-50",
  t: "text-rose-700 bg-rose-50",
  h: "text-pink-700 bg-pink-50",
};

function getTotalSteps(plan: VisualWorkingPlan): number {
  const p = plan.payload;
  switch (p.kind) {
    case "column-arithmetic":
      return p.steps.length;
    case "partition-branch":
      return p.steps.length;
    case "number-line":
      return p.mode === "rounding" && p.rounding
        ? p.rounding.steps.length
        : Math.max(1, p.jumps.length + 1);
    case "bar-model":
      return p.steps.length;
    case "array-groups":
      return p.steps.length;
    case "diagram-spotlight":
      return p.steps.length;
  }
}

function ColumnArithmeticView({
  data,
  stepIdx,
}: {
  data: ColumnArithmeticWorking;
  stepIdx: number;
}) {
  const step = data.steps[Math.min(stepIdx, data.steps.length - 1)];
  const crossedSet = new Set(step.crossedCols);
  const cols = data.columnLabels;
  const isFinalStep = stepIdx >= data.steps.length - 1;

  // Build visual slot list including optional decimal point separator
  const renderDecimalSeparator = (colIdx: number) =>
    data.decimalPointAfterCol === colIdx ? (
      <div
        key={`dec-${colIdx}`}
        className="w-4 flex items-center justify-center font-mono font-extrabold text-3xl text-[#1E293B]"
        aria-hidden="true"
      >
        .
      </div>
    ) : null;

  return (
    <div className="space-y-5">
      {/* Aligned Place-Value Calculation Grid */}
      <div className="flex justify-center">
        <div className="inline-flex flex-col bg-white border-2 border-slate-200 rounded-2xl px-6 sm:px-9 py-5 shadow-xs">
          {/* Place Value Column Headers (H / T / U) */}
          <div className="flex items-center gap-2 sm:gap-3 mb-2">
            <div className="w-10 shrink-0" />
            {cols.map((lbl, idx) => (
              <React.Fragment key={`hdr-${idx}`}>
                <div
                  className={`w-14 sm:w-16 py-1 rounded-lg text-center font-mono text-sm font-extrabold tracking-wide ${
                    COLUMN_HEADER_STYLES[lbl] ?? "text-slate-700 bg-slate-100"
                  } ${
                    step.activeCol === idx
                      ? "ring-2 ring-[#0F766E] shadow-xs"
                      : ""
                  }`}
                >
                  {lbl}
                </div>
                {data.decimalPointAfterCol === idx && <div className="w-4" />}
              </React.Fragment>
            ))}
          </div>

          {/* Exchange / Replacement Digit Row (shown when borrowing in subtraction) */}
          {data.operation === "−" && (
            <div className="flex items-center gap-2 sm:gap-3 h-8">
              <div className="w-10 shrink-0" />
              {cols.map((_, idx) => {
                const override = step.topOverrides[idx];
                return (
                  <React.Fragment key={`ovr-${idx}`}>
                    <div className="w-14 sm:w-16 flex items-center justify-center">
                      {override !== undefined && (
                        <span className="font-mono text-xl sm:text-2xl font-extrabold text-rose-600 tabular-nums">
                          {override}
                        </span>
                      )}
                    </div>
                    {data.decimalPointAfterCol === idx && <div className="w-4" />}
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Top Number Row */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-10 shrink-0" />
            {data.topDigits.map((digit, idx) => {
              const isCrossed = crossedSet.has(idx);
              const hasBorrowOne = Boolean(step.borrowOnes[idx]);
              const isActive = step.activeCol === idx;
              return (
                <React.Fragment key={`top-${idx}`}>
                  <div
                    className={`w-14 sm:w-16 h-13 sm:h-14 rounded-xl flex items-center justify-center relative transition-colors ${
                      isActive ? "bg-teal-50/90" : ""
                    }`}
                  >
                    {digit !== null && (
                      <div className="relative inline-flex items-baseline justify-center">
                        {hasBorrowOne && (
                          <span className="font-mono text-xl sm:text-2xl font-extrabold text-rose-600 -mr-0.5 tabular-nums">
                            1
                          </span>
                        )}
                        <span
                          className={`font-mono text-3xl sm:text-4xl font-extrabold tabular-nums ${
                            isCrossed ? "text-slate-400" : "text-[#1E293B]"
                          }`}
                        >
                          {digit}
                        </span>
                        {isCrossed && (
                          <svg
                            viewBox="0 0 36 36"
                            className="absolute inset-0 w-full h-full pointer-events-none"
                            aria-hidden="true"
                          >
                            <line
                              x1="4"
                              y1="32"
                              x2="32"
                              y2="4"
                              stroke="#E11D48"
                              strokeWidth="3.5"
                              strokeLinecap="round"
                            />
                          </svg>
                        )}
                      </div>
                    )}
                  </div>
                  {renderDecimalSeparator(idx)}
                </React.Fragment>
              );
            })}
          </div>

          {/* Bottom Number Row with Operator */}
          <div className="flex items-center gap-2 sm:gap-3 mt-1">
            <div className="w-10 shrink-0 flex items-center justify-center font-mono text-3xl sm:text-4xl font-extrabold text-[#0F766E]">
              {data.operation}
            </div>
            {data.bottomDigits.map((digit, idx) => {
              const isActive = step.activeCol === idx;
              return (
                <React.Fragment key={`bot-${idx}`}>
                  <div
                    className={`w-14 sm:w-16 h-12 sm:h-13 rounded-xl flex items-center justify-center transition-colors ${
                      isActive ? "bg-teal-50/90" : ""
                    }`}
                  >
                    {digit !== null && (
                      <span className="font-mono text-3xl sm:text-4xl font-extrabold text-[#1E293B] tabular-nums">
                        {digit}
                      </span>
                    )}
                  </div>
                  {renderDecimalSeparator(idx)}
                </React.Fragment>
              );
            })}
          </div>

          {/* Horizontal Equals Bar */}
          <div className="my-2 border-t-[4px] border-[#1E293B] rounded-full" />

          {/* Answer Row */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-10 shrink-0" />
            {step.revealedResult.map((ans, idx) => {
              const isActive = step.activeCol === idx;
              return (
                <React.Fragment key={`ans-${idx}`}>
                  <div
                    className={`w-14 sm:w-16 h-13 sm:h-14 rounded-xl flex items-center justify-center border-2 transition-all ${
                      ans !== null
                        ? isFinalStep
                          ? "bg-emerald-50 border-emerald-500 text-emerald-900"
                          : isActive
                          ? "bg-teal-100 border-teal-600 text-teal-950"
                          : "bg-slate-50 border-slate-200 text-[#1E293B]"
                        : "bg-slate-50/50 border-dashed border-slate-200 text-slate-300"
                    }`}
                  >
                    <span className="font-mono text-3xl sm:text-4xl font-extrabold tabular-nums">
                      {ans !== null ? ans : "·"}
                    </span>
                  </div>
                  {renderDecimalSeparator(idx)}
                </React.Fragment>
              );
            })}
          </div>

          {/* Carried Digits Row (for Column Addition) */}
          {data.operation === "+" && Object.keys(step.carries).length > 0 && (
            <div className="flex items-center gap-2 sm:gap-3 mt-1.5">
              <div className="w-10 shrink-0 text-[10px] font-extrabold text-amber-700 text-right pr-1">
                carry
              </div>
              {cols.map((_, idx) => {
                const carryVal = step.carries[idx];
                return (
                  <React.Fragment key={`car-${idx}`}>
                    <div className="w-14 sm:w-16 h-7 flex items-center justify-center">
                      {carryVal !== undefined && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 border border-amber-400 font-mono text-sm font-extrabold text-amber-900 tabular-nums">
                          +{carryVal}
                        </span>
                      )}
                    </div>
                    {data.decimalPointAfterCol === idx && <div className="w-4" />}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Step Explanation Bar */}
      <div className="bg-sky-50/80 border border-sky-200 rounded-2xl px-5 py-3.5 text-left space-y-1">
        <div className="text-sm font-extrabold text-[#0F766E]">
          {formatMathUnits(step.title)}
        </div>
        <p className="text-base font-semibold text-[#1E293B] leading-snug">
          {formatMathUnits(step.caption)}
        </p>
      </div>
    </div>
  );
}

function PartitionBranchView({
  data,
  stepIdx,
}: {
  data: PartitionBranchWorking;
  stepIdx: number;
}) {
  const step = data.steps[Math.min(stepIdx, data.steps.length - 1)];
  const showTransform = stepIdx >= 1;
  const showCombine = stepIdx >= 2 && Boolean(data.combineEquation);
  const branchCount = data.branches.length;

  return (
    <div className="space-y-5">
      <div className="bg-white border-2 border-slate-200 rounded-2xl px-5 py-6 flex flex-col items-center">
        {/* Root Node */}
        <div className="inline-flex flex-col items-center">
          <div className="px-7 py-3 rounded-2xl bg-[#1E293B] text-white font-mono text-3xl font-extrabold tabular-nums shadow-xs">
            {data.rootValue}
          </div>
          {data.rootSubLabel && (
            <span className="mt-1 text-xs font-extrabold text-slate-600">
              {data.rootSubLabel}
            </span>
          )}
        </div>

        {/* SVG Branch Lines */}
        <svg
          viewBox="0 0 360 44"
          className="w-full max-w-md h-11 overflow-visible"
          aria-hidden="true"
        >
          {data.branches.map((_, idx) => {
            const targetX =
              branchCount === 1
                ? 180
                : 45 + (idx / (branchCount - 1)) * 270;
            return (
              <line
                key={idx}
                x1="180"
                y1="2"
                x2={targetX}
                y2="42"
                stroke="#0F766E"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Partitioned Child Nodes */}
        <div className="w-full max-w-lg grid gap-3" style={{ gridTemplateColumns: `repeat(${branchCount}, minmax(0, 1fr))` }}>
          {data.branches.map((branch, idx) => (
            <div key={idx} className="flex flex-col items-center gap-2">
              <div
                className={`w-full py-2.5 px-3 rounded-xl border-2 text-center font-mono text-2xl font-extrabold tabular-nums ${
                  branch.highlight && showTransform
                    ? "bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-200"
                    : "bg-amber-50 border-amber-400 text-[#1E293B]"
                }`}
              >
                {branch.part}
              </div>

              {branch.operationNote && (
                <span className="text-xs font-extrabold text-slate-600">
                  {branch.operationNote}
                </span>
              )}

              {showTransform && branch.transformed && (
                <>
                  <div className="text-teal-700 font-extrabold text-lg leading-none">
                    ↓
                  </div>
                  <div className="w-full py-2.5 px-3 rounded-xl bg-teal-50 border-2 border-teal-500 text-center font-mono text-2xl font-extrabold text-teal-950 tabular-nums">
                    {branch.transformed}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Recombine Result Row */}
        {showCombine && data.combineEquation && (
          <div className="mt-5 inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-emerald-50 border-2 border-emerald-500 font-mono text-xl sm:text-2xl font-extrabold text-emerald-950 tabular-nums">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            {formatMathUnits(data.combineEquation)}
          </div>
        )}
      </div>

      {/* Step Explanation */}
      <div className="bg-sky-50/80 border border-sky-200 rounded-2xl px-5 py-3.5 text-left space-y-1">
        <div className="text-sm font-extrabold text-[#0F766E]">
          {formatMathUnits(step.title)}
        </div>
        <p className="text-base font-semibold text-[#1E293B] leading-snug">
          {formatMathUnits(step.caption)}
        </p>
      </div>
    </div>
  );
}

function NumberLineView({
  data,
  stepIdx,
}: {
  data: NumberLineWorking;
  stepIdx: number;
}) {
  if (data.mode === "rounding" && data.rounding) {
    const r = data.rounding;
    const step = r.steps[Math.min(stepIdx, r.steps.length - 1)];
    const width = 520;
    const pad = 48;
    const toX = (v: number) =>
      pad + ((v - r.low) / Math.max(1, r.high - r.low)) * (width - pad * 2);
    const targetX = toX(r.target);
    const midX = toX(r.mid);
    const destX = toX(r.result);

    return (
      <div className="space-y-4">
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4">
          <svg viewBox={`0 0 ${width} 145`} className="w-full max-w-xl mx-auto">
            <line
              x1={pad}
              y1="94"
              x2={width - pad}
              y2="94"
              stroke="#1E293B"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {[r.low, r.mid, r.high].map((val, idx) => {
              const x = toX(val);
              const isMid = idx === 1;
              return (
                <g key={val}>
                  <line
                    x1={x}
                    y1={isMid ? 76 : 80}
                    x2={x}
                    y2={108}
                    stroke={isMid ? "#D97706" : "#1E293B"}
                    strokeWidth={isMid ? 3 : 3.5}
                    strokeDasharray={isMid ? "5 4" : undefined}
                  />
                  <text
                    x={x}
                    y="132"
                    textAnchor="middle"
                    className={`font-mono text-[15px] font-extrabold ${
                      isMid ? "fill-amber-700" : "fill-[#1E293B]"
                    }`}
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {stepIdx >= 1 && (
              <g>
                <circle cx={targetX} cy="94" r="9" fill="#2563EB" />
                <text
                  x={targetX}
                  y="73"
                  textAnchor="middle"
                  className="fill-blue-700 font-mono text-[15px] font-extrabold"
                >
                  {r.target}
                </text>
              </g>
            )}

            {stepIdx >= 2 && (
              <g>
                <path
                  d={`M ${targetX} 84 Q ${(targetX + destX) / 2} 18 ${destX} 84`}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="4"
                  strokeDasharray="7 5"
                />
                <circle cx={destX} cy="94" r="11" fill="#059669" />
              </g>
            )}
          </svg>
        </div>

        <div className="bg-sky-50/80 border border-sky-200 rounded-2xl px-5 py-3.5 text-left space-y-1">
          <div className="text-sm font-extrabold text-[#0F766E]">
            {formatMathUnits(step.title)}
          </div>
          <p className="text-base font-semibold text-[#1E293B]">
            {formatMathUnits(step.caption)}
          </p>
        </div>
      </div>
    );
  }

  // Standard jump arcs: stepIdx 0 = starting point, stepIdx 1 = jump 1, stepIdx 2 = jump 2, ...
  const visibleJumpCount = Math.min(stepIdx, data.jumps.length);
  const nodes = [data.startLabel, ...data.jumps.map((j) => j.toLabel)];
  const width = 540;
  const pad = 52;
  const nodeCount = nodes.length;
  const xAt = (idx: number) =>
    nodeCount <= 1 ? width / 2 : pad + (idx / (nodeCount - 1)) * (width - pad * 2);

  const currentStepTitle =
    stepIdx === 0
      ? `Start at ${data.startLabel}`
      : data.jumps[Math.min(stepIdx - 1, data.jumps.length - 1)].title;
  const currentStepCaption =
    stepIdx === 0
      ? `Place your pencil on ${data.startLabel} on the number line, ready to jump.`
      : data.jumps[Math.min(stepIdx - 1, data.jumps.length - 1)].caption;

  return (
    <div className="space-y-4">
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-4">
        <svg viewBox={`0 0 ${width} 145`} className="w-full max-w-xl mx-auto">
          <line
            x1={pad - 14}
            y1="96"
            x2={width - pad + 14}
            y2="96"
            stroke="#1E293B"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Start Marker */}
          <circle cx={xAt(0)} cy="96" r="9" fill="#0F766E" />
          <text
            x={xAt(0)}
            y="128"
            textAnchor="middle"
            className="fill-[#1E293B] font-mono text-[16px] font-extrabold"
          >
            {data.startLabel}
          </text>

          {/* Revealed Jump Arcs */}
          {data.jumps.slice(0, visibleJumpCount).map((jump, idx) => {
            const x1 = xAt(idx);
            const x2 = xAt(idx + 1);
            const midX = (x1 + x2) / 2;
            const isLast = idx === data.jumps.length - 1;
            const arcColour = isLast ? "#059669" : "#2563EB";
            return (
              <g key={idx}>
                <path
                  d={`M ${x1} 86 Q ${midX} 16 ${x2} 86`}
                  fill="none"
                  stroke={arcColour}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <rect
                  x={midX - 34}
                  y="14"
                  width="68"
                  height="28"
                  rx="10"
                  fill={arcColour}
                />
                <text
                  x={midX}
                  y="33"
                  textAnchor="middle"
                  className="fill-white font-mono text-[15px] font-extrabold"
                >
                  {jump.jumpLabel}
                </text>
                <circle cx={x2} cy="96" r={isLast ? 11 : 8.5} fill={arcColour} />
                <text
                  x={x2}
                  y="128"
                  textAnchor="middle"
                  className={`font-mono text-[16px] font-extrabold ${
                    isLast ? "fill-emerald-800" : "fill-[#1E293B]"
                  }`}
                >
                  {jump.toLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="bg-sky-50/80 border border-sky-200 rounded-2xl px-5 py-3.5 text-left space-y-1">
        <div className="text-sm font-extrabold text-[#0F766E]">
          {formatMathUnits(currentStepTitle)}
        </div>
        <p className="text-base font-semibold text-[#1E293B] leading-snug">
          {formatMathUnits(currentStepCaption)}
        </p>
      </div>
    </div>
  );
}

function BarModelView({
  data,
  stepIdx,
}: {
  data: BarModelWorking;
  stepIdx: number;
}) {
  const step = data.steps[Math.min(stepIdx, data.steps.length - 1)];
  const showValues = step.phase === "unit" || step.phase === "answer";
  const highlightAnswer = step.phase === "answer";

  return (
    <div className="space-y-4">
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 max-w-xl mx-auto space-y-2.5">
        {/* Top Whole Bar */}
        <div className="w-full h-12 rounded-xl bg-[#1E293B] text-white flex items-center justify-center font-mono text-2xl font-extrabold tabular-nums">
          {data.wholeLabel}
        </div>

        {/* Parts Row */}
        <div
          className="grid gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${data.parts.length}, minmax(0, 1fr))`,
          }}
        >
          {data.parts.map((part, idx) => {
            const isHighlighted = highlightAnswer && part.shaded;
            return (
              <div
                key={idx}
                className={`h-14 rounded-xl border-[3px] flex items-center justify-center font-mono text-xl font-extrabold tabular-nums transition-colors ${
                  isHighlighted
                    ? "bg-emerald-100 border-emerald-600 text-emerald-950"
                    : part.shaded
                    ? "bg-teal-50 border-teal-500 text-teal-950"
                    : "bg-slate-50 border-slate-300 text-slate-700"
                }`}
              >
                {part.isUnknown && !highlightAnswer
                  ? "?"
                  : showValues
                  ? part.unitValue
                  : "·"}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-sky-50/80 border border-sky-200 rounded-2xl px-5 py-3.5 text-left space-y-1.5">
        <div className="text-sm font-extrabold text-[#0F766E]">
          {formatMathUnits(step.title)}
        </div>
        <p className="text-base font-semibold text-[#1E293B]">
          {formatMathUnits(step.caption)}
        </p>
        {step.equation && (
          <div className="inline-block mt-1 px-3.5 py-1 rounded-lg bg-white border border-sky-200 font-mono text-base font-extrabold text-[#1E293B] tabular-nums">
            {formatMathUnits(step.equation)}
          </div>
        )}
      </div>
    </div>
  );
}

function ArrayGroupsView({
  data,
  stepIdx,
}: {
  data: ArrayGroupsWorking;
  stepIdx: number;
}) {
  const step = data.steps[Math.min(stepIdx, data.steps.length - 1)];
  const showSkip = step.phase === "skip" || step.phase === "answer";
  const showFinal = step.phase === "answer";

  return (
    <div className="space-y-4">
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 flex justify-center">
        <div className="space-y-2">
          {Array.from({ length: data.rows }).map((_, rIdx) => (
            <div key={rIdx} className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                {Array.from({ length: data.cols }).map((__, cIdx) => (
                  <div
                    key={cIdx}
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 transition-colors ${
                      showFinal
                        ? "bg-emerald-500 border-emerald-700"
                        : "bg-teal-500 border-teal-700"
                    }`}
                  />
                ))}
              </div>
              {showSkip && (
                <span className="min-w-[44px] text-left font-mono text-sm font-extrabold text-[#0F766E] tabular-nums">
                  → {data.skipCounts[rIdx]}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-sky-50/80 border border-sky-200 rounded-2xl px-5 py-3.5 text-left space-y-1.5">
        <div className="text-sm font-extrabold text-[#0F766E]">
          {formatMathUnits(step.title)}
        </div>
        <p className="text-base font-semibold text-[#1E293B]">
          {formatMathUnits(step.caption)}
        </p>
        {step.equation && (
          <div className="inline-block mt-1 px-3.5 py-1 rounded-lg bg-white border border-sky-200 font-mono text-base font-extrabold text-[#1E293B] tabular-nums">
            {formatMathUnits(step.equation)}
          </div>
        )}
      </div>
    </div>
  );
}

function DiagramSpotlightView({
  data,
  stepIdx,
}: {
  data: DiagramSpotlightWorking;
  stepIdx: number;
}) {
  const visibleSteps = data.steps.slice(0, stepIdx + 1);

  return (
    <div className="space-y-4">
      {/* Coin Progression Visual Chain */}
      {data.coinProgression && data.coinProgression.length > 0 && (
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-center gap-2.5">
          {data.coinProgression.map((item, idx) => (
            <React.Fragment key={idx}>
              <div className="flex flex-col items-center px-3.5 py-2 rounded-xl bg-amber-50 border-2 border-amber-300">
                <span className="font-mono text-base font-extrabold text-[#1E293B]">
                  {item.coin}
                </span>
                <span className="font-mono text-xs font-extrabold text-[#0F766E]">
                  = {item.runningTotal}
                </span>
              </div>
              {idx < data.coinProgression!.length - 1 && (
                <span className="text-slate-400 font-extrabold">→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Key Summary Figures (Unboxed clean grid) */}
      {data.summaryChips.length > 0 && !data.coinProgression && (
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 py-2.5 bg-white border-2 border-slate-200 rounded-2xl text-sm">
          {data.summaryChips.map((chip, idx) => (
            <div key={idx} className="inline-flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">{chip.label}:</span>
              <span className="font-mono font-extrabold text-[#1E293B] tabular-nums">
                {chip.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Step-by-Step Progressive Cards */}
      <div className="space-y-2.5 text-left">
        {visibleSteps.map((st, idx) => {
          const isLatest = idx === visibleSteps.length - 1;
          return (
            <div
              key={idx}
              className={`rounded-2xl border-2 px-5 py-3.5 transition-all ${
                isLatest
                  ? "bg-sky-50/90 border-sky-300 shadow-xs"
                  : "bg-white border-slate-200 opacity-85"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-[#0F766E]">
                  {formatMathUnits(st.title)}
                </span>
                <span className="font-mono text-xs font-bold text-slate-400 tabular-nums">
                  Step {idx + 1}
                </span>
              </div>
              <p className="text-base font-semibold text-[#1E293B] mt-1 leading-snug">
                {formatMathUnits(st.caption)}
              </p>
              {st.equation && (
                <div className="inline-block mt-2 px-3.5 py-1 rounded-lg bg-white border border-sky-200 font-mono text-base font-extrabold text-emerald-900 tabular-nums">
                  {formatMathUnits(st.equation)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function VisualWorkingPanel({
  plan,
  questionId,
}: VisualWorkingPanelProps) {
  const totalSteps = getTotalSteps(plan);
  const [stepIdx, setStepIdx] = useState<number>(0);

  // Reset to Step 1 whenever the active question changes
  useEffect(() => {
    setStepIdx(0);
  }, [questionId]);

  const atFirst = stepIdx <= 0;
  const atLast = stepIdx >= totalSteps - 1;

  return (
    <div
      className="w-full max-w-3xl mx-auto mt-2 bg-[#FFFBEB] border-2 border-amber-300/90 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5 text-center"
      aria-label="Step-by-step visual working"
    >
      {/* Header Row */}
      <div className="relative z-30 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-amber-200">
        <div className="text-left">
          <div className="text-xs font-bold text-[#0F766E]">
            {plan.methodTag} · Step {stepIdx + 1} of {totalSteps}
          </div>
          <h4 className="font-display text-lg sm:text-xl font-extrabold text-[#1E293B]">
            {plan.methodTitle}
          </h4>
        </div>

        {/* Step-by-Step Reveal Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={atFirst}
            onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border-2 border-slate-200 text-xs font-extrabold text-[#1E293B] hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          {!atLast ? (
            <button
              type="button"
              onClick={() => setStepIdx((s) => Math.min(totalSteps - 1, s + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] text-white text-xs sm:text-sm font-extrabold hover:bg-[#0D5F59] shadow-xs transition-colors whitespace-nowrap"
            >
              Next Step
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStepIdx(0)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-100 border-2 border-amber-300 text-xs sm:text-sm font-extrabold text-[#92400E] hover:bg-amber-200/70 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay Steps
            </button>
          )}

          {!atLast && totalSteps > 2 && (
            <button
              type="button"
              onClick={() => setStepIdx(totalSteps - 1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border-2 border-slate-200 text-xs font-extrabold text-slate-600 hover:bg-slate-50 hover:text-[#1E293B] transition-colors whitespace-nowrap"
              title="Reveal all working steps at once"
            >
              <FastForward className="w-3.5 h-3.5" />
              Show All
            </button>
          )}
        </div>
      </div>

      {/* Structured Visual Working Body */}
      {plan.payload.kind === "column-arithmetic" && (
        <ColumnArithmeticView data={plan.payload} stepIdx={stepIdx} />
      )}
      {plan.payload.kind === "partition-branch" && (
        <PartitionBranchView data={plan.payload} stepIdx={stepIdx} />
      )}
      {plan.payload.kind === "number-line" && (
        <NumberLineView data={plan.payload} stepIdx={stepIdx} />
      )}
      {plan.payload.kind === "bar-model" && (
        <BarModelView data={plan.payload} stepIdx={stepIdx} />
      )}
      {plan.payload.kind === "array-groups" && (
        <ArrayGroupsView data={plan.payload} stepIdx={stepIdx} />
      )}
      {plan.payload.kind === "diagram-spotlight" && (
        <DiagramSpotlightView data={plan.payload} stepIdx={stepIdx} />
      )}
    </div>
  );
}
