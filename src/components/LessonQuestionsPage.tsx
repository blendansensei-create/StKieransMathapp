import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  List,
  Loader2,
  Maximize2,
  Minimize2,
  PenTool,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { SpiralQuestion, SpiralQuestionBank, Weekday } from "../types";
import {
  containsTeacherBoardLeak,
  isTeacherInstructionAnswer,
} from "../utils/lessonSessionFlow";
import {
  EnrichedLessonQuestion,
  buildEnrichedQuestionList,
  formatMathUnits,
} from "../utils/questionEnhancer";
import { buildVisualWorkingPlan } from "../utils/visualWorkingBuilder";
import SpiralQuestionVisualCard from "./SpiralQuestionVisualCard";
import VisualWorkingPanel from "./VisualWorkingPanel";
import WhiteboardInkOverlay, {
  BOARD_PEN_COLOURS,
  InkStroke,
  WhiteboardPenBar,
} from "./WhiteboardInkOverlay";

export type QuestionMixFilter = "mixed" | "today" | "prior";

interface LessonQuestionsPageProps {
  groupId: string;
  day: Weekday;
  bank: SpiralQuestionBank;
  generatingMore: boolean;
  onGenerateMore: () => Promise<void>;
  showMeQuestion?: SpiralQuestion | null;
  hasCleanShowMe?: boolean;
  generatingShowMe?: boolean;
  onGenerateCleanShowMe?: () => Promise<number | void>;
  pupilNames?: string[];
  launchShowMeRequest?: { token: number; fullScreen?: boolean } | null;
}

const MIX_OPTIONS: Array<{ id: QuestionMixFilter; label: string }> = [
  { id: "mixed", label: "Mixed" },
  { id: "today", label: "Today's Topic" },
  { id: "prior", label: "Prior Topics" },
];

const MODALITY_LABELS: Record<"text" | "visual" | "hybrid", string> = {
  visual: "Diagram",
  hybrid: "Visual + Prompt",
  text: "Words & Numbers",
};

