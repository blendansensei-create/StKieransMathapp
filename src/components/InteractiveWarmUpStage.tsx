import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  PenTool,
  Plus,
  Sparkles,
  Zap,
} from "lucide-react";
import { WarmUpItem } from "../types";
import { formatMathUnits } from "../utils/questionEnhancer";
import SpiralQuestionVisualCard from "./SpiralQuestionVisualCard";
import WhiteboardInkOverlay, {
  BOARD_PEN_COLOURS,
  InkStroke,
  WhiteboardPenBar,
} from "./WhiteboardInkOverlay";

interface InteractiveWarmUpStageProps {
  sessionKey: string;
  topicTag: string;
  items: WarmUpItem[];
  generatingWarmUps: boolean;
  onGenerateWarmUps: (mode: "replace" | "append") => Promise<number>;
  onContinueToHandsOn: () => void;
}

export default function InteractiveWarmUpStage({
  sessionKey,
  topicTag,
  items,
  generatingWarmUps,
  onGenerateWarmUps,
  onContinueToHandsOn,
}: InteractiveWarmUpStageProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [visualHidden, setVisualHidden] = useState<boolean>(false);
  const [flashingCountdown, setFlashingCountdown] = useState<number | null>(null);
  const [revealAnswer, setRevealAnswer] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);

  // Write on Board overlay state
  const [writeMode, setWriteMode] = useState<boolean>(false);
  const [penColor, setPenColor] = useState<string>(BOARD_PEN_COLOURS[0].hex);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [strokes, setStrokes] = useState<InkStroke[]>([]);
  const [autoClearOnNext, setAutoClearOnNext] = useState<boolean>(true);

  const flashTimerRef = useRef<number | null>(null);

  function stopFlashTimer() {
    if (flashTimerRef.current !== null) {
      window.clearInterval(flashTimerRef.current);
      flashTimerRef.current = null;
    }
    setFlashingCountdown(null);
  }

  // Reset stage cleanly whenever switching group or day
  useEffect(() => {
    stopFlashTimer();
    setActiveIndex(0);
    setVisualHidden(false);
    setRevealAnswer(false);
    setShowHint(false);
    setStrokes([]);
  }, [sessionKey]);

  // Clamp activeIndex if items array shrinks
  useEffect(() => {
    if (items.length > 0 && activeIndex >= items.length) {
      setActiveIndex(0);
    }
  }, [items.length, activeIndex]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearInterval(flashTimerRef.current);
      }
    };
  }, []);

  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;
  const activeItem: WarmUpItem | null = items[safeIndex] ?? null;

  function stepItem(delta: number) {
    if (items.length <= 1) return;
    stopFlashTimer();
    setVisualHidden(false);
    setRevealAnswer(false);
    setShowHint(false);
    if (autoClearOnNext) {
      setStrokes([]);
    }
    setActiveIndex((prev) => (prev + delta + items.length) % items.length);
  }

  // Left / Right keyboard navigation for Promethean remote or teacher keyboard
  useEffect(() => {
    if (items.length <= 1) return;
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (event.key === "ArrowRight") {
        stepItem(1);
      } else if (event.key === "ArrowLeft") {
        stepItem(-1);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [items.length, autoClearOnNext]);

  function triggerQuickFlash() {
    stopFlashTimer();
    setVisualHidden(false);
    setRevealAnswer(false);
    setFlashingCountdown(3);

    let remaining = 3;
    flashTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        stopFlashTimer();
        setVisualHidden(true);
      } else {
        setFlashingCountdown(remaining);
      }
    }, 1000);
  }

  function handleToggleVisualHidden() {
    stopFlashTimer();
    setVisualHidden((prev) => !prev);
  }

  async function handleGenerateClick(mode: "replace" | "append") {
    const previousCount = items.length;
    const addedCount = await onGenerateWarmUps(mode);
    if (addedCount > 0) {
      stopFlashTimer();
      setVisualHidden(false);
      setRevealAnswer(false);
      setShowHint(false);
      setStrokes([]);
      setActiveIndex(mode === "append" ? previousCount : 0);
    }
  }

  // FALLBACK FOR OLDER SAVED LESSONS WITHOUT STRUCTURED PUPIL-FACING WARM-UPS
  if (!activeItem) {
    return (
      <section
        aria-label="01 Warm-Up Setup"
        className="space-y-3.5 min-w-0 max-w-full"
      >
        <div className="bg-white border border-slate-200 rounded-2xl px-6 sm:px-10 py-10 sm:py-12 text-center space-y-5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-[#B45309] mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>

          <div className="space-y-1.5 max-w-lg mx-auto">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1E293B]">
              No pupil-facing warm-up cards saved for this lesson yet
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Teacher instructions stay neatly inside <strong>Lesson Notes</strong>. Generate 4 clean, board-ready warm-up cards for{" "}
              <span className="font-semibold text-[#1E293B]">{topicTag}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              disabled={generatingWarmUps}
              onClick={() => void handleGenerateClick("replace")}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0F766E] text-white text-sm sm:text-base font-display font-extrabold hover:bg-[#0D5F59] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {generatingWarmUps ? (
                <Loader2 className="w-5 h-5 animate-spin shrink-0" />
              ) : (
                <Sparkles className="w-5 h-5 shrink-0" />
              )}
              {generatingWarmUps
                ? "Generating Clean Warm-Ups..."
                : "Generate Clean Warm-Ups"}
            </button>

            <button
              type="button"
              onClick={onContinueToHandsOn}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl border border-slate-300 bg-white text-sm sm:text-base font-bold text-[#1E293B] hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Skip to Hands-On
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="01 Warm-Up Interactive Carousel"
      className="space-y-3.5 min-w-0 max-w-full"
    >
      {/* Slim Warm-Up Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 min-w-0 max-w-full">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-[#B45309] whitespace-nowrap">
            <Sparkles className="w-4 h-4 shrink-0" />
            01 · Warm-Up
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono font-extrabold text-[#1E293B] tabular-nums whitespace-nowrap">
            Warm-Up {safeIndex + 1} of {items.length}
          </span>
          <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
            ·
          </span>
          <span className="text-xs font-semibold text-slate-500 hidden sm:inline truncate">
            {topicTag}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {activeItem.visual && (
            <>
              <button
                type="button"
                onClick={triggerQuickFlash}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs sm:text-sm font-bold text-[#92400E] hover:bg-amber-100 transition-colors whitespace-nowrap"
                title="Show visual for 3 seconds, then hide for quick recall"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                {flashingCountdown !== null
                  ? `Flashing (${flashingCountdown}s)...`
                  : "Flash 3s"}
              </button>

              <button
                type="button"
                onClick={handleToggleVisualHidden}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                  visualHidden
                    ? "bg-[#1E293B] border-[#1E293B] text-white hover:bg-slate-800"
                    : "bg-white border-slate-300 text-[#1E293B] hover:bg-slate-50"
                }`}
              >
                {visualHidden ? (
                  <>
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    Show Visual
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                    Hide Visual
                  </>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setWriteMode((v) => !v)}
            aria-pressed={writeMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
              writeMode
                ? "bg-[#0F766E] text-white border-[#0F766E]"
                : "bg-white text-[#1E293B] border-slate-300 hover:bg-slate-50"
            }`}
          >
            <PenTool className="w-3.5 h-3.5 shrink-0" />
            {writeMode ? "Writing On" : "Write on Board"}
          </button>

          <button
            type="button"
            disabled={generatingWarmUps}
            onClick={() => void handleGenerateClick("append")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-600/30 bg-emerald-50 text-xs sm:text-sm font-bold text-emerald-950 hover:bg-emerald-100 disabled:opacity-60 transition-colors whitespace-nowrap"
            title="Generate 3–4 fresh topic-matched warm-up questions for this lesson"
          >
            {generatingWarmUps ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 shrink-0" />
            ) : (
              <Plus className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            )}
            {generatingWarmUps ? "Adding..." : "Fresh Warm-Ups"}
          </button>

          <button
            type="button"
            onClick={onContinueToHandsOn}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs sm:text-sm font-bold hover:bg-[#0D5F59] transition-colors whitespace-nowrap"
          >
            Next: Hands-On
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* Floating Pen Bar when Write on Board is active */}
      {writeMode && (
        <div className="flex justify-center">
          <WhiteboardPenBar
            penColor={penColor}
            isEraser={isEraser}
            canUndo={strokes.length > 0}
            hasInk={strokes.length > 0}
            autoClearOnNext={autoClearOnNext}
            onSelectColor={(hex) => {
              setPenColor(hex);
              setIsEraser(false);
            }}
            onToggleEraser={() => setIsEraser((e) => !e)}
            onUndo={() => setStrokes((prev) => prev.slice(0, -1))}
            onClearInk={() => setStrokes([])}
            onToggleAutoClear={() => setAutoClearOnNext((v) => !v)}
            onStopWriting={() => setWriteMode(false)}
          />
        </div>
      )}

      {/* Main High-Contrast Centred Pupil Stage (Strictly Pupil-Facing — Zero Teacher Notes) */}
      <div
        className={`relative bg-white border rounded-2xl px-6 sm:px-10 py-8 sm:py-12 flex flex-col items-center justify-center text-center space-y-6 min-h-[380px] sm:min-h-[430px] select-none transition-colors ${
          writeMode
            ? "border-teal-500 ring-2 ring-teal-200/70"
            : "border-slate-200"
        }`}
      >
        {/* Transparent HTML5 Drawing Overlay */}
        <WhiteboardInkOverlay
          active={writeMode}
          strokes={strokes}
          penColor={penColor}
          isEraser={isEraser}
          onAddStroke={(s) => setStrokes((prev) => [...prev, s])}
        />

        {/* Optional Matching Diagram / Visual (Focal Point: ~75–85% stage width) */}
        {activeItem.visual && (
          <div className="w-full sm:w-[88%] lg:w-[82%] mx-auto flex justify-center">
            {visualHidden ? (
              <div className="w-full max-w-2xl bg-[#F8FAFC] border-2 border-dashed border-slate-300 rounded-2xl px-8 py-10 space-y-3 relative z-30">
                <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-slate-200/80 text-slate-700 mx-auto">
                  <EyeOff className="w-5 h-5" />
                </div>
                <div className="font-display text-xl sm:text-2xl font-bold text-[#1E293B]">
                  Visual Hidden — What did you spot?
                </div>
                <button
                  type="button"
                  onClick={() => setVisualHidden(false)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E293B] text-white text-sm font-bold hover:bg-slate-800"
                >
                  <Eye className="w-4 h-4" />
                  Show Visual Again
                </button>
              </div>
            ) : (
              <div className="relative w-full flex flex-col items-center">
                {flashingCountdown !== null && (
                  <div className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E293B] text-white font-mono text-xs font-extrabold">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    Hiding in {flashingCountdown}s...
                  </div>
                )}
                <SpiralQuestionVisualCard
                  visual={activeItem.visual}
                  featured
                  revealAnswer={revealAnswer}
                />
              </div>
            )}
          </div>
        )}

        {/* Centred Pupil Prompt (Cleanly scaled beneath visual so diagram stays the focal point) */}
        <p
          className={`font-display font-bold text-[#1E293B] leading-snug text-balance max-w-3xl ${
            activeItem.visual
              ? "text-xl sm:text-2xl lg:text-[26px]"
              : "text-2xl sm:text-3xl lg:text-[34px]"
          }`}
        >
          {formatMathUnits(activeItem.prompt)}
        </p>

        {/* Optional Tap-to-Reveal Hint Scaffold */}
        {showHint && activeItem.hint && (
          <div className="relative z-30 inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm sm:text-base font-semibold max-w-2xl">
            <Lightbulb className="w-5 h-5 text-amber-600 shrink-0" />
            <span>{formatMathUnits(activeItem.hint)}</span>
          </div>
        )}

        {/* Revealed Mathematical Answer Badge */}
        {revealAnswer && (
          <div className="relative z-30 inline-flex flex-wrap items-center justify-center gap-3 px-7 py-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-display text-2xl sm:text-3xl font-extrabold shadow-xs">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <span className="text-emerald-800">Answer:</span>
            <span className="text-[#1E293B]">
              {formatMathUnits(activeItem.answer)}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Touch-Friendly Carousel Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Prev / Next Navigation Pair */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={items.length <= 1}
            onClick={() => stepItem(-1)}
            className="inline-flex items-center justify-center gap-2 min-w-[120px] px-5 py-3.5 rounded-2xl bg-white border-2 border-sky-300 text-sm sm:text-base font-display font-extrabold text-[#1E293B] hover:bg-sky-50 active:scale-[0.99] disabled:opacity-45 shadow-xs transition-all whitespace-nowrap"
          >
            <ChevronLeft className="w-5 h-5" />
            Prev
          </button>

          <button
            type="button"
            disabled={items.length <= 1}
            onClick={() => stepItem(1)}
            className="inline-flex items-center justify-center gap-2 min-w-[120px] px-5 py-3.5 rounded-2xl bg-white border-2 border-sky-300 text-sm sm:text-base font-display font-extrabold text-[#1E293B] hover:bg-sky-50 active:scale-[0.99] disabled:opacity-45 shadow-xs transition-all whitespace-nowrap"
          >
            Next
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Right Controls: Compact Show/Hide Hint Toggle + Reveal Answer */}
        <div className="flex flex-wrap items-center gap-2.5">
          {activeItem.hint && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              aria-pressed={showHint}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                showHint
                  ? "bg-amber-100 border-amber-400 text-amber-950"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-950"
              }`}
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              {showHint ? "Hide Hint" : "Show Hint"}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setRevealAnswer((v) => !v);
              if (visualHidden) setVisualHidden(false);
            }}
            className={`inline-flex items-center justify-center gap-2 min-w-[210px] px-6 py-3.5 rounded-2xl border-2 text-sm sm:text-base font-display font-extrabold shadow-sm active:scale-[0.99] transition-all whitespace-nowrap ${
              revealAnswer
                ? "bg-[#F59E0B] border-[#D97706] text-white hover:bg-[#D97706]"
                : "bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700"
            }`}
          >
            {revealAnswer ? (
              <>
                <EyeOff className="w-5 h-5" />
                Hide Answer
              </>
            ) : (
              <>
                <Eye className="w-5 h-5" />
                Reveal Answer
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
