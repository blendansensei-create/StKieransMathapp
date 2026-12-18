import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Link2,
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

  // Interactive sprint cards state (per-card answer reveal + linked fact toggle)
  const [revealedCards, setRevealedCards] = useState<Set<number>>(new Set());
  const [showLinkedFacts, setShowLinkedFacts] = useState<boolean>(false);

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
    setRevealedCards(new Set());
    setShowLinkedFacts(false);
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

  function toggleSprintCard(index: number) {
    setRevealedCards((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  const sprintItems = plan.sprintItems ?? [];
  const hasSprintCards = sprintItems.length > 0;
  const hasLinkedFacts = sprintItems.some((item) => Boolean(item.linkedFact));
  const allSprintRevealed =
    hasSprintCards &&
    (revealAnswer || revealedCards.size === sprintItems.length);

  function handleToggleAllSprintAnswers() {
    if (allSprintRevealed) {
      setRevealAnswer(false);
      setRevealedCards(new Set());
    } else {
      setRevealAnswer(true);
      setRevealedCards(new Set(sprintItems.map((_, idx) => idx)));
    }
  }

  const revealSteps = plan.revealSteps ?? [];
  const hasMoreSteps = revealedStepCount < revealSteps.length;
  const showFooterFocus =
    Boolean(warmUpSummary) &&
    warmUpSummary.trim().toLowerCase() !== plan.prompt.trim().toLowerCase();

  return (
    <section
      aria-label="01 Warm-Up Retrieval Interactive Stage"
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
          <span className="font-bold text-[#1E293B] truncate">
            {plan.flashLabel || topicTag}
          </span>
          <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
            ·
          </span>
          <span className="text-xs font-semibold text-slate-500 hidden sm:inline whitespace-nowrap">
            {dayLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {plan.visual && (
            <>
              <button
                type="button"
                onClick={triggerQuickFlash}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs sm:text-sm font-bold text-[#92400E] hover:bg-amber-100 transition-colors whitespace-nowrap"
                title="Show visual for 3 seconds, then automatically hide for whiteboard recall"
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
        className={`relative bg-white border rounded-2xl px-6 sm:px-10 py-8 sm:py-10 flex flex-col items-center justify-center text-center space-y-6 min-h-[380px] sm:min-h-[430px] select-none transition-colors ${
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

        {/* CASE A: INTERACTIVE MENTAL SPRINT CARDS (Division, Multiplication, %, Ratio, FDP, Metric, etc.) */}
        {hasSprintCards ? (
          <div className="w-full max-w-4xl space-y-6">
            <p className="font-display text-xl sm:text-2xl lg:text-[26px] font-extrabold text-[#1E293B] leading-snug text-balance max-w-3xl mx-auto">
              {formatMathUnits(plan.prompt)}
            </p>

            <div
              className={`grid gap-4 w-full ${
                sprintItems.length === 3
                  ? "grid-cols-1 sm:grid-cols-3"
                  : sprintItems.length >= 5
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                  : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {sprintItems.map((item, idx) => {
                const isRevealed = revealAnswer || revealedCards.has(idx);
                return (
                  <button
                    key={`${item.expression}-${idx}`}
                    type="button"
                    onClick={() => toggleSprintCard(idx)}
                    aria-pressed={isRevealed}
                    className={`relative z-30 rounded-2xl border px-5 py-6 sm:py-7 flex flex-col items-center justify-center gap-3 text-center transition-all ${
                      isRevealed
                        ? "bg-emerald-50/70 border-emerald-300"
                        : "bg-[#F8FAFC] border-slate-200 hover:border-slate-300 hover:bg-slate-100/70"
                    }`}
                  >
                    <span className="font-mono text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#1E293B] tracking-tight tabular-nums leading-none">
                      {formatMathUnits(item.expression)}
                    </span>

                    {showLinkedFacts && item.linkedFact && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-teal-50 border border-teal-200 font-mono text-sm sm:text-base font-bold text-[#0F766E] tabular-nums">
                        {formatMathUnits(item.linkedFact)}
                      </span>
                    )}

                    {isRevealed ? (
                      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-white border border-emerald-400 font-display text-2xl sm:text-3xl font-extrabold text-emerald-700 tabular-nums">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>{formatMathUnits(item.answer)}</span>
                      </div>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">
                        Tap card to reveal answer
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* CASE B: VISUAL OR SINGLE-PROMPT WARM-UP */}
            {plan.visual && (
              <div className="w-full flex justify-center">
                {visualHidden ? (
                  <div className="w-full max-w-xl bg-[#F8FAFC] border-2 border-dashed border-slate-300 rounded-2xl px-8 py-10 space-y-3 relative z-30">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-200/80 text-slate-700 mx-auto">
                      <EyeOff className="w-6 h-6" />
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-extrabold text-[#1E293B]">
                      Visual Hidden — What did you spot?
                    </div>
                    <p className="text-sm font-medium text-slate-600">
                      Give pupils a moment to jot their answer on mini whiteboards, then reveal.
                    </p>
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
                    className="flex items-start gap-3 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-slate-200"
                  >
                    <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-[#0F766E] text-white shrink-0 mt-0.5 tabular-nums">
                      Step {idx + 1}
                    </span>
                    <p className="text-sm sm:text-base font-semibold text-[#1E293B] leading-snug">
                      {formatMathUnits(step)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Revealed Answer Card */}
            {revealAnswer && (
              <div className="relative z-30 inline-flex flex-wrap items-center justify-center gap-3 px-6 py-3 rounded-xl bg-emerald-50 border border-emerald-400 text-emerald-950 font-display text-xl sm:text-2xl font-extrabold">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <span className="text-emerald-800">Answer:</span>
                <span className="text-[#1E293B]">
                  {formatMathUnits(plan.answer)}
                </span>
              </div>
            )}
          </>
        )}

        {/* Subtle Teacher Retrieval Context */}
        {showFooterFocus && (
          <div className="text-xs font-medium text-slate-500 max-w-2xl pt-3 border-t border-slate-100">
            <span className="font-bold text-slate-700">Lesson Warm-Up: </span>
            {formatMathUnits(warmUpSummary)}
          </div>
        )}
      </div>

      {/* Bottom Reveal & Scaffold Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {hasSprintCards && hasLinkedFacts && (
            <button
              type="button"
              onClick={() => setShowLinkedFacts((v) => !v)}
              aria-pressed={showLinkedFacts}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl border text-sm sm:text-base font-display font-extrabold transition-colors whitespace-nowrap ${
                showLinkedFacts
                  ? "bg-[#1E293B] border-[#1E293B] text-white hover:bg-slate-800"
                  : "bg-white border-slate-300 text-[#0F766E] hover:bg-teal-50 hover:border-teal-300"
              }`}
            >
              <Link2 className="w-4 h-4 shrink-0" />
              {showLinkedFacts
                ? (plan.linkedFactLabel || "Reveal Linked Fact").replace(
                    /^Reveal\b/i,
                    "Hide"
                  )
                : plan.linkedFactLabel || "Reveal Linked Fact"}
            </button>
          )}

          {!hasSprintCards && revealSteps.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (hasMoreSteps) {
                  setRevealedStepCount((c) =>
                    Math.min(revealSteps.length, c + 1)
                  );
                } else {
                  setRevealedStepCount(0);
                }
              }}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white border border-slate-300 text-sm sm:text-base font-display font-extrabold text-[#1E293B] hover:bg-slate-50 transition-colors whitespace-nowrap"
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
          )}
        </div>

        {hasSprintCards ? (
          <button
            type="button"
            onClick={handleToggleAllSprintAnswers}
            className={`inline-flex items-center justify-center gap-2 min-w-[210px] px-6 py-3 rounded-xl border text-sm sm:text-base font-display font-extrabold transition-colors whitespace-nowrap ${
              allSprintRevealed
                ? "bg-[#F59E0B] border-[#D97706] text-white hover:bg-[#D97706]"
                : "bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700"
            }`}
          >
            {allSprintRevealed ? (
              <>
                <EyeOff className="w-5 h-5" />
                Hide All Answers
              </>
            ) : (
              <>
                <Eye className="w-5 h-5" />
                Reveal All Answers
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setRevealAnswer((v) => !v);
              if (visualHidden) setVisualHidden(false);
            }}
            className={`inline-flex items-center justify-center gap-2 min-w-[210px] px-6 py-3 rounded-xl border text-sm sm:text-base font-display font-extrabold transition-colors whitespace-nowrap ${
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
        )}
      </div>
    </section>
  );
}