export default function LessonQuestionsPage({
  groupId,
  day,
  bank,
  generatingMore,
  onGenerateMore,
  showMeQuestion,
  hasCleanShowMe = true,
  generatingShowMe = false,
  onGenerateCleanShowMe,
  pupilNames = [],
  launchShowMeRequest,
}: LessonQuestionsPageProps) {
  const sessionKey = `${groupId}:${day}`;
  const stageRootRef = useRef<HTMLElement | null>(null);

  const [mixFilter, setMixFilter] = useState<QuestionMixFilter>("mixed");
  const [showQuestionList, setShowQuestionList] = useState<boolean>(false);
  const [peekListAnswers, setPeekListAnswers] = useState<boolean>(false);
  const [revealAnswer, setRevealAnswer] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [showWorking, setShowWorking] = useState<boolean>(false);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);

  // Whiteboard Drawing Overlay state
  const [writeMode, setWriteMode] = useState<boolean>(false);
  const [penColor, setPenColor] = useState<string>(BOARD_PEN_COLOURS[0].hex);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [strokes, setStrokes] = useState<InkStroke[]>([]);
  const [autoClearOnNext, setAutoClearOnNext] = useState<boolean>(true);

  // Full-Screen Whiteboard Mode (Fullscreen API + CSS full-viewport fallback)
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  // Store hidden (asked/done) question IDs per group+day so nothing is ever permanently deleted
  const [hiddenBySession, setHiddenBySession] = useState<Record<string, string[]>>({});

  const hiddenIds = useMemo(
    () => new Set(hiddenBySession[sessionKey] ?? []),
    [hiddenBySession, sessionKey]
  );

  // Deduplicate Show-Me question into today's bank so clicking "5m Show-Me" or "Launch Check" always lands on the exact prompt
  const { effectiveBank, resolvedShowMeId } = useMemo(() => {
    if (!showMeQuestion) {
      return { effectiveBank: bank, resolvedShowMeId: null as string | null };
    }
    const targetPrompt = showMeQuestion.prompt.trim().toLowerCase();
    const existingMatch = [...bank.coreFocus, ...bank.stretchReasoning].find(
      (q) =>
        q.id === showMeQuestion.id ||
        q.prompt.trim().toLowerCase() === targetPrompt
    );
    if (existingMatch) {
      return { effectiveBank: bank, resolvedShowMeId: existingMatch.id };
    }
    return {
      effectiveBank: {
        ...bank,
        coreFocus: [showMeQuestion, ...bank.coreFocus],
      },
      resolvedShowMeId: showMeQuestion.id,
    };
  }, [bank, showMeQuestion]);

  // Sanitise bank so raw teacher instructions or pupil names can never leak onto the pupil board
  const sanitisedBank = useMemo(() => {
    const isClean = (q: SpiralQuestion) =>
      !containsTeacherBoardLeak(q.prompt, pupilNames) &&
      !isTeacherInstructionAnswer(q.answer) &&
      !containsTeacherBoardLeak(q.answer, pupilNames);

    return {
      ...effectiveBank,
      warmupRetrieval: effectiveBank.warmupRetrieval.filter(isClean),
      coreFocus: effectiveBank.coreFocus.filter(isClean),
      stretchReasoning: effectiveBank.stretchReasoning.filter(isClean),
    };
  }, [effectiveBank, pupilNames]);

  // Full list for active filter
  const allFilteredItems = useMemo(
    () => buildEnrichedQuestionList(sanitisedBank, mixFilter),
    [sanitisedBank, mixFilter]
  );

  // Counts for the mix selector
  const counts = useMemo(
    () => ({
      mixed:
        sanitisedBank.warmupRetrieval.length +
        sanitisedBank.coreFocus.length +
        sanitisedBank.stretchReasoning.length,
      today:
        sanitisedBank.coreFocus.length + sanitisedBank.stretchReasoning.length,
      prior: sanitisedBank.warmupRetrieval.length,
    }),
    [sanitisedBank]
  );

  // Visible (non-hidden) questions in current filter
  const visibleItems = useMemo(
    () => allFilteredItems.filter((item) => !hiddenIds.has(item.question.id)),
    [allFilteredItems, hiddenIds]
  );

  const hiddenCountInFilter = allFilteredItems.length - visibleItems.length;

  // Resolve active item
  const activeItem: EnrichedLessonQuestion | null = useMemo(() => {
    if (allFilteredItems.length === 0) return null;
    if (activeQuestionId) {
      const exact = allFilteredItems.find(
        (item) => item.question.id === activeQuestionId
      );
      if (exact && !hiddenIds.has(exact.question.id)) {
        return exact;
      }
      if (exact && showQuestionList) {
        return exact;
      }
    }
    return visibleItems[0] ?? null;
  }, [allFilteredItems, visibleItems, activeQuestionId, hiddenIds, showQuestionList]);

  // Structured Visual Working plan for the active question
  const visualWorkingPlan = useMemo(() => {
    if (!activeItem) return null;
    return buildVisualWorkingPlan(activeItem.question, activeItem.visual);
  }, [activeItem]);

  // Reset answer reveal, hint, working panel, and optionally ink whenever active question changes
  useEffect(() => {
    setRevealAnswer(false);
    setShowHint(false);
    setShowWorking(false);
    if (autoClearOnNext) {
      setStrokes([]);
    }
  }, [activeItem?.question.id, mixFilter, sessionKey]);

  // Reset active question ID, hint & ink when switching group/day
  useEffect(() => {
    setActiveQuestionId(null);
    setRevealAnswer(false);
    setShowHint(false);
    setShowWorking(false);
    setStrokes([]);
  }, [sessionKey]);

  // Sync browser Fullscreen API exit (e.g., user presses Esc in OS fullscreen)
  useEffect(() => {
    function handleFullscreenChange() {
      if (!document.fullscreenElement) {
        setIsFullScreen(false);
      }
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Lock body scroll during CSS full-screen whiteboard overlay
  useEffect(() => {
    if (!isFullScreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullScreen]);

  const enterFullScreen = useCallback(async () => {
    setIsFullScreen(true);
    setShowQuestionList(false);
    try {
      const el = stageRootRef.current;
      if (el && typeof el.requestFullscreen === "function" && !document.fullscreenElement) {
        await el.requestFullscreen();
      }
    } catch {
      // CSS full-viewport overlay fallback is already active
    }
  }, []);

  const exitFullScreen = useCallback(async () => {
    setIsFullScreen(false);
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        await document.exitFullscreen();
      }
    } catch {
      // Already exited CSS fallback
    }
  }, []);

  const toggleFullScreen = useCallback(() => {
    if (isFullScreen) {
      void exitFullScreen();
    } else {
      void enterFullScreen();
    }
  }, [isFullScreen, enterFullScreen, exitFullScreen]);

  // Direct jump to the exact 03 · Whiteboard Show-Me Check question (triggered by "5m Show-Me" or "Launch Check")
  const handledShowMeTokenRef = useRef<number | null>(null);
  useEffect(() => {
    if (!launchShowMeRequest || !resolvedShowMeId) return;
    if (handledShowMeTokenRef.current === launchShowMeRequest.token) return;
    handledShowMeTokenRef.current = launchShowMeRequest.token;

    setMixFilter("today");
    setHiddenBySession((prev) => {
      const list = prev[sessionKey] ?? [];
      if (!list.includes(resolvedShowMeId)) return prev;
      return {
        ...prev,
        [sessionKey]: list.filter((id) => id !== resolvedShowMeId),
      };
    });
    setActiveQuestionId(resolvedShowMeId);
    setRevealAnswer(false);
    setShowHint(false);
    setShowWorking(false);
    setStrokes([]);
    setShowQuestionList(false);

    if (launchShowMeRequest.fullScreen) {
      // Wait one frame so stageRootRef is mounted before calling requestFullscreen
      window.requestAnimationFrame(() => {
        void enterFullScreen();
      });
    }
  }, [launchShowMeRequest, resolvedShowMeId, sessionKey, enterFullScreen]);

  // Index within visible items for clean "Question X of Y" display
  const activeVisibleIdx = activeItem
    ? visibleItems.findIndex((i) => i.question.id === activeItem.question.id)
    : -1;

  function stepQuestion(delta: number) {
    if (visibleItems.length === 0) return;
    setRevealAnswer(false);
    setShowHint(false);
    setShowWorking(false);
    if (autoClearOnNext) {
      setStrokes([]);
    }
    if (activeVisibleIdx === -1) {
      setActiveQuestionId(
        delta >= 0
          ? visibleItems[0].question.id
          : visibleItems[visibleItems.length - 1].question.id
      );
      return;
    }
    const nextIdx =
      (activeVisibleIdx + delta + visibleItems.length) % visibleItems.length;
    setActiveQuestionId(visibleItems[nextIdx].question.id);
  }

  function toggleHideQuestion(questionId: string) {
    const currentlyHidden = hiddenIds.has(questionId);
    setHiddenBySession((prev) => {
      const list = prev[sessionKey] ?? [];
      const nextList = currentlyHidden
        ? list.filter((id) => id !== questionId)
        : [...list, questionId];
      return { ...prev, [sessionKey]: nextList };
    });

    if (!currentlyHidden && activeItem?.question.id === questionId) {
      const remaining = visibleItems.filter((i) => i.question.id !== questionId);
      if (remaining.length > 0) {
        const nextCandidate =
          remaining[Math.min(Math.max(activeVisibleIdx, 0), remaining.length - 1)];
        setActiveQuestionId(nextCandidate.question.id);
      } else {
        setActiveQuestionId(null);
      }
      setRevealAnswer(false);
      setShowHint(false);
      setShowWorking(false);
      if (autoClearOnNext) setStrokes([]);
    }
  }

  function showAllHiddenInFilter() {
    const filterIds = new Set(allFilteredItems.map((i) => i.question.id));
    setHiddenBySession((prev) => ({
      ...prev,
      [sessionKey]: (prev[sessionKey] ?? []).filter((id) => !filterIds.has(id)),
    }));
  }

  function handleAddStroke(stroke: InkStroke) {
    setStrokes((prev) => [...prev, stroke]);
  }

  function handleUndoStroke() {
    setStrokes((prev) => prev.slice(0, -1));
  }

  function handleClearInk() {
    setStrokes([]);
  }

  function handleToggleRevealAnswer() {
    setRevealAnswer((prev) => {
      const next = !prev;
      if (!next) {
        setShowWorking(false);
      }
      return next;
    });
  }

  function handleToggleShowWorking() {
    if (!revealAnswer) {
      setRevealAnswer(true);
      setShowWorking(true);
      return;
    }
    setShowWorking((v) => !v);
  }

  // Keyboard shortcuts (Left / Right arrow to step questions; Esc exits Full Screen)
  useEffect(() => {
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
      if (event.key === "Escape" && isFullScreen) {
        void exitFullScreen();
      } else if (event.key === "ArrowRight") {
        stepQuestion(1);
      } else if (event.key === "ArrowLeft") {
        stepQuestion(-1);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visibleItems, activeVisibleIdx, isFullScreen, exitFullScreen, autoClearOnNext]);

  const isActiveHidden = activeItem ? hiddenIds.has(activeItem.question.id) : false;
  const isActiveShowMe = Boolean(
    activeItem && resolvedShowMeId && activeItem.question.id === resolvedShowMeId
  );

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      {/* Top Questions Control Strip (Hidden when Full-Screen Whiteboard Mode is active) */}
      {!isFullScreen && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 min-w-0 max-w-full">
          {/* Quick Mix / Filter Selector: Mixed | Today's Topic | Prior Topics */}
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-xl max-w-full"
            role="tablist"
            aria-label="Filter question mix"
          >
            {MIX_OPTIONS.map((opt) => {
              const active = mixFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMixFilter(opt.id);
                    setActiveQuestionId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    active
                      ? "bg-[#1E293B] text-white"
                      : "text-[#1E293B] hover:bg-white"
                  }`}
                >
                  {opt.label}{" "}
                  <span
                    className={`ml-0.5 font-mono text-xs tabular-nums ${
                      active ? "text-teal-300" : "text-slate-500"
                    }`}
                  >
                    ({counts[opt.id]})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Controls: Write on Board + Full Screen + Hidden Restore + Question List + Add Fresh Qs */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 max-w-full">
            {activeItem && (
              <>
                <button
                  type="button"
                  onClick={() => setWriteMode((v) => !v)}
                  aria-pressed={writeMode}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    writeMode
                      ? "bg-[#0F766E] text-white border-[#0F766E]"
                      : "bg-white text-[#1E293B] border-slate-300 hover:bg-slate-50"
                  }`}
                  title="Draw and model directly over the question stage"
                >
                  <PenTool className="w-4 h-4 shrink-0" />
                  {writeMode ? "Writing On" : "Write on Board"}
                </button>

                <button
                  type="button"
                  onClick={toggleFullScreen}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-bold text-[#1E293B] hover:bg-slate-50 transition-colors whitespace-nowrap"
                  title="Expand question and whiteboard canvas to full screen"
                >
                  <Maximize2 className="w-4 h-4 shrink-0" />
                  Full Screen
                </button>
              </>
            )}

            {hiddenCountInFilter > 0 && (
              <button
                type="button"
                onClick={showAllHiddenInFilter}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs font-bold text-[#92400E] hover:bg-amber-100 transition-colors whitespace-nowrap"
                title="Restore all hidden/asked questions back into the active rotation"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                Show {hiddenCountInFilter} Hidden
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowQuestionList((v) => !v)}
              aria-expanded={showQuestionList}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                showQuestionList
                  ? "bg-[#1E293B] text-white border-[#1E293B]"
                  : "bg-white text-[#1E293B] border-slate-300 hover:bg-slate-50"
              }`}
            >
              <List className="w-4 h-4 shrink-0" />
              {showQuestionList ? "Hide Question List" : "Show Question List"}
            </button>

            <button
              type="button"
              disabled={generatingMore}
              onClick={onGenerateMore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-600/30 bg-emerald-50 text-xs sm:text-sm font-bold text-emerald-950 hover:bg-emerald-100 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {generatingMore ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-700 shrink-0" />
              ) : (
                <Plus className="w-4 h-4 text-emerald-700 shrink-0" />
              )}
              {generatingMore ? "Generating..." : "Add Fresh Qs"}
            </button>
          </div>
        </div>
      )}

      {/* Compact one-tap upgrade banner for older saved lessons lacking a dedicated clean Show-Me card */}
      {!isFullScreen && !hasCleanShowMe && isActiveShowMe && onGenerateCleanShowMe && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <p className="text-xs sm:text-sm font-medium text-amber-950">
            Showing a verified topic question (teacher Show-Me notes stay inside{" "}
            <strong>Lesson Notes</strong>). Want a dedicated Show-Me exit card for this lesson?
          </p>
          <button
            type="button"
            disabled={generatingShowMe}
            onClick={async () => {
              await onGenerateCleanShowMe();
              setMixFilter("today");
              setActiveQuestionId(`sq-showme-${groupId}-${day.toLowerCase()}`);
              setRevealAnswer(false);
              setShowHint(false);
              setShowWorking(false);
              setStrokes([]);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F766E] text-white text-xs sm:text-sm font-bold hover:bg-[#0D5F59] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {generatingShowMe ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
            )}
            {generatingShowMe ? "Generating..." : "Generate Clean Show-Me"}
          </button>
        </div>
      )}

      {/* Collapsible Jump-To Question List (Defaults Closed; Hidden in Full Screen) */}
      {!isFullScreen && showQuestionList && (
        <section
          aria-label="Question list"
          className="bg-white border-2 border-sky-200 rounded-3xl p-4 sm:p-5 shadow-md space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div className="space-y-0.5">
              <div className="font-display text-base font-extrabold text-[#1E293B]">
                Jump to Any Question ({visibleItems.length} active
                {hiddenCountInFilter > 0 ? ` · ${hiddenCountInFilter} hidden` : ""})
              </div>
              <p className="text-xs text-slate-600">
                Tap a question to display it on the board, or toggle Hide / Show to mark asked questions without deleting them.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPeekListAnswers((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-extrabold transition-colors whitespace-nowrap ${
                  peekListAnswers
                    ? "bg-amber-50 border-amber-300 text-[#92400E]"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {peekListAnswers ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                {peekListAnswers ? "Hide List Answers" : "Peek List Answers"}
              </button>

              <button
                type="button"
                onClick={() => setShowQuestionList(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-xs font-extrabold text-[#1E293B] hover:bg-slate-200 transition-colors whitespace-nowrap"
              >
                Hide List
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
            {allFilteredItems.map((item, idx) => {
              const isHidden = hiddenIds.has(item.question.id);
              const isCurrent = activeItem?.question.id === item.question.id;
              return (
                <div
                  key={item.question.id}
                  className={`rounded-2xl border-2 p-3.5 flex items-start justify-between gap-3 transition-all ${
                    isCurrent
                      ? "bg-sky-50/90 border-sky-500 shadow-xs"
                      : isHidden
                      ? "bg-slate-50 border-slate-200 opacity-70"
                      : "bg-[#FFFBEB]/60 border-amber-200/80 hover:border-sky-300 hover:bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQuestionId(item.question.id);
                      setRevealAnswer(false);
                      setShowHint(false);
                      setShowWorking(false);
                      if (autoClearOnNext) setStrokes([]);
                      setShowQuestionList(false);
                    }}
                    className="flex-1 text-left min-w-0 space-y-1.5"
                  >
                    <div className="flex items-start gap-2">
                      <span className="font-mono text-xs font-extrabold text-slate-500 tabular-nums mt-0.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span
                        className={`text-sm font-bold leading-snug ${
                          isHidden
                            ? "text-slate-500 line-through decoration-slate-400"
                            : "text-[#1E293B]"
                        }`}
                      >
                        {formatMathUnits(item.cleanPrompt)}
                      </span>
                    </div>

                    <div className="pl-5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-slate-500">
                      <span
                        className={
                          item.origin === "today"
                            ? "text-[#0F766E] font-bold"
                            : "text-[#B45309] font-bold"
                        }
                      >
                        {item.sectionLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700">{item.verifiedTopicTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{MODALITY_LABELS[item.modality]}</span>
                      {resolvedShowMeId === item.question.id && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#C2410C] font-extrabold">
                            Show-Me Check
                          </span>
                        </>
                      )}
                      {isCurrent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-700 font-extrabold">On Stage</span>
                        </>
                      )}
                    </div>

                    {peekListAnswers && (
                      <div className="pl-5 text-xs font-mono font-extrabold text-emerald-800">
                        Ans: {formatMathUnits(item.question.answer)}
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleHideQuestion(item.question.id)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-colors shrink-0 whitespace-nowrap ${
                      isHidden
                        ? "bg-white border-emerald-400 text-emerald-800 hover:bg-emerald-50"
                        : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]"
                    }`}
                    title={
                      isHidden
                        ? "Show this question again in the active sequence"
                        : "Hide this question (mark as asked/done)"
                    }
                  >
                    {isHidden ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        Show
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        Hide
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Dedicated Promethean-Board Stage (Expands to Full-Viewport Whiteboard Mode when isFullScreen = true) */}
      {activeItem ? (
        <section
          ref={stageRootRef}
          aria-label="Active classroom question"
          className={
            isFullScreen
              ? "fixed inset-0 z-50 bg-white flex flex-col justify-between overflow-hidden"
              : "bg-white border border-slate-200 rounded-2xl p-5 sm:p-8"
          }
        >
          {/* FULL-SCREEN MINIMAL FLOATING TOP BAR */}
          {isFullScreen && (
            <div className="relative z-30 px-5 sm:px-8 py-3 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-bold text-slate-600">
                <span className="font-mono font-extrabold text-[#1E293B] tabular-nums">
                  {activeVisibleIdx >= 0
                    ? `Question ${activeVisibleIdx + 1} of ${visibleItems.length}`
                    : "Hidden Question"}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span
                  className={
                    activeItem.origin === "today"
                      ? "text-[#0F766E] font-extrabold"
                      : "text-[#B45309] font-extrabold"
                  }
                >
                  {activeItem.sectionLabel}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-[#1E293B] font-extrabold">
                  {activeItem.verifiedTopicTag}
                </span>
                {isActiveShowMe && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#F97316] text-white text-xs font-extrabold whitespace-nowrap">
                    <Target className="w-3.5 h-3.5" />
                    03 · Show-Me Check
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWriteMode((v) => !v)}
                  aria-pressed={writeMode}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
                    writeMode
                      ? "bg-[#0F766E] text-white border-[#0F766E] shadow-xs"
                      : "bg-white text-[#1E293B] border-teal-300 hover:bg-teal-50"
                  }`}
                >
                  <PenTool className="w-4 h-4" />
                  {writeMode ? "Writing On" : "Write on Board"}
                </button>

                <button
                  type="button"
                  onClick={toggleFullScreen}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E293B] text-white text-xs sm:text-sm font-extrabold hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Minimize2 className="w-4 h-4" />
                  Exit Full Screen
                </button>
              </div>
            </div>
          )}

          {/* MAIN WORKSPACE WRAPPER */}
          <div
            className={
              isFullScreen
                ? "relative flex-1 overflow-hidden whiteboard-grid"
                : "max-w-4xl mx-auto space-y-6"
            }
          >
            {/* Full-Screen Transparent Drawing Overlay (covers ENTIRE visible whiteboard area) */}
            {isFullScreen && (
              <WhiteboardInkOverlay
                active={writeMode}
                strokes={strokes}
                penColor={penColor}
                isEraser={isEraser}
                onAddStroke={handleAddStroke}
              />
            )}

            <div
              className={
                isFullScreen
                  ? "h-full w-full overflow-y-auto flex flex-col px-6 sm:px-14 py-8"
                  : "space-y-6"
              }
            >
              {/* Normal-mode Metadata Row + Quick Hide Question Toggle */}
              {!isFullScreen && (
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-bold text-slate-600">
                    <span className="font-mono font-extrabold text-[#1E293B] tabular-nums">
                      {activeVisibleIdx >= 0
                        ? `Question ${activeVisibleIdx + 1} of ${visibleItems.length}`
                        : "Hidden Question Preview"}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span
                      className={
                        activeItem.origin === "today"
                          ? "text-[#0F766E] font-extrabold"
                          : "text-[#B45309] font-extrabold"
                      }
                    >
                      {activeItem.sectionLabel}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-[#1E293B] font-extrabold">
                      {activeItem.verifiedTopicTag}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {MODALITY_LABELS[activeItem.modality]}
                    </span>
                    {isActiveShowMe && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#F97316] text-white text-xs font-extrabold whitespace-nowrap">
                        <Target className="w-3.5 h-3.5" />
                        03 · Whiteboard Show-Me Check
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleHideQuestion(activeItem.question.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold transition-colors whitespace-nowrap ${
                      isActiveHidden
                        ? "bg-emerald-50 border-emerald-400 text-emerald-900 hover:bg-emerald-100"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#1E293B]"
                    }`}
                    title={
                      isActiveHidden
                        ? "Restore this question to active rotation"
                        : "Hide this question (marks it asked without deleting)"
                    }
                  >
                    {isActiveHidden ? (
                      <>
                        <Eye className="w-4 h-4 text-emerald-700" />
                        Show Question
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-4 h-4" />
                        Hide Question
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Floating Compact Pen Toolbar when Write on Board is Active */}
              {writeMode && (
                <div
                  className={
                    isFullScreen
                      ? "fixed top-[68px] left-1/2 -translate-x-1/2 z-40 max-w-[96vw]"
                      : "flex justify-center"
                  }
                >
                  <WhiteboardPenBar
                    penColor={penColor}
                    isEraser={isEraser}
                    canUndo={strokes.length > 0}
                    hasInk={strokes.length > 0}
                    autoClearOnNext={autoClearOnNext}
                    compact={isFullScreen}
                    onSelectColor={(hex) => {
                      setPenColor(hex);
                      setIsEraser(false);
                    }}
                    onToggleEraser={() => setIsEraser((e) => !e)}
                    onUndo={handleUndoStroke}
                    onClearInk={handleClearInk}
                    onToggleAutoClear={() => setAutoClearOnNext((v) => !v)}
                    onStopWriting={() => setWriteMode(false)}
                  />
                </div>
              )}

              {/* Centred Multi-Modal Question Stage (+ Normal-Mode Transparent Drawing Canvas) */}
              <div
                className={
                  isFullScreen
                    ? "relative my-auto w-full max-w-4xl mx-auto px-4 sm:px-10 py-6 flex flex-col items-center justify-center text-center space-y-6 select-none"
                    : `relative bg-[#F8FAFC]/60 border rounded-2xl px-6 sm:px-10 py-8 sm:py-11 flex flex-col items-center justify-center text-center space-y-7 min-h-[340px] sm:min-h-[400px] select-none transition-colors ${
                        writeMode
                          ? "border-teal-500 ring-2 ring-teal-200/70 bg-white"
                          : "border-slate-200"
                      }`
                }
              >
              {/* Normal-Mode Transparent Drawing Overlay over the centred stage */}
              {!isFullScreen && (
                <WhiteboardInkOverlay
                  active={writeMode}
                  strokes={strokes}
                  penColor={penColor}
                  isEraser={isEraser}
                  onAddStroke={handleAddStroke}
                />
              )}

              {/* Diagram / Visual Area (Focal Point: ~75–85% stage width) */}
              {activeItem.visual && (
                <div className="w-full sm:w-[88%] lg:w-[82%] mx-auto flex justify-center">
                  <SpiralQuestionVisualCard
                    visual={activeItem.visual}
                    featured
                    revealAnswer={revealAnswer}
                  />
                </div>
              )}

              {/* High-Contrast Centred Question Prompt (Scaled cleanly beneath diagrams so visual stays focal) */}
              <p
                className={`font-display ${
                  activeItem.visual ? "font-bold" : "font-extrabold"
                } text-[#1E293B] leading-snug text-balance max-w-3xl ${
                  activeItem.visual
                    ? isFullScreen
                      ? "text-2xl sm:text-3xl lg:text-[34px]"
                      : "text-xl sm:text-2xl lg:text-[26px]"
                    : isFullScreen
                    ? "text-4xl sm:text-5xl lg:text-[52px]"
                    : "text-3xl sm:text-4xl lg:text-[42px]"
                }`}
              >
                {formatMathUnits(activeItem.cleanPrompt)}
              </p>

              {/* Optional Tap-to-Reveal Strategy Hint (Hidden by default) */}
              {showHint && activeItem.hint && (
                <div className="relative z-30 inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm sm:text-base font-semibold max-w-2xl">
                  <Lightbulb className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>{formatMathUnits(activeItem.hint)}</span>
                </div>
              )}

              {/* Revealed Answer Badge + Distinct Collapsible "Show Working" Trigger */}
              {revealAnswer && (
                <div className="relative z-30 flex flex-wrap items-center justify-center gap-3">
                  <div className="inline-flex flex-wrap items-center justify-center gap-3 px-7 py-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-display text-2xl sm:text-3xl font-extrabold shadow-sm">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
                    <span className="text-emerald-800">Answer:</span>
                    <span className="text-[#1E293B]">
                      {formatMathUnits(activeItem.question.answer)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowWorking((v) => !v)}
                    aria-expanded={showWorking}
                    className={`inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl border-2 text-sm sm:text-base font-display font-extrabold shadow-sm transition-all whitespace-nowrap ${
                      showWorking
                        ? "bg-[#1E293B] border-[#1E293B] text-white hover:bg-slate-800"
                        : "bg-sky-50 border-sky-400 text-[#0F766E] hover:bg-sky-100"
                    }`}
                  >
                    <Calculator className="w-5 h-5" />
                    {showWorking ? "Hide Working" : "Show Working"}
                  </button>
                </div>
              )}

              {/* Collapsible Structured Step-by-Step Visual Working Panel (Off by Default) */}
              {revealAnswer && showWorking && visualWorkingPlan && (
                <VisualWorkingPanel
                  plan={visualWorkingPlan}
                  questionId={activeItem.question.id}
                />
              )}
            </div>

            {/* Normal-Mode Large Touch-Friendly Board Controls Right Below Question */}
            {!isFullScreen && (
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                {/* Navigation Pair: Prev & Next */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={visibleItems.length <= 1}
                    onClick={() => stepQuestion(-1)}
                    className="inline-flex items-center justify-center gap-2 min-w-[128px] px-6 py-4 rounded-2xl bg-white border-2 border-sky-300 text-base sm:text-lg font-display font-extrabold text-[#1E293B] hover:bg-sky-50 active:scale-[0.99] disabled:opacity-45 shadow-sm transition-all whitespace-nowrap"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Prev
                  </button>

                  <button
                    type="button"
                    disabled={visibleItems.length <= 1}
                    onClick={() => stepQuestion(1)}
                    className="inline-flex items-center justify-center gap-2 min-w-[128px] px-6 py-4 rounded-2xl bg-white border-2 border-sky-300 text-base sm:text-lg font-display font-extrabold text-[#1E293B] hover:bg-sky-50 active:scale-[0.99] disabled:opacity-45 shadow-sm transition-all whitespace-nowrap"
                  >
                    Next
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Right Controls: Compact Show/Hide Hint + Reveal Answer */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {activeItem.hint && (
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      aria-pressed={showHint}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-xl border text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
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
                    onClick={handleToggleRevealAnswer}
                    className={`inline-flex items-center justify-center gap-2.5 min-w-[220px] px-7 py-4 rounded-2xl border-2 text-base sm:text-lg font-display font-extrabold shadow-md active:scale-[0.99] transition-all whitespace-nowrap ${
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
            )}
            </div>
          </div>

          {/* FULL-SCREEN MINIMAL FLOATING BOTTOM DOCK */}
          {isFullScreen && (
            <div className="relative z-30 px-5 sm:px-8 py-3.5 bg-[#F8FAFC] border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={visibleItems.length <= 1}
                  onClick={() => stepQuestion(-1)}
                  className="inline-flex items-center justify-center gap-1.5 min-w-[116px] px-5 py-3 rounded-2xl bg-white border-2 border-sky-300 text-base font-display font-extrabold text-[#1E293B] hover:bg-sky-50 disabled:opacity-45 shadow-xs transition-all whitespace-nowrap"
                >
                  <ChevronLeft className="w-5 h-5" />
                  Prev
                </button>

                <button
                  type="button"
                  disabled={visibleItems.length <= 1}
                  onClick={() => stepQuestion(1)}
                  className="inline-flex items-center justify-center gap-1.5 min-w-[116px] px-5 py-3 rounded-2xl bg-white border-2 border-sky-300 text-base font-display font-extrabold text-[#1E293B] hover:bg-sky-50 disabled:opacity-45 shadow-xs transition-all whitespace-nowrap"
                >
                  Next
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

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
                  onClick={handleToggleShowWorking}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border-2 text-sm sm:text-base font-display font-extrabold shadow-xs transition-all whitespace-nowrap ${
                    showWorking && revealAnswer
                      ? "bg-[#1E293B] border-[#1E293B] text-white hover:bg-slate-800"
                      : "bg-sky-50 border-sky-400 text-[#0F766E] hover:bg-sky-100"
                  }`}
                >
                  <Calculator className="w-5 h-5" />
                  {showWorking && revealAnswer
                    ? "Hide Visual Working"
                    : "Show Visual Working"}
                </button>

                <button
                  type="button"
                  onClick={handleToggleRevealAnswer}
                  className={`inline-flex items-center justify-center gap-2 min-w-[190px] px-6 py-3 rounded-2xl border-2 text-sm sm:text-base font-display font-extrabold shadow-sm transition-all whitespace-nowrap ${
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
          )}
        </section>
      ) : (
        /* Empty / All-Hidden Recovery State */
        <section className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-100 text-[#B45309]">
            <Calculator className="w-7 h-7" />
          </div>
          <h3 className="font-display text-2xl font-extrabold text-[#1E293B]">
            {hiddenCountInFilter > 0
              ? "All questions in this view are marked hidden"
              : "No questions in this filter yet"}
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {hiddenCountInFilter > 0
              ? "Nothing has been deleted. Restore all hidden questions or switch filters to keep practising."
              : "Generate fresh questions or switch to Mixed to view the full spiral pool."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {hiddenCountInFilter > 0 && (
              <button
                type="button"
                onClick={showAllHiddenInFilter}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#1E293B] text-white text-sm font-extrabold hover:bg-slate-800 shadow-sm"
              >
                <RotateCcw className="w-4 h-4" />
                Show All {hiddenCountInFilter} Questions
              </button>
            )}
            <button
              type="button"
              onClick={onGenerateMore}
              disabled={generatingMore}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-extrabold hover:bg-emerald-700 disabled:opacity-60 shadow-sm"
            >
              {generatingMore ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Generate Fresh Questions
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
