import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  List,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { SpiralQuestionBank, Weekday } from "../types";
import {
  EnrichedLessonQuestion,
  buildEnrichedQuestionList,
} from "../utils/questionEnhancer";
import SpiralQuestionVisualCard from "./SpiralQuestionVisualCard";

export type QuestionMixFilter = "mixed" | "today" | "prior";

interface LessonQuestionsPageProps {
  groupId: string;
  day: Weekday;
  bank: SpiralQuestionBank;
  generatingMore: boolean;
  onGenerateMore: () => Promise<void>;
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
}: LessonQuestionsPageProps) {
  const sessionKey = `${groupId}:${day}`;

  const [mixFilter, setMixFilter] = useState<QuestionMixFilter>("mixed");
  const [showQuestionList, setShowQuestionList] = useState<boolean>(false);
  const [peekListAnswers, setPeekListAnswers] = useState<boolean>(false);
  const [revealAnswer, setRevealAnswer] = useState<boolean>(false);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);

  // Store hidden (asked/done) question IDs per group+day so nothing is ever permanently deleted
  const [hiddenBySession, setHiddenBySession] = useState<Record<string, string[]>>({});

  const hiddenIds = useMemo(
    () => new Set(hiddenBySession[sessionKey] ?? []),
    [hiddenBySession, sessionKey]
  );

  // Full list for active filter
  const allFilteredItems = useMemo(
    () => buildEnrichedQuestionList(bank, mixFilter),
    [bank, mixFilter]
  );

  // Counts for the mix selector
  const counts = useMemo(
    () => ({
      mixed:
        bank.warmupRetrieval.length +
        bank.coreFocus.length +
        bank.stretchReasoning.length,
      today: bank.coreFocus.length + bank.stretchReasoning.length,
      prior: bank.warmupRetrieval.length,
    }),
    [bank]
  );

  // Visible (non-hidden) questions in current filter
  const visibleItems = useMemo(
    () => allFilteredItems.filter((item) => !hiddenIds.has(item.question.id)),
    [allFilteredItems, hiddenIds]
  );

  const hiddenCountInFilter = allFilteredItems.length - visibleItems.length;

  // Resolve active item: if activeQuestionId is explicitly selected (even if hidden via Jump List), show it; otherwise first visible item
  const activeItem: EnrichedLessonQuestion | null = useMemo(() => {
    if (allFilteredItems.length === 0) return null;
    if (activeQuestionId) {
      const exact = allFilteredItems.find(
        (item) => item.question.id === activeQuestionId
      );
      if (exact && !hiddenIds.has(exact.question.id)) {
        return exact;
      }
      // If teacher intentionally jumped to a hidden question from the list, allow viewing it
      if (exact && showQuestionList) {
        return exact;
      }
    }
    return visibleItems[0] ?? null;
  }, [allFilteredItems, visibleItems, activeQuestionId, hiddenIds, showQuestionList]);

  // Reset answer reveal whenever active question, filter, or session changes
  useEffect(() => {
    setRevealAnswer(false);
  }, [activeItem?.question.id, mixFilter, sessionKey]);

  // Reset active question ID when switching group/day
  useEffect(() => {
    setActiveQuestionId(null);
    setRevealAnswer(false);
  }, [sessionKey]);

  // Index within visible items for clean "Question X of Y" display
  const activeVisibleIdx = activeItem
    ? visibleItems.findIndex((i) => i.question.id === activeItem.question.id)
    : -1;

  function stepQuestion(delta: number) {
    if (visibleItems.length === 0) return;
    setRevealAnswer(false);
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

    // If hiding the currently displayed question, advance smoothly to the next remaining visible question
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
    }
  }

  function showAllHiddenInFilter() {
    const filterIds = new Set(allFilteredItems.map((i) => i.question.id));
    setHiddenBySession((prev) => ({
      ...prev,
      [sessionKey]: (prev[sessionKey] ?? []).filter((id) => !filterIds.has(id)),
    }));
  }

  // Keyboard shortcuts (Left / Right arrow to step questions) when not typing in an input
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
      if (event.key === "ArrowRight") {
        stepQuestion(1);
      } else if (event.key === "ArrowLeft") {
        stepQuestion(-1);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visibleItems, activeVisibleIdx]);

  const isActiveHidden = activeItem ? hiddenIds.has(activeItem.question.id) : false;

  return (
    <div className="space-y-5">
      {/* Top Questions Control Strip: Mix Selector + Show/Hide Question List + Generate More */}
      <div className="bg-[#FFFBEB]/95 border-2 border-amber-200/90 rounded-3xl px-4 sm:px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        {/* Quick Mix / Filter Selector: Mixed | Today's Topic | Prior Topics */}
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border-2 border-amber-200/90 rounded-2xl"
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
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
                  active
                    ? "bg-[#1E293B] text-white shadow-sm"
                    : "text-[#1E293B] hover:bg-amber-50"
                }`}
              >
                {opt.label}{" "}
                <span
                  className={`ml-1 font-mono text-xs tabular-nums ${
                    active ? "text-teal-300" : "text-slate-500"
                  }`}
                >
                  ({counts[opt.id]})
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Controls: Hidden Count Restore + Show/Hide Question List + Generate More */}
        <div className="flex flex-wrap items-center gap-2">
          {hiddenCountInFilter > 0 && (
            <button
              type="button"
              onClick={showAllHiddenInFilter}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border-2 border-amber-300 bg-amber-50 text-xs font-extrabold text-[#92400E] hover:bg-amber-100 transition-colors whitespace-nowrap"
              title="Restore all hidden/asked questions back into the active rotation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Show {hiddenCountInFilter} Hidden
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowQuestionList((v) => !v)}
            aria-expanded={showQuestionList}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
              showQuestionList
                ? "bg-[#0F766E] text-white border-[#0F766E] shadow-sm"
                : "bg-white text-[#1E293B] border-sky-200 hover:bg-sky-50"
            }`}
          >
            <List className="w-4 h-4" />
            {showQuestionList ? "Hide Question List" : "Show Question List"}
          </button>

          <button
            type="button"
            disabled={generatingMore}
            onClick={onGenerateMore}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-emerald-600/30 bg-emerald-50 text-xs sm:text-sm font-extrabold text-emerald-950 hover:bg-emerald-100 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {generatingMore ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
            ) : (
              <Plus className="w-4 h-4 text-emerald-700" />
            )}
            {generatingMore ? "Generating..." : "Add Fresh Qs"}
          </button>
        </div>
      </div>

      {/* Collapsible Jump-To Question List (Defaults Closed; Reversible Hide/Show per Question) */}
      {showQuestionList && (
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
                        {item.question.prompt}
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
                      {isCurrent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-700 font-extrabold">On Stage</span>
                        </>
                      )}
                    </div>

                    {peekListAnswers && (
                      <div className="pl-5 text-xs font-mono font-extrabold text-emerald-800">
                        Ans: {item.question.answer}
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

      {/* Dedicated Full-Screen Centred Promethean-Board Stage */}
      {activeItem ? (
        <section
          aria-label="Active classroom question"
          className="bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-5 sm:p-8 lg:p-10 shadow-md"
        >
          <div className="max-w-4xl mx-auto space-y-7">
            {/* Clean Unboxed Metadata Row + Reversible Hide/Show Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-amber-200/80">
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

            {/* Centred Multi-Modal Question Canvas */}
            <div className="bg-white border-2 border-amber-200/90 rounded-3xl px-6 sm:px-10 py-8 sm:py-12 shadow-xs flex flex-col items-center justify-center text-center space-y-7 min-h-[320px] sm:min-h-[380px]">
              {/* Diagram / Visual Area (for Visual & Hybrid questions) */}
              {activeItem.visual && (
                <div className="w-full flex justify-center">
                  <SpiralQuestionVisualCard visual={activeItem.visual} />
                </div>
              )}

              {/* High-Contrast Centred Question Prompt */}
              <p
                className={`font-display font-extrabold text-[#1E293B] leading-snug text-balance max-w-3xl ${
                  activeItem.visual
                    ? "text-2xl sm:text-3xl lg:text-[34px]"
                    : "text-3xl sm:text-4xl lg:text-[42px]"
                }`}
              >
                {activeItem.question.prompt}
              </p>

              {/* Revealed Answer Box */}
              {revealAnswer && (
                <div className="inline-flex flex-wrap items-center justify-center gap-3 px-7 py-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-display text-2xl sm:text-3xl font-extrabold shadow-sm">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
                  <span className="text-emerald-800">Answer:</span>
                  <span className="text-[#1E293B]">{activeItem.question.answer}</span>
                </div>
              )}
            </div>

            {/* Large Touch-Friendly Board Controls Right Below Question */}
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

              {/* Visually Distinct Reveal / Hide Answer Action (separated so it isn't tapped by mistake) */}
              <button
                type="button"
                onClick={() => setRevealAnswer((v) => !v)}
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
        </section>
      ) : (
        /* Empty / All-Hidden Recovery State */
        <section className="bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-10 text-center space-y-4 shadow-sm">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-100 text-[#B45309]">
            <Sparkles className="w-7 h-7" />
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
