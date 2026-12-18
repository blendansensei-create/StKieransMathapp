import React, { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Shuffle,
  Undo2,
} from "lucide-react";
import { HandsOnSumExample, LessonVisualConfig } from "../../types";

interface NumberToolProps {
  config?: LessonVisualConfig;
}

interface PartWholeToolProps extends NumberToolProps {
  examples?: HandsOnSumExample[];
}

// ===========================================================================
// 1. 100-SQUARE TOOL
// ===========================================================================
const HIGHLIGHT_PALETTE = [
  { id: "yellow", label: "Yellow", bg: "bg-amber-300 border-amber-500 text-slate-950" },
  { id: "blue", label: "Blue", bg: "bg-sky-300 border-sky-600 text-slate-950" },
  { id: "green", label: "Green", bg: "bg-emerald-300 border-emerald-600 text-slate-950" },
  { id: "coral", label: "Coral", bg: "bg-rose-300 border-rose-500 text-slate-950" },
] as const;

type HighlightId = (typeof HIGHLIGHT_PALETTE)[number]["id"];

export function HundredSquareTool({ config }: NumberToolProps) {
  const [activeColour, setActiveColour] = useState<HighlightId>("yellow");
  const [highlights, setHighlights] = useState<Record<number, HighlightId>>({});
  const [mysteryMode, setMysteryMode] = useState(false);
  const [hiddenNums, setHiddenNums] = useState<Set<number>>(new Set());

  const hsCfg = config?.hundredSquare;
  const hsKey = JSON.stringify(hsCfg ?? null);

  useEffect(() => {
    if (!hsCfg) return;
    const nextHighlights: Record<number, HighlightId> = {};
    if (hsCfg.skipStep && hsCfg.skipStep > 0) {
      for (let n = hsCfg.skipStep; n <= 100; n += hsCfg.skipStep) {
        nextHighlights[n] = "yellow";
      }
    }
    if (Array.isArray(hsCfg.highlighted)) {
      hsCfg.highlighted.forEach((n) => {
        if (n >= 1 && n <= 100) nextHighlights[n] = "blue";
      });
    }
    setHighlights(nextHighlights);
    if (Array.isArray(hsCfg.hiddenMystery) && hsCfg.hiddenMystery.length > 0) {
      setHiddenNums(new Set(hsCfg.hiddenMystery.filter((n) => n >= 1 && n <= 100)));
      setMysteryMode(true);
    } else {
      setHiddenNums(new Set());
      setMysteryMode(false);
    }
  }, [hsKey]);

  function handleTileClick(num: number) {
    if (mysteryMode) {
      setHiddenNums((prev) => {
        const next = new Set(prev);
        if (next.has(num)) next.delete(num);
        else next.add(num);
        return next;
      });
      return;
    }

    setHighlights((prev) => {
      const next = { ...prev };
      if (next[num] === activeColour) {
        delete next[num];
      } else {
        next[num] = activeColour;
      }
      return next;
    });
  }

  function applySkipCount(step: number) {
    setMysteryMode(false);
    setHighlights((prev) => {
      const next = { ...prev };
      for (let n = step; n <= 100; n += step) {
        next[n] = activeColour;
      }
      return next;
    });
  }

  function hideRandomMystery() {
    setMysteryMode(true);
    const picked = new Set<number>();
    while (picked.size < 8) {
      picked.add(Math.floor(Math.random() * 100) + 1);
    }
    setHiddenNums(picked);
  }

  return (
    <div className="space-y-4">
      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-1">Paint:</span>
          {HIGHLIGHT_PALETTE.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                setActiveColour(col.id);
                setMysteryMode(false);
              }}
              className={`px-3.5 py-2 rounded-xl border-2 text-xs font-bold transition-all ${
                !mysteryMode && activeColour === col.id
                  ? `${col.bg} ring-2 ring-slate-900`
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {col.label}
            </button>
          ))}

          <div className="h-6 w-px bg-slate-200 mx-1" />

          <button
            type="button"
            onClick={() => applySkipCount(2)}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
          >
            Count in 2s
          </button>
          <button
            type="button"
            onClick={() => applySkipCount(5)}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
          >
            Count in 5s
          </button>
          <button
            type="button"
            onClick={() => applySkipCount(10)}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
          >
            Count in 10s
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMysteryMode((m) => !m)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 text-xs font-bold transition-colors ${
              mysteryMode
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-800 border-slate-300 hover:bg-slate-50"
            }`}
          >
            {mysteryMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            Mystery Hide {mysteryMode ? "Active" : "Mode"}
          </button>
          <button
            type="button"
            onClick={hideRandomMystery}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold hover:bg-amber-200"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Hide 8 Random
          </button>
          <button
            type="button"
            onClick={() => {
              setHighlights({});
              setHiddenNums(new Set());
              setMysteryMode(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* 10x10 Grid */}
      <div className="grid grid-cols-10 gap-1.5 sm:gap-2 bg-white border-2 border-slate-300 rounded-2xl p-3 sm:p-4">
        {Array.from({ length: 100 }, (_, i) => i + 1).map((num) => {
          const isHidden = hiddenNums.has(num);
          const colourId = highlights[num];
          const colMeta = HIGHLIGHT_PALETTE.find((c) => c.id === colourId);
          return (
            <button
              key={num}
              type="button"
              onClick={() => handleTileClick(num)}
              className={`aspect-square rounded-xl border-2 font-display font-extrabold text-base sm:text-xl md:text-2xl flex items-center justify-center transition-transform active:scale-95 tabular-nums ${
                isHidden
                  ? "bg-slate-900 border-slate-950 text-amber-300"
                  : colMeta
                  ? colMeta.bg
                  : "bg-[#FFFDF7] border-slate-200 text-slate-900 hover:border-teal-500"
              }`}
            >
              {isHidden ? "?" : num}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ===========================================================================
// 2. TEN-FRAMES TOOL (SINGLE 10 OR DOUBLE 20)
// ===========================================================================
type CounterState = "empty" | "red" | "yellow";

function buildTenFrameCells(redCount: number, yellowCount: number): CounterState[] {
  const safeRed = Math.max(0, Math.min(20, Math.round(redCount)));
  const safeYellow = Math.max(0, Math.min(20 - safeRed, Math.round(yellowCount)));
  return Array.from({ length: 20 }, (_, i) =>
    i < safeRed ? "red" : i < safeRed + safeYellow ? "yellow" : "empty"
  );
}

export function TenFramesTool({ config }: NumberToolProps) {
  const tfCfg = config?.tenFrames;
  const tfKey = JSON.stringify(tfCfg ?? null);

  const [frameCount, setFrameCount] = useState<1 | 2>(tfCfg?.frameCount ?? 2);
  const [paintMode, setPaintMode] = useState<"flip" | "red" | "yellow">("flip");
  const [cells, setCells] = useState<CounterState[]>(() =>
    buildTenFrameCells(tfCfg?.redCount ?? 8, tfCfg?.yellowCount ?? 5)
  );

  useEffect(() => {
    if (!tfCfg) return;
    if (tfCfg.frameCount === 1 || tfCfg.frameCount === 2) {
      setFrameCount(tfCfg.frameCount);
    }
    if (typeof tfCfg.redCount === "number" || typeof tfCfg.yellowCount === "number") {
      setCells(buildTenFrameCells(tfCfg.redCount ?? 0, tfCfg.yellowCount ?? 0));
    }
  }, [tfKey]);

  const visibleCells = cells.slice(0, frameCount * 10);
  const redCount = visibleCells.filter((c) => c === "red").length;
  const yellowCount = visibleCells.filter((c) => c === "yellow").length;
  const total = redCount + yellowCount;

  function tapCell(index: number) {
    setCells((prev) => {
      const next = [...prev];
      const cur = next[index];
      if (paintMode === "flip") {
        next[index] = cur === "empty" ? "red" : cur === "red" ? "yellow" : "empty";
      } else if (paintMode === "red") {
        next[index] = cur === "red" ? "empty" : "red";
      } else {
        next[index] = cur === "yellow" ? "empty" : "yellow";
      }
      return next;
    });
  }

  function fillFirstTen() {
    setCells((prev) => {
      const next = [...prev];
      for (let i = 0; i < 10; i++) next[i] = "red";
      return next;
    });
  }

  function clearAll() {
    setCells(Array.from({ length: 20 }, () => "empty"));
  }

  const renderFrame = (startIdx: number, title: string) => (
    <div className="space-y-2 flex-1 min-w-[290px]">
      <div className="text-sm font-bold text-slate-600 text-center">{title}</div>
      <div className="grid grid-cols-5 gap-3 p-4 bg-white border-4 border-slate-900 rounded-2xl">
        {Array.from({ length: 10 }, (_, offset) => {
          const idx = startIdx + offset;
          const state = cells[idx];
          return (
            <button
              key={idx}
              type="button"
              onClick={() => tapCell(idx)}
              className="aspect-square min-h-[58px] rounded-xl border-2 border-slate-300 bg-[#FFFDF7] hover:border-teal-600 flex items-center justify-center transition-transform active:scale-95"
              aria-label={`Cell ${idx + 1}: ${state}`}
            >
              {state === "red" && (
                <div className="w-[74%] h-[74%] rounded-full bg-red-600 border-4 border-red-800 shadow-sm" />
              )}
              {state === "yellow" && (
                <div className="w-[74%] h-[74%] rounded-full bg-amber-400 border-4 border-amber-600 shadow-sm" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setFrameCount(1)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                frameCount === 1
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Single 10-Frame
            </button>
            <button
              type="button"
              onClick={() => setFrameCount(2)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                frameCount === 2
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Double 20-Frame
            </button>
          </div>

          <div className="h-6 w-px bg-slate-200 mx-1" />

          {(
            [
              { id: "flip", label: "Tap to Flip (Red / Yellow)" },
              { id: "red", label: "Red Counter" },
              { id: "yellow", label: "Yellow Counter" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setPaintMode(m.id)}
              className={`px-3.5 py-2 rounded-xl border-2 text-xs font-bold transition-colors ${
                paintMode === m.id
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fillFirstTen}
            className="px-3.5 py-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs font-bold hover:bg-teal-100"
          >
            Fill 10
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Live Equation Readout */}
      <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-center gap-6 text-center">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-red-600 border-2 border-red-800 inline-block" />
          <span className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
            {redCount}
          </span>
        </div>
        <span className="font-display text-3xl font-bold text-slate-400">+</span>
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-amber-400 border-2 border-amber-600 inline-block" />
          <span className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
            {yellowCount}
          </span>
        </div>
        <span className="font-display text-3xl font-bold text-slate-400">=</span>
        <span className="font-display text-4xl font-extrabold text-teal-800 tabular-nums">
          {total}
        </span>
        <span className="text-sm font-semibold text-slate-500 ml-2 tabular-nums">
          ({frameCount * 10 - total} empty {frameCount * 10 - total === 1 ? "space" : "spaces"})
        </span>
      </div>

      {/* Frames */}
      <div className="flex flex-col lg:flex-row gap-6 justify-center">
        {renderFrame(0, "First Ten-Frame (1–10)")}
        {frameCount === 2 && renderFrame(10, "Second Ten-Frame (11–20)")}
      </div>
    </div>
  );
}

// ===========================================================================
// 3. BASE-10 (DIENES) PLACE VALUE MAT
// ===========================================================================
export function Base10MatTool({ config }: NumberToolProps) {
  const b10 = config?.base10;
  const b10Key = JSON.stringify(b10 ?? null);

  const [hundreds, setHundreds] = useState(b10?.hundreds ?? 1);
  const [tens, setTens] = useState(b10?.tens ?? 3);
  const [ones, setOnes] = useState(b10?.ones ?? 4);

  useEffect(() => {
    if (!b10) return;
    if (typeof b10.hundreds === "number") setHundreds(Math.max(0, Math.min(9, b10.hundreds)));
    if (typeof b10.tens === "number") setTens(Math.max(0, Math.min(20, b10.tens)));
    if (typeof b10.ones === "number") setOnes(Math.max(0, Math.min(30, b10.ones)));
  }, [b10Key]);

  const total = hundreds * 100 + tens * 10 + ones;

  function exchangeTenToOnes() {
    if (tens <= 0 || ones > 20) return;
    setTens((t) => t - 1);
    setOnes((o) => o + 10);
  }

  function groupOnesToTen() {
    if (ones < 10) return;
    setOnes((o) => o - 10);
    setTens((t) => t + 1);
  }

  function exchangeHundredToTens() {
    if (hundreds <= 0 || tens > 15) return;
    setHundreds((h) => h - 1);
    setTens((t) => t + 10);
  }

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={tens === 0}
            onClick={exchangeTenToOnes}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm hover:bg-amber-400 disabled:opacity-40 transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Exchange 1 Ten → 10 Ones
          </button>
          <button
            type="button"
            disabled={ones < 10}
            onClick={groupOnesToTen}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800 disabled:opacity-40 transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Group 10 Ones → 1 Ten
          </button>
          <button
            type="button"
            disabled={hundreds === 0}
            onClick={exchangeHundredToTens}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 font-bold text-xs hover:bg-blue-100 disabled:opacity-40 transition-colors"
          >
            1 Hundred → 10 Tens
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setHundreds(0);
            setTens(0);
            setOnes(0);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear Mat
        </button>
      </div>

      {/* Expanded Total Readout */}
      <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl px-6 py-4 flex flex-wrap items-center justify-center gap-4 text-center tabular-nums">
        <span className="font-display text-2xl sm:text-3xl font-extrabold text-blue-700">
          {hundreds * 100}
        </span>
        <span className="text-2xl font-bold text-slate-400">+</span>
        <span className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-700">
          {tens * 10}
        </span>
        <span className="text-2xl font-bold text-slate-400">+</span>
        <span className="font-display text-2xl sm:text-3xl font-extrabold text-amber-600">
          {ones}
        </span>
        <span className="text-2xl font-bold text-slate-400">=</span>
        <span className="font-display text-4xl sm:text-5xl font-extrabold text-slate-950">
          {total}
        </span>
      </div>

      {/* H | T | O Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Hundreds Column */}
        <div className="bg-white border-2 border-blue-200 rounded-2xl p-4 flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between pb-3 border-b border-blue-100">
            <div>
              <div className="font-display text-lg font-extrabold text-blue-900">
                Hundreds (H)
              </div>
              <div className="text-xs font-mono font-bold text-blue-700 tabular-nums">
                {hundreds} × 100 = {hundreds * 100}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHundreds((h) => Math.min(9, h + 1))}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              100
            </button>
          </div>
          <div
            onClick={() => setHundreds((h) => Math.min(9, h + 1))}
            className="flex-1 pt-4 flex flex-wrap gap-2.5 content-start cursor-pointer"
            title="Click to stamp a Hundred flat; click a flat to remove it"
          >
            {Array.from({ length: hundreds }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setHundreds((h) => Math.max(0, h - 1));
                }}
                title="Click to remove"
                className="hover:opacity-80 transition-opacity"
              >
                <svg
                  width="76"
                  height="76"
                  viewBox="0 0 100 100"
                  className="rounded-sm border-2 border-blue-900 bg-blue-500"
                >
                  {Array.from({ length: 9 }).map((__, g) => (
                    <React.Fragment key={g}>
                      <line x1={(g + 1) * 10} y1="0" x2={(g + 1) * 10} y2="100" stroke="#1e3a8a" strokeWidth="1.2" />
                      <line x1="0" y1={(g + 1) * 10} x2="100" y2={(g + 1) * 10} stroke="#1e3a8a" strokeWidth="1.2" />
                    </React.Fragment>
                  ))}
                </svg>
              </button>
            ))}
            {hundreds === 0 && (
              <p className="text-xs text-slate-400 m-auto">Tap to stamp 100-flats</p>
            )}
          </div>
        </div>

        {/* Tens Column */}
        <div className="bg-white border-2 border-emerald-200 rounded-2xl p-4 flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
            <div>
              <div className="font-display text-lg font-extrabold text-emerald-900">
                Tens (T)
              </div>
              <div className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                {tens} × 10 = {tens * 10}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTens((t) => Math.min(20, t + 1))}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4" />
              10
            </button>
          </div>
          <div
            onClick={() => setTens((t) => Math.min(20, t + 1))}
            className="flex-1 pt-4 flex flex-wrap gap-2 content-start cursor-pointer"
          >
            {Array.from({ length: tens }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTens((t) => Math.max(0, t - 1));
                }}
                title="Click to remove"
                className="hover:opacity-80 transition-opacity"
              >
                <svg
                  width="20"
                  height="88"
                  viewBox="0 0 18 100"
                  className="rounded-xs border-2 border-emerald-900 bg-emerald-500"
                >
                  {Array.from({ length: 9 }).map((__, g) => (
                    <line key={g} x1="0" y1={(g + 1) * 10} x2="18" y2={(g + 1) * 10} stroke="#064e3b" strokeWidth="1.4" />
                  ))}
                </svg>
              </button>
            ))}
            {tens === 0 && (
              <p className="text-xs text-slate-400 m-auto">Tap to stamp 10-rods</p>
            )}
          </div>
        </div>

        {/* Ones Column */}
        <div className="bg-white border-2 border-amber-200 rounded-2xl p-4 flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100">
            <div>
              <div className="font-display text-lg font-extrabold text-amber-900">
                Ones (O)
              </div>
              <div className="text-xs font-mono font-bold text-amber-700 tabular-nums">
                {ones} × 1 = {ones}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOnes((o) => Math.min(30, o + 1))}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400"
            >
              <Plus className="w-4 h-4" />
              1
            </button>
          </div>
          <div
            onClick={() => setOnes((o) => Math.min(30, o + 1))}
            className="flex-1 pt-4 flex flex-wrap gap-2.5 content-start cursor-pointer"
          >
            {Array.from({ length: ones }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOnes((o) => Math.max(0, o - 1));
                }}
                title="Click to remove"
                className="w-8 h-8 rounded-md bg-amber-400 border-2 border-amber-700 hover:opacity-80 transition-opacity"
              />
            ))}
            {ones === 0 && (
              <p className="text-xs text-slate-400 m-auto">Tap to stamp 1-cubes</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// 4. PART-WHOLE (CHERRY & BAR MODEL) & INTERACTIVE NUMBER LINE (DYNAMIC RANGE)
// ===========================================================================
function computeIdealNumberLineBounds(
  start: number,
  jumpList: number[],
  requestedMin?: number,
  requestedMax?: number
): { min: number; max: number } {
  const pts = [start];
  let acc = start;
  for (const j of jumpList) {
    acc += j;
    pts.push(acc);
  }
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);

  if (
    typeof requestedMin === "number" &&
    typeof requestedMax === "number" &&
    requestedMax > requestedMin &&
    lo >= requestedMin &&
    hi <= requestedMax
  ) {
    return { min: requestedMin, max: requestedMax };
  }

  if (lo >= 0 && hi <= 20) {
    return { min: 0, max: 20 };
  }

  if (hi > 100) {
    if (lo >= 70 && hi <= 130) {
      return {
        min: Math.min(80, Math.floor(lo / 10) * 10),
        max: Math.max(120, Math.ceil(hi / 10) * 10),
      };
    }
    return {
      min: lo >= 0 ? 0 : Math.floor(lo / 10) * 10,
      max: Math.max(120, Math.ceil(hi / 20) * 20),
    };
  }

  return {
    min: lo >= 0 ? 0 : Math.floor(lo / 10) * 10,
    max: 100,
  };
}

export function PartWholeNumberLineTool({
  config,
  examples = [],
}: PartWholeToolProps) {
  const pw = config?.partWhole;
  const pwKey = JSON.stringify(pw ?? null);
  const examplesKey = JSON.stringify(examples);

  const initialExample = examples.length >= 2 ? examples[0] : null;
  const initialStart = initialExample?.startVal ?? pw?.startVal ?? 8;
  const initialJumps = (() => {
    if (initialExample) return initialExample.jumps;
    const arr: number[] = [];
    if (typeof pw?.jump1 === "number" && pw.jump1 !== 0) arr.push(pw.jump1);
    if (typeof pw?.jump2 === "number" && pw.jump2 !== 0) arr.push(pw.jump2);
    return arr.length > 0 ? arr : [2, 3];
  })();
  const initialBounds = computeIdealNumberLineBounds(
    initialStart,
    initialJumps,
    pw?.minRange,
    pw?.maxRange
  );

  const [viewMode, setViewMode] = useState<"cherry" | "bar-model">(
    pw?.viewMode ?? "cherry"
  );
  const [partA, setPartA] = useState<string>(
    String(initialExample?.partA ?? pw?.partA ?? 8)
  );
  const [partB, setPartB] = useState<string>(
    String(initialExample?.partB ?? pw?.partB ?? 5)
  );
  const [whole, setWhole] = useState<string>(
    String(
      initialExample?.whole ??
        pw?.whole ??
        (pw?.partA ?? 8) + (pw?.partB ?? 5)
    )
  );
  const [hiddenCircle, setHiddenCircle] = useState<
    "none" | "whole" | "partA" | "partB"
  >("none");

  const [minRange, setMinRange] = useState<number>(initialBounds.min);
  const [maxRange, setMaxRange] = useState<number>(initialBounds.max);
  const [startVal, setStartVal] = useState<number>(initialStart);
  const [jumps, setJumps] = useState<number[]>(initialJumps);
  const [activeExampleIdx, setActiveExampleIdx] = useState<number | null>(
    initialExample ? 0 : null
  );

  function applyExample(ex: HandsOnSumExample, idx: number) {
    setActiveExampleIdx(idx);
    setPartA(String(ex.partA));
    setPartB(String(ex.partB));
    setWhole(String(ex.whole));
    setHiddenCircle("none");
    setStartVal(ex.startVal);
    setJumps(ex.jumps);
    const bounds = computeIdealNumberLineBounds(ex.startVal, ex.jumps);
    setMinRange(bounds.min);
    setMaxRange(bounds.max);
  }

  useEffect(() => {
    if (pw?.viewMode === "cherry" || pw?.viewMode === "bar-model") {
      setViewMode(pw.viewMode);
    }

    if (examples.length >= 2) {
      applyExample(examples[0], 0);
      return;
    }

    setActiveExampleIdx(null);
    if (!pw) return;

    const nextPartA = typeof pw.partA === "number" ? pw.partA : 8;
    const nextPartB = typeof pw.partB === "number" ? pw.partB : 5;
    const nextWhole =
      typeof pw.whole === "number" ? pw.whole : nextPartA + nextPartB;
    setPartA(String(nextPartA));
    setPartB(String(nextPartB));
    setWhole(String(nextWhole));
    setHiddenCircle("none");

    const nextStart = typeof pw.startVal === "number" ? pw.startVal : nextPartA;
    const nextJumps: number[] = [];
    if (typeof pw.jump1 === "number" && pw.jump1 !== 0) nextJumps.push(pw.jump1);
    if (typeof pw.jump2 === "number" && pw.jump2 !== 0) nextJumps.push(pw.jump2);
    const resolvedJumps = nextJumps.length > 0 ? nextJumps : [];

    const bounds = computeIdealNumberLineBounds(
      nextStart,
      resolvedJumps,
      pw.minRange,
      pw.maxRange
    );
    setMinRange(bounds.min);
    setMaxRange(bounds.max);
    setStartVal(nextStart);
    if (resolvedJumps.length > 0) setJumps(resolvedJumps);
  }, [pwKey, examplesKey]);

  const currentPos = jumps.reduce((acc, j) => acc + j, startVal);

  function addJump(delta: number) {
    const next = currentPos + delta;
    if (next < 0 || next > 500) return;
    setActiveExampleIdx(null);
    setJumps((prev) => [...prev, delta]);
    if (next > maxRange) {
      setMaxRange(Math.ceil(next / 20) * 20);
    }
    if (next < minRange) {
      setMinRange(Math.max(0, Math.floor(next / 10) * 10));
    }
  }

  function handleRangePreset(nextMin: number, nextMax: number) {
    setMinRange(nextMin);
    setMaxRange(nextMax);

    const pts = [startVal];
    let acc = startVal;
    for (const j of jumps) {
      acc += j;
      pts.push(acc);
    }
    const allFit = pts.every((p) => p >= nextMin && p <= nextMax);
    if (allFit) return;

    setActiveExampleIdx(null);
    if (nextMax === 20) {
      setStartVal(8);
      setJumps([2, 3]);
    } else if (nextMin === 80 && nextMax === 120) {
      setStartVal(85);
      setJumps([15, 10]);
    } else if (nextMax >= 120) {
      setStartVal(85);
      setJumps([15, 10]);
    } else {
      setStartVal(35);
      setJumps([10, 10, 5]);
    }
  }

  const arcSegments: Array<{ from: number; to: number; delta: number }> = [];
  let cursor = startVal;
  for (const j of jumps) {
    arcSegments.push({ from: cursor, to: cursor + j, delta: j });
    cursor += j;
  }

  // Guarantee display bounds always enclose startVal and every arc endpoint so nothing ever clips
  const allPoints = [startVal, ...arcSegments.map((s) => s.to)];
  const displayMin = Math.min(
    minRange,
    Math.max(0, Math.floor(Math.min(...allPoints) / 10) * 10)
  );
  const displayMax = Math.max(
    maxRange,
    Math.ceil(Math.max(...allPoints) / 10) * 10
  );
  const span = Math.max(1, displayMax - displayMin);

  const tickStep = span <= 40 ? 1 : span <= 140 ? 5 : 10;
  const labelStep = span <= 20 ? 1 : span <= 45 ? 5 : span <= 140 ? 10 : 20;
  const majorStep = span <= 20 ? 5 : span <= 45 ? 5 : 10;

  const ticks: number[] = [];
  for (let v = displayMin; v <= displayMax; v += tickStep) ticks.push(v);

  const svgWidth = 860;
  const padX = 48;
  const toX = (val: number) =>
    padX + ((val - displayMin) / span) * (svgWidth - padX * 2);

  const numA = Math.max(0.5, Number(partA) || 1);
  const numB = Math.max(0.5, Number(partB) || 1);
  const pctA = Math.max(
    18,
    Math.min(82, Math.round((numA / (numA + numB)) * 100))
  );

  // Determine intermediate landing points (e.g. bridging through 100) for clear markers
  const intermediateLandings = arcSegments
    .slice(0, -1)
    .map((s) => s.to)
    .filter((v) => v !== startVal && v !== currentPos);

  const jumpButtonDeltas =
    span <= 20 ? [-5, -2, -1, 1, 2, 5, 10] : [-10, -5, -1, 1, 5, 10];

  return (
    <div className="space-y-4">
      {/* Clickable Hands-On Example Chips when multiple sums are listed */}
      {examples.length >= 2 && (
        <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5">
          <span className="text-xs font-extrabold text-slate-600 whitespace-nowrap mr-1">
            Try Examples:
          </span>
          {examples.map((ex, idx) => {
            const isActive = activeExampleIdx === idx;
            return (
              <button
                key={ex.label}
                type="button"
                onClick={() => applyExample(ex, idx)}
                aria-pressed={isActive}
                className={`px-3 py-1.5 rounded-lg border font-mono text-xs sm:text-sm font-extrabold tabular-nums transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-[#1E293B] border-[#1E293B] text-white"
                    : "bg-white border-slate-300 text-[#1E293B] hover:bg-slate-100"
                }`}
              >
                {ex.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Cherry Diagram OR Bar Model (5 cols) */}
        <div className="xl:col-span-5 bg-white border-2 border-slate-200 rounded-2xl p-5 pb-7 sm:p-6 sm:pb-8 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode("cherry")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  viewMode === "cherry"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Part-Whole
              </button>
              <button
                type="button"
                onClick={() => setViewMode("bar-model")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  viewMode === "bar-model"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Bar Model
              </button>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() =>
                  setHiddenCircle((prev) =>
                    prev === "whole" ? "none" : "whole"
                  )
                }
                className={`px-2.5 py-1 rounded-lg border font-bold ${
                  hiddenCircle === "whole"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                Hide Whole
              </button>
              <button
                type="button"
                onClick={() =>
                  setHiddenCircle((prev) =>
                    prev === "partB" ? "none" : "partB"
                  )
                }
                className={`px-2.5 py-1 rounded-lg border font-bold ${
                  hiddenCircle === "partB"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                Hide Part
              </button>
            </div>
          </div>

          {viewMode === "cherry" ? (
            <div className="relative py-3 flex flex-col items-center">
              <div className="z-10 flex flex-col items-center">
                <span className="text-[11px] font-bold text-teal-800 mb-1">
                  Whole
                </span>
                <div className="w-24 h-24 rounded-full border-4 border-teal-700 bg-teal-50 flex items-center justify-center">
                  {hiddenCircle === "whole" ? (
                    <button
                      type="button"
                      onClick={() => setHiddenCircle("none")}
                      className="font-display text-4xl font-extrabold text-teal-900 w-full h-full"
                    >
                      ?
                    </button>
                  ) : (
                    <input
                      type="text"
                      value={whole}
                      onChange={(e) => setWhole(e.target.value)}
                      className="w-16 text-center bg-transparent font-display text-3xl font-extrabold text-slate-950 focus:outline-none"
                      aria-label="Whole value"
                    />
                  )}
                </div>
              </div>

              <svg width="240" height="58" viewBox="0 0 240 58" className="-my-2">
                <line
                  x1="120"
                  y1="2"
                  x2="52"
                  y2="56"
                  stroke="#334155"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <line
                  x1="120"
                  y1="2"
                  x2="188"
                  y2="56"
                  stroke="#334155"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>

              <div className="flex items-center justify-center gap-12 z-10">
                <div className="flex flex-col items-center">
                  <div className="w-22 h-22 rounded-full border-4 border-blue-600 bg-blue-50 flex items-center justify-center">
                    {hiddenCircle === "partA" ? (
                      <button
                        type="button"
                        onClick={() => setHiddenCircle("none")}
                        className="font-display text-3xl font-extrabold text-blue-900 w-full h-full"
                      >
                        ?
                      </button>
                    ) : (
                      <input
                        type="text"
                        value={partA}
                        onChange={(e) => {
                          setPartA(e.target.value);
                          const a = Number(e.target.value);
                          const b = Number(partB);
                          if (
                            !Number.isNaN(a) &&
                            !Number.isNaN(b) &&
                            e.target.value !== ""
                          ) {
                            setWhole(String(a + b));
                          }
                        }}
                        className="w-16 text-center bg-transparent font-display text-3xl font-extrabold text-slate-950 focus:outline-none"
                        aria-label="First part"
                      />
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-blue-800 mt-1">
                    Part
                  </span>
                </div>

                <div className="flex flex-col items-center">
                  <div className="w-22 h-22 rounded-full border-4 border-amber-500 bg-amber-50 flex items-center justify-center">
                    {hiddenCircle === "partB" ? (
                      <button
                        type="button"
                        onClick={() => setHiddenCircle("none")}
                        className="font-display text-3xl font-extrabold text-amber-900 w-full h-full"
                      >
                        ?
                      </button>
                    ) : (
                      <input
                        type="text"
                        value={partB}
                        onChange={(e) => {
                          setPartB(e.target.value);
                          const a = Number(partA);
                          const b = Number(e.target.value);
                          if (
                            !Number.isNaN(a) &&
                            !Number.isNaN(b) &&
                            e.target.value !== ""
                          ) {
                            setWhole(String(a + b));
                          }
                        }}
                        className="w-16 text-center bg-transparent font-display text-3xl font-extrabold text-slate-950 focus:outline-none"
                        aria-label="Second part"
                      />
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-amber-800 mt-1">
                    Part
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Singapore / CCEA Proportional Bar Model */
            <div className="py-4 space-y-3">
              <div className="text-xs font-bold text-teal-800 text-center">
                Whole Bar
              </div>
              <div className="h-16 rounded-xl border-4 border-teal-700 bg-teal-50 flex items-center justify-center">
                {hiddenCircle === "whole" ? (
                  <button
                    type="button"
                    onClick={() => setHiddenCircle("none")}
                    className="font-display text-3xl font-extrabold text-teal-900 w-full h-full"
                  >
                    ?
                  </button>
                ) : (
                  <input
                    type="text"
                    value={whole}
                    onChange={(e) => setWhole(e.target.value)}
                    className="w-28 text-center bg-transparent font-display text-3xl font-extrabold text-slate-950 focus:outline-none"
                    aria-label="Bar model whole"
                  />
                )}
              </div>

              <div className="flex items-stretch h-16 rounded-xl overflow-hidden border-4 border-slate-900">
                <div
                  style={{ width: `${pctA}%` }}
                  className="bg-blue-100 border-r-4 border-slate-900 flex items-center justify-center transition-all"
                >
                  {hiddenCircle === "partA" ? (
                    <button
                      type="button"
                      onClick={() => setHiddenCircle("none")}
                      className="font-display text-2xl font-extrabold text-blue-900 w-full h-full"
                    >
                      ?
                    </button>
                  ) : (
                    <input
                      type="text"
                      value={partA}
                      onChange={(e) => {
                        setPartA(e.target.value);
                        const a = Number(e.target.value);
                        const b = Number(partB);
                        if (
                          !Number.isNaN(a) &&
                          !Number.isNaN(b) &&
                          e.target.value !== ""
                        ) {
                          setWhole(String(a + b));
                        }
                      }}
                      className="w-20 text-center bg-transparent font-display text-2xl font-extrabold text-blue-950 focus:outline-none"
                      aria-label="Bar part A"
                    />
                  )}
                </div>
                <div
                  style={{ width: `${100 - pctA}%` }}
                  className="bg-amber-100 flex items-center justify-center transition-all"
                >
                  {hiddenCircle === "partB" ? (
                    <button
                      type="button"
                      onClick={() => setHiddenCircle("none")}
                      className="font-display text-2xl font-extrabold text-amber-900 w-full h-full"
                    >
                      ?
                    </button>
                  ) : (
                    <input
                      type="text"
                      value={partB}
                      onChange={(e) => {
                        setPartB(e.target.value);
                        const a = Number(partA);
                        const b = Number(e.target.value);
                        if (
                          !Number.isNaN(a) &&
                          !Number.isNaN(b) &&
                          e.target.value !== ""
                        ) {
                          setWhole(String(a + b));
                        }
                      }}
                      className="w-20 text-center bg-transparent font-display text-2xl font-extrabold text-amber-950 focus:outline-none"
                      aria-label="Bar part B"
                    />
                  )}
                </div>
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-600 px-1">
                <span className="text-blue-800">Part A</span>
                <span className="text-amber-800">Part B</span>
              </div>
            </div>
          )}

          <p className="text-xs text-slate-500 text-center leading-relaxed pt-1 pb-1">
            Click any box or circle to edit numbers, or hide a value to model
            inverse problems.
          </p>
        </div>

        {/* Right: Interactive Number Line (7 cols) */}
        <div className="xl:col-span-7 bg-white border-2 border-slate-200 rounded-2xl p-5 pb-7 sm:p-6 sm:pb-8 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              Interactive Number Line
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex p-1 bg-slate-100 rounded-xl">
                {(
                  [
                    { label: "0 – 20", min: 0, max: 20 },
                    { label: "0 – 100", min: 0, max: 100 },
                    { label: "0 – 120", min: 0, max: 120 },
                    { label: "80 – 120", min: 80, max: 120 },
                  ] as const
                ).map((preset) => {
                  const isSelected =
                    displayMin === preset.min && displayMax === preset.max;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleRangePreset(preset.min, preset.max)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                        isSelected
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveExampleIdx(null);
                  setJumps((prev) => prev.slice(0, -1));
                }}
                disabled={jumps.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveExampleIdx(null);
                  setJumps([]);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Jumps
              </button>
            </div>
          </div>

          {/* Equation Strip */}
          <div className="bg-[#FFFDF7] border border-slate-200 rounded-xl px-4 py-3 text-center font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            <span>{startVal}</span>
            {jumps.map((j, idx) => (
              <span
                key={idx}
                className={j > 0 ? "text-blue-700" : "text-rose-600"}
              >
                {j > 0 ? ` + ${j}` : ` − ${Math.abs(j)}`}
              </span>
            ))}
            <span className="text-slate-400"> = </span>
            <span className="text-teal-800">{currentPos}</span>
          </div>

          {/* SVG Number Line (Dynamic Bounds — Never Clips Past 100) */}
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} 192`}
              className="w-full min-w-[540px] select-none"
              role="img"
              aria-label={`Interactive number line from ${displayMin} to ${displayMax}`}
            >
              {/* Jump Arcs & Badges */}
              {arcSegments.map((seg, idx) => {
                const x1 = toX(seg.from);
                const x2 = toX(seg.to);
                const rawMidX = (x1 + x2) / 2;
                const badgeX = Math.max(
                  28,
                  Math.min(svgWidth - 28, rawMidX)
                );
                const isForward = seg.delta > 0;
                const arcPeak = isForward ? 26 : 16;
                return (
                  <g key={idx}>
                    <path
                      d={`M ${x1} 106 Q ${rawMidX} ${arcPeak} ${x2} 106`}
                      fill="none"
                      stroke={isForward ? "#2563EB" : "#E11D48"}
                      strokeWidth="4"
                    />
                    <rect
                      x={badgeX - 24}
                      y={arcPeak + 6}
                      width="48"
                      height="26"
                      rx="8"
                      fill={isForward ? "#2563EB" : "#E11D48"}
                    />
                    <text
                      x={badgeX}
                      y={arcPeak + 24}
                      textAnchor="middle"
                      className="fill-white text-[13px] font-bold"
                    >
                      {isForward ? `+${seg.delta}` : seg.delta}
                    </text>
                  </g>
                );
              })}

              {/* Main Number Line Axis */}
              <line
                x1={padX}
                y1="112"
                x2={svgWidth - padX}
                y2="112"
                stroke="#0F172A"
                strokeWidth="5"
                strokeLinecap="round"
              />

              {/* Ticks & Scale Labels */}
              {ticks.map((t) => {
                const x = toX(t);
                const isBenchmark100 = t === 100 && displayMin < 100 && displayMax > 100;
                const isMajor = t % majorStep === 0;
                const showLabel = t % labelStep === 0 || isBenchmark100;
                return (
                  <g
                    key={t}
                    onClick={() => {
                      setActiveExampleIdx(null);
                      setStartVal(t);
                      setJumps([]);
                    }}
                    className="cursor-pointer"
                  >
                    <line
                      x1={x}
                      y1={isBenchmark100 ? 94 : isMajor ? 98 : 105}
                      x2={x}
                      y2={isBenchmark100 ? 130 : isMajor ? 126 : 119}
                      stroke={isBenchmark100 ? "#0F766E" : "#0F172A"}
                      strokeWidth={isBenchmark100 ? 4 : isMajor ? 3 : 1.8}
                    />
                    {showLabel && (
                      <text
                        x={x}
                        y="150"
                        textAnchor="middle"
                        className={`text-[14px] font-bold ${
                          isBenchmark100
                            ? "fill-teal-700 font-extrabold"
                            : "fill-slate-700"
                        }`}
                      >
                        {t}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Explicit Start Marker (works even between ticks, e.g. 86 or 94) */}
              <g>
                <circle
                  cx={toX(startVal)}
                  cy="112"
                  r="8"
                  fill="#0F766E"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                {startVal % labelStep !== 0 && (
                  <text
                    x={toX(startVal)}
                    y="174"
                    textAnchor="middle"
                    className="fill-teal-800 text-[14px] font-extrabold"
                  >
                    {startVal}
                  </text>
                )}
              </g>

              {/* Intermediate Bridge Landing Markers (e.g. landing on 100) */}
              {intermediateLandings.map((val, i) => (
                <circle
                  key={`${val}-${i}`}
                  cx={toX(val)}
                  cy="112"
                  r="7"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
              ))}

              {/* Explicit Current Landing Marker (works even between ticks, e.g. 112) */}
              <g>
                <circle
                  cx={toX(currentPos)}
                  cy="112"
                  r="10"
                  fill="#D97706"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                {currentPos % labelStep !== 0 && currentPos !== startVal && (
                  <text
                    x={toX(currentPos)}
                    y="174"
                    textAnchor="middle"
                    className="fill-amber-700 text-[14px] font-extrabold"
                  >
                    {currentPos}
                  </text>
                )}
              </g>
            </svg>
          </div>

          {/* Forward / Backward Jump Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {jumpButtonDeltas.map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => addJump(delta)}
                className={`min-w-[58px] py-2.5 px-3.5 rounded-xl font-display font-extrabold text-base border-2 transition-transform active:scale-95 ${
                  delta > 0
                    ? "bg-blue-50 border-blue-300 text-blue-900 hover:bg-blue-100"
                    : "bg-rose-50 border-rose-300 text-rose-900 hover:bg-rose-100"
                }`}
              >
                {delta > 0 ? `+${delta}` : delta}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-500 text-center leading-relaxed pt-1 pb-1">
            Click any tick on the line to move your starting number, then tap
            forward or backward jumps.
          </p>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// 5. FRACTION BARS & FRACTION CIRCLES (NEW IN v1.5)
// ===========================================================================
const DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12] as const;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function buildSectorPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function FractionVisualizerTool({ config }: NumberToolProps) {
  const fCfg = config?.fractions;
  const fKey = JSON.stringify(fCfg ?? null);

  const [displayMode, setDisplayMode] = useState<"both" | "bars" | "circles">(
    fCfg?.mode ?? "both"
  );
  const [compareMode, setCompareMode] = useState<boolean>(fCfg?.compareMode ?? true);
  const [showLabels, setShowLabels] = useState<boolean>(true);

  const [denA, setDenA] = useState<number>(fCfg?.denominatorA ?? 4);
  const [numA, setNumA] = useState<number>(fCfg?.numeratorA ?? 3);

  const [denB, setDenB] = useState<number>(fCfg?.denominatorB ?? 8);
  const [numB, setNumB] = useState<number>(fCfg?.numeratorB ?? 6);

  useEffect(() => {
    if (!fCfg) return;
    if (fCfg.mode) setDisplayMode(fCfg.mode);
    if (typeof fCfg.compareMode === "boolean") setCompareMode(fCfg.compareMode);
    if (typeof fCfg.denominatorA === "number" && fCfg.denominatorA >= 2 && fCfg.denominatorA <= 12) {
      setDenA(fCfg.denominatorA);
    }
    if (typeof fCfg.numeratorA === "number") {
      setNumA(Math.max(0, Math.min(fCfg.denominatorA ?? denA, fCfg.numeratorA)));
    }
    if (typeof fCfg.denominatorB === "number" && fCfg.denominatorB >= 2 && fCfg.denominatorB <= 12) {
      setDenB(fCfg.denominatorB);
    }
    if (typeof fCfg.numeratorB === "number") {
      setNumB(Math.max(0, Math.min(fCfg.denominatorB ?? denB, fCfg.numeratorB)));
    }
  }, [fKey]);

  const valA = numA / denA;
  const valB = numB / denB;
  const comparisonSymbol =
    Math.abs(valA - valB) < 0.0001 ? "=" : valA > valB ? ">" : "<";

  const renderFractionBar = (
    num: number,
    den: number,
    onChangeNum: (n: number) => void,
    fillHex: string,
    label: string
  ) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-bold text-slate-700">
        <span>{label}</span>
        {showLabels && (
          <span className="font-mono tabular-nums text-slate-900">
            {num}/{den} ({Math.round((num / den) * 100)}%)
          </span>
        )}
      </div>
      <svg viewBox="0 0 600 68" className="w-full h-16 select-none">
        {Array.from({ length: den }).map((_, i) => {
          const w = 592 / den;
          const x = 4 + i * w;
          const filled = i < num;
          return (
            <g
              key={i}
              onClick={() => onChangeNum(i + 1 === num ? i : i + 1)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={6}
                width={w}
                height={56}
                fill={filled ? fillHex : "#F8FAFC"}
                stroke="#0F172A"
                strokeWidth="3"
              />
              {showLabels && den <= 10 && (
                <text
                  x={x + w / 2}
                  y={39}
                  textAnchor="middle"
                  className={`text-[15px] font-bold ${
                    filled ? "fill-white" : "fill-slate-500"
                  }`}
                >
                  1/{den}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );

  const renderFractionCircle = (
    num: number,
    den: number,
    onChangeNum: (n: number) => void,
    fillHex: string,
    title: string
  ) => {
    const cx = 110;
    const cy = 110;
    const r = 92;
    const step = 360 / den;
    return (
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs font-bold text-slate-600">{title}</span>
        <svg viewBox="0 0 220 220" className="w-48 h-48 sm:w-52 sm:h-52 select-none">
          {Array.from({ length: den }).map((_, i) => {
            const filled = i < num;
            return (
              <path
                key={i}
                d={buildSectorPath(cx, cy, r, i * step, (i + 1) * step)}
                fill={filled ? fillHex : "#F8FAFC"}
                stroke="#0F172A"
                strokeWidth="3"
                onClick={() => onChangeNum(i + 1 === num ? i : i + 1)}
                className="cursor-pointer transition-opacity hover:opacity-85"
              />
            );
          })}
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#0F172A" strokeWidth="4" />
        </svg>
        {showLabels && (
          <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
            {num}/{den}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            {(
              [
                { id: "both", label: "Bars & Circles" },
                { id: "bars", label: "Fraction Bars" },
                { id: "circles", label: "Fraction Circles" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDisplayMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  displayMode === m.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCompareMode((c) => !c)}
            className={`px-3.5 py-2 rounded-xl border-2 text-xs font-bold ${
              compareMode
                ? "bg-teal-700 text-white border-teal-700"
                : "bg-white text-slate-700 border-slate-300"
            }`}
          >
            {compareMode ? "Comparing 2 Fractions" : "Single Fraction"}
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            {showLabels ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showLabels ? "Hide Labels (Mystery)" : "Show Labels"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setDenA(4);
            setNumA(3);
            setDenB(8);
            setNumB(6);
            setCompareMode(true);
            setShowLabels(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset (3/4 = 6/8)
        </button>
      </div>

      {/* Controls for Fraction A & Fraction B */}
      <div className={`grid grid-cols-1 ${compareMode ? "md:grid-cols-2" : ""} gap-4`}>
        <div className="bg-white border-2 border-teal-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-teal-900">Fraction A</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNumA((n) => Math.max(0, n - 1))}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold"
              >
                −
              </button>
              <span className="font-mono font-extrabold text-lg tabular-nums min-w-[44px] text-center">
                {numA}/{denA}
              </span>
              <button
                type="button"
                onClick={() => setNumA((n) => Math.min(denA, n + 1))}
                className="w-8 h-8 rounded-lg bg-teal-600 text-white hover:bg-teal-700 font-bold"
              >
                +
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-1">Denominator:</span>
            {DENOMINATORS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDenA(d);
                  setNumA((prev) => Math.min(d, prev));
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  denA === d
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                /{d}
              </button>
            ))}
          </div>
        </div>

        {compareMode && (
          <div className="bg-white border-2 border-indigo-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-indigo-900">Fraction B</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNumB((n) => Math.max(0, n - 1))}
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold"
                >
                  −
                </button>
                <span className="font-mono font-extrabold text-lg tabular-nums min-w-[44px] text-center">
                  {numB}/{denB}
                </span>
                <button
                  type="button"
                  onClick={() => setNumB((n) => Math.min(denB, n + 1))}
                  className="w-8 h-8 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 font-bold"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 mr-1">Denominator:</span>
              {DENOMINATORS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDenB(d);
                    setNumB((prev) => Math.min(d, prev));
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                    denB === d
                      ? "bg-indigo-700 text-white border-indigo-700"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  /{d}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Equivalence / Comparison Banner */}
      {compareMode && showLabels && (
        <div className="bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl py-3.5 px-6 flex items-center justify-center gap-5 font-display text-3xl font-extrabold tabular-nums">
          <span className="text-teal-800">
            {numA}/{denA}
          </span>
          <span className="px-4 py-1 rounded-xl bg-slate-900 text-amber-300">
            {comparisonSymbol}
          </span>
          <span className="text-indigo-800">
            {numB}/{denB}
          </span>
          {comparisonSymbol === "=" && (
            <span className="text-sm font-bold px-3 py-1 rounded-lg bg-emerald-100 text-emerald-900">
              Equivalent Fractions
            </span>
          )}
        </div>
      )}

      {/* Visual Stage */}
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-5 space-y-6">
        {(displayMode === "bars" || displayMode === "both") && (
          <div className="space-y-4">
            {/* Reference Whole Bar */}
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-slate-500">1 Whole Reference</div>
              <svg viewBox="0 0 600 40" className="w-full h-10 select-none">
                <rect x="4" y="4" width="592" height="32" fill="#E2E8F0" stroke="#0F172A" strokeWidth="3" />
                <text x="300" y="26" textAnchor="middle" className="fill-slate-900 text-[15px] font-bold">
                  1 Whole
                </text>
              </svg>
            </div>
            {renderFractionBar(numA, denA, setNumA, "#0D9488", "Fraction A (tap segments to shade)")}
            {compareMode &&
              renderFractionBar(numB, denB, setNumB, "#4F46E5", "Fraction B (tap segments to shade)")}
          </div>
        )}

        {(displayMode === "circles" || displayMode === "both") && (
          <div className="flex flex-wrap items-center justify-around gap-8 pt-2">
            {renderFractionCircle(numA, denA, setNumA, "#0D9488", "Fraction A")}
            {compareMode &&
              renderFractionCircle(numB, denB, setNumB, "#4F46E5", "Fraction B")}
          </div>
        )}
      </div>
    </div>
  );
}
