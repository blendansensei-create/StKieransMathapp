import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  PenTool,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import { StructuredWarmUpPlan } from "../types";
import { formatMathUnits } from "../utils/questionEnhancer";
import SpiralQuestionVisualCard from "./SpiralQuestionVisualCard";
import WhiteboardInkOverlay, {
  BOARD_PEN_COLOURS,
  InkStroke,
  WhiteboardPenBar,
} from "./WhiteboardInkOverlay";

interface InteractiveWarmUpStageProps {
  sessionKey: string;
  dayLabel: string;
  topicTag: string;
  warmUpSummary: string;
  plan: StructuredWarmUpPlan;
  onContinueToHandsOn: () => void;
}

export default function InteractiveWarmUpStage({
  sessionKey,
  dayLabel,
  topicTag,
  warmUpSummary,
  plan,
  onContinueToHandsOn,
}: InteractiveWarmUpStageProps) {
  const [visualHidden, setVisualHidden] = useState<boolean>(false);
  const [flashingCountdown, setFlashingCountdown] = useState<number | null>(null);
  const [revealAnswer, setRevealAnswer] = useState<boolean>(false);
  const [revealedStepCount, setRevealedStepCount] = useState<number>(0);

  // Write on Board overlay state
  const [writeMode, setWriteMode] = useState<boolean>(false);
  const [penColor, setPenColor] = useState<string>(BOARD_PEN_COLOURS[0].hex);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [strokes, setStrokes] = useState<InkStroke[]>([]);

  const flashTimerRef = useRef<number | null>(null);

  // Reset stage state cleanly whenever switching group or day
  useEffect(() => {
    if (flashTimerRef.current !== null) {
      window.clearInterval(flashTimerRef.current);
      flashTimerRef.current = null;
    }
    setVisualHidden(false);
    setFlashingCountdown(null);
    setRevealAnswer(false);
    setRevealedStepCount(0);
    setStrokes([]);
  }, [sessionKey]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearInterval(flashTimerRef.current);
      }
    };
  }, []);

  function triggerQuickFlash() {
    if (flashTimerRef.current !== null) {
      window.clearInterval(flashTimerRef.current);
      flashTimerRef.current = null;
    }
    setVisualHidden(false);
    setRevealAnswer(false);
    setFlashingCountdown(3);

    let remaining = 3;
    flashTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (flashTimerRef.current !== null) {
          window.clearInterval(flashTimerRef.current);
          flashTimerRef.current = null;
        }
        setFlashingCountdown(null);
        setVisualHidden(true);
      } else {
        setFlashingCountdown(remaining);
      }
    }, 1000);
  }

  function handleToggleVisualHidden() {
    if (flashTimerRef.current !== null) {
      window.clearInterval(flashTimerRef.current);
      flashTimerRef.current = null;
      setFlashingCountdown(null);
    }
    setVisualHidden((prev) => !prev);
  }

  const revealSteps = plan.revealSteps ?? [];
  const hasMoreSteps = revealedStepCount < revealSteps.length;

  return (
    <section
      aria-label="01 Warm-Up Retrieval Interactive Stage"
      className="space-y-4 min-w-0 max-w-full"
    >
      {/* Warm-Up Control Bar */}
      <div className="bg-[#FFFBEB]/95 border-2 border-amber-300/90 rounded-3xl px-4 sm:px-5 py-3 shadow-sm flex flex-wrap items-center justify-between gap-2.5 min-w-0 max-w-full">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F59E0B] text-white text-xs font-extrabold whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            01 · Warm-Up Retrieval
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-[#1E293B] whitespace-nowrap">
            {plan.flashLabel || topicTag}
          </span>
          <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
            · {dayLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
          {plan.visual && (
            <>
              <button
                type="button"
                onClick={triggerQuickFlash}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-2xl border-2 border-amber-400 bg-amber-50 text-xs sm:text-sm font-extrabold text-[#92400E] hover:bg-amber-100 transition-colors whitespace-nowrap"
                title="Show visual for 3 seconds, then automatically hide for whiteboard recall"
              >
                <Zap className="w-4 h-4 shrink-0" />
                {flashingCountdown !== null
                  ? `Flashing (${flashingCountdown}s)...`
                  : "Flash 3s"}
              </button>

              <button
                type="button"
                onClick={handleToggleVisualHidden}
                className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap ${
                  visualHidden
                    ? "bg-[#1E293B] border-[#1E293B] text-white hover:bg-slate-800"
                    : "bg-white border-sky-200 text-[#1E293B] hover:bg-sky-50"
                }`}
              >
                {visualHidden ? (
                  <>
                    <Eye className="w-4 h-4 shrink-0" />
                    Show Visual
                  </>
                ) : (
                  <>
                    <EyeOff className="w-4 h-4 shrink-0" />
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
            className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
              writeMode
                ? "bg-[#0F766E] text-white border-[#0F766E] shadow-sm"
                : "bg-white text-[#1E293B] border-teal-300 hover:bg-teal-50"
            }`}
          >
            <PenTool className="w-4 h-4 shrink-0" />
            {writeMode ? "Writing On" : "Write on Board"}
          </button>

          <button
            type="button"
            onClick={onContinueToHandsOn}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-2xl bg-[#14B8A6] text-white text-xs sm:text-sm font-extrabold hover:bg-[#0D9488] shadow-xs transition-colors whitespace-nowrap"
          >
            Next: 15m Hands-On
            <ArrowRight className="w-4 h-4 shrink-0" />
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
            autoClearOnNext={true}
            onSelectColor={(hex) => {
              setPenColor(hex);
              setIsEraser(false);
            }}
            onToggleEraser={() => setIsEraser((e) => !e)}
            onUndo={() => setStrokes((prev) => prev.slice(0, -1))}
            onClearInk={() => setStrokes([])}
            onToggleAutoClear={() => {}}
            onStopWriting={() => setWriteMode(false)}
          />
        </div>
      )}

      {/* Main High-Contrast Centred Starter Stage */}
      <div
        className={`relative bg-white border-2 rounded-3xl px-6 sm:px-10 py-8 sm:py-10 shadow-md flex flex-col items-center justify-center text-center space-y-6 min-h-[380px] sm:min-h-[430px] select-none transition-colors ${
          writeMode
            ? "border-teal-500 ring-2 ring-teal-200/70"
            : "border-amber-200/90"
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

        {/* Visual Area (or Flash Curtain when Hidden) */}
        {plan.visual && (
          <div className="w-full flex justify-center">
            {visualHidden ? (
              <div className="w-full max-w-xl bg-[#FFFBEB] border-2 border-dashed border-amber-400 rounded-3xl px-8 py-10 space-y-3 relative z-30">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-100 text-[#B45309] mx-auto">
                  <EyeOff className="w-6 h-6" />
                </div>
                <div className="font-display text-xl sm:text-2xl font-extrabold text-[#1E293B]">
                  Visual Hidden — What did you spot?
                </div>
                <p className="text-sm font-semibold text-slate-600">
                  Give pupils a moment to jot their answer on mini whiteboards, then reveal!
                </p>
                <button
                  type="button"
                  onClick={() => setVisualHidden(false)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1E293B] text-white text-sm font-extrabold hover:bg-slate-800 shadow-xs"
                >
                  <Eye className="w-4 h-4" />
                  Show Visual Again
                </button>
              </div>
            ) : (
              <div className="relative w-full flex flex-col items-center">
                {flashingCountdown !== null && (
                  <div className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white font-mono text-xs font-extrabold shadow-xs">
                    <Zap className="w-3.5 h-3.5" />
                    Hiding in {flashingCountdown}s...
                  </div>
                )}
                <SpiralQuestionVisualCard visual={plan.visual} />
              </div>
            )}
          </div>
        )}

        {/* Centred Starter Prompt */}
        <p className="font-display text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#1E293B] leading-snug text-balance max-w-3xl">
          {formatMathUnits(plan.prompt)}
        </p>

        {/* Progressive Talk-Through Reveal Steps */}
        {revealedStepCount > 0 && revealSteps.length > 0 && (
          <div className="relative z-30 w-full max-w-2xl space-y-2 text-left">
            {revealSteps.slice(0, revealedStepCount).map((step, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 px-4 py-3 rounded-2xl bg-sky-50/90 border border-sky-200"
              >
                <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg bg-[#0F766E] text-white shrink-0 mt-0.5 tabular-nums">
                  Step {idx + 1}
                </span>
                <p className="text-sm sm:text-base font-bold text-[#1E293B] leading-snug">
                  {formatMathUnits(step)}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Revealed Count / Answer Card */}
        {revealAnswer && (
          <div className="relative z-30 inline-flex flex-wrap items-center justify-center gap-3 px-7 py-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-display text-xl sm:text-2xl font-extrabold shadow-sm">
            <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
            <span className="text-emerald-800">Count / Answer:</span>
            <span className="text-[#1E293B]">{formatMathUnits(plan.answer)}</span>
          </div>
        )}

        {/* Subtle Teacher Retrieval Context */}
        {warmUpSummary && (
          <div className="text-xs font-semibold text-slate-500 max-w-2xl pt-2 border-t border-amber-100">
            <span className="font-extrabold text-[#B45309]">Warm-Up Focus: </span>
            {formatMathUnits(warmUpSummary)}
          </div>
        )}
      </div>

      {/* Bottom Reveal & Step Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {revealSteps.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (hasMoreSteps) {
                    setRevealedStepCount((c) => Math.min(revealSteps.length, c + 1));
                  } else {
                    setRevealedStepCount(0);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-2xl bg-white border-2 border-sky-300 text-sm sm:text-base font-display font-extrabold text-[#1E293B] hover:bg-sky-50 shadow-xs transition-all whitespace-nowrap"
              >
                {hasMoreSteps ? (
                  <>
                    Reveal Step {revealedStepCount + 1} of {revealSteps.length}
                    <ChevronRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Hide Steps
                  </>
                )}
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setRevealAnswer((v) => !v);
            if (visualHidden) setVisualHidden(false);
          }}
          className={`inline-flex items-center justify-center gap-2.5 min-w-[220px] px-7 py-3.5 rounded-2xl border-2 text-base sm:text-lg font-display font-extrabold shadow-md transition-all whitespace-nowrap ${
            revealAnswer
              ? "bg-[#F59E0B] border-[#D97706] text-white hover:bg-[#D97706]"
              : "bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700"
          }`}
        >
          {revealAnswer ? (
            <>
              <EyeOff className="w-5 h-5" />
              Hide Count / Answer
            </>
          ) : (
            <>
              <Eye className="w-5 h-5" />
              Reveal Count / Answer
            </>
          )}
        </button>
      </div>
    </section>
  );
}
