import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Loader2,
  MonitorPlay,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  ProjectedQuestionSet,
  SpiralQuestion,
  SpiralQuestionBank,
  SpiralQuestionSection,
  WEEKDAY_FULL_LABELS,
  Weekday,
} from "../types";

interface SpiralQuestionBankPanelProps {
  groupId: string;
  day: Weekday;
  lessonTitle: string;
  bank: SpiralQuestionBank;
  generatingMore: boolean;
  onGenerateMore: () => Promise<void>;
  onSendToProjector: (payload: ProjectedQuestionSet) => void;
}

type SectionFilter = "all" | SpiralQuestionSection;

const SECTION_META: Array<{
  key: SpiralQuestionSection;
  title: string;
  shortTitle: string;
  subtitle: string;
  badgeClasses: string;
  headerBg: string;
}> = [
  {
    key: "warmupRetrieval",
    title: "Warm-Up / Prior Topic Retrieval",
    shortTitle: "Prior Retrieval",
    subtitle: "Draws from earlier topics & Teacher Logs to lock in retention",
    badgeClasses: "bg-amber-50 text-amber-900 border-amber-200",
    headerBg: "bg-amber-50/50 border-amber-200/70",
  },
  {
    key: "coreFocus",
    title: "Core Lesson Focus",
    shortTitle: "Core Focus",
    subtitle: "Directly practises today's CCEA NI Curriculum objective",
    badgeClasses: "bg-emerald-50 text-emerald-900 border-emerald-200",
    headerBg: "bg-emerald-50/60 border-emerald-200/80",
  },
  {
    key: "stretchReasoning",
    title: "Stretch & Reasoning",
    shortTitle: "Stretch & Reasoning",
    subtitle: "Applied word problems & mathematical reasoning (£/p, metric units)",
    badgeClasses: "bg-teal-50 text-teal-900 border-teal-200",
    headerBg: "bg-teal-50/50 border-teal-200/70",
  },
];

export default function SpiralQuestionBankPanel({
  groupId,
  day,
  lessonTitle,
  bank,
  generatingMore,
  onGenerateMore,
  onSendToProjector,
}: SpiralQuestionBankPanelProps) {
  const [showAnswers, setShowAnswers] = useState(false);
  const [filter, setFilter] = useState<SectionFilter>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const allQuestions = useMemo(
    () => [
      ...bank.warmupRetrieval,
      ...bank.coreFocus,
      ...bank.stretchReasoning,
    ],
    [bank]
  );

  const totalCount = allQuestions.length;

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function projectSingleQuestion(q: SpiralQuestion, sectionTitle: string) {
    onSendToProjector({
      groupId,
      day,
      title: lessonTitle,
      sectionLabel: sectionTitle,
      questions: [q],
      activeIndex: 0,
    });
  }

  function projectSectionSet(sectionKey: SpiralQuestionSection, sectionTitle: string) {
    const list = bank[sectionKey];
    if (list.length === 0) return;
    onSendToProjector({
      groupId,
      day,
      title: lessonTitle,
      sectionLabel: `${sectionTitle} (${list.length} questions)`,
      questions: list,
      activeIndex: 0,
    });
  }

  function projectSelectedMiniSet() {
    const chosen = allQuestions.filter((q) => selectedIds.includes(q.id));
    if (chosen.length === 0) return;
    onSendToProjector({
      groupId,
      day,
      title: lessonTitle,
      sectionLabel: `Custom Mini-Set (${chosen.length} selected)`,
      questions: chosen,
      activeIndex: 0,
    });
    setSelectedIds([]);
  }

  const visibleSections = SECTION_META.filter(
    (s) => filter === "all" || filter === s.key
  );

  return (
    <section className="bg-white border border-emerald-200/80 rounded-xl overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-6 py-4 bg-emerald-50/70 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-800" />
            <h4 className="text-base font-bold text-emerald-950">
              Spiral Question Bank — {WEEKDAY_FULL_LABELS[day]} ({totalCount} questions)
            </h4>
            <span className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[11px] font-semibold text-emerald-800">
              {bank.generatedByAI ? "AI Spiral Bank" : "Starter NI Bank"}
            </span>
          </div>
          <p className="text-xs text-emerald-900/80 mt-0.5">
            Prior topic retrieval, core lesson fluency &amp; stretch reasoning ready for whiteboards or projection
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={projectSelectedMiniSet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-teal-300 text-xs font-bold hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              Project Mini-Set ({selectedIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAnswers((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              showAnswers
                ? "bg-emerald-800 text-white border-emerald-800"
                : "bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-50"
            }`}
          >
            {showAnswers ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
            {showAnswers ? "Hide Answers" : "Show Answers"}
          </button>

          <button
            type="button"
            disabled={generatingMore}
            onClick={onGenerateMore}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {generatingMore ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            {generatingMore ? "Generating..." : "Generate More Questions"}
          </button>
        </div>
      </div>

      {/* Section Filter Tabs */}
      <div className="px-6 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              filter === "all"
                ? "bg-emerald-800 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
            }`}
          >
            All Sections ({totalCount})
          </button>
          {SECTION_META.map((sec) => {
            const count = bank[sec.key].length;
            const active = filter === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => setFilter(sec.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  active
                    ? "bg-emerald-800 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
                }`}
              >
                {sec.shortTitle} ({count})
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-slate-500">
          Tick checkboxes to build a custom mini-set, or send any single question straight to the board
        </span>
      </div>

      {/* Question Sections */}
      <div className="p-6 space-y-6">
        {visibleSections.map((sec) => {
          const items = bank[sec.key];
          return (
            <div
              key={sec.key}
              className="border border-slate-200 rounded-xl overflow-hidden"
            >
              <div
                className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${sec.headerBg}`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h5 className="text-sm font-bold text-slate-900">
                      {sec.title}
                    </h5>
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-bold tabular-nums ${sec.badgeClasses}`}
                    >
                      {items.length} Qs
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{sec.subtitle}</p>
                </div>

                <button
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => projectSectionSet(sec.key, sec.title)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-teal-300 text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <MonitorPlay className="w-3.5 h-3.5" />
                  Send Set to Projector
                </button>
              </div>

              <div className="divide-y divide-slate-100 bg-white">
                {items.map((q, idx) => {
                  const isChecked = selectedIds.includes(q.id);
                  return (
                    <div
                      key={q.id}
                      className={`px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                        isChecked ? "bg-emerald-50/50" : "hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => toggleSelect(q.id)}
                          aria-label={`Select question ${idx + 1} for mini-set`}
                          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            isChecked
                              ? "bg-emerald-700 border-emerald-700 text-white"
                              : "bg-white border-slate-300 hover:border-emerald-600"
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5" />}
                        </button>

                        <span className="font-mono text-xs font-bold text-slate-400 tabular-nums mt-0.5 w-5 shrink-0">
                          {idx + 1}.
                        </span>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-sm font-medium text-slate-900 leading-snug">
                            {q.prompt}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {q.topicTag && (
                              <span className="inline-block text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                {q.topicTag}
                              </span>
                            )}
                            {showAnswers && (
                              <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                Ans: {q.answer}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => projectSingleQuestion(q, sec.title)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-900 hover:text-teal-300 hover:border-slate-900 transition-colors whitespace-nowrap shrink-0"
                        title="Send this question to Projector / Whiteboard"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Send to Projector</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
            Click &ldquo;Generate More Questions&rdquo; anytime to append fresh non-duplicate questions with Gemini.
          </span>
        </div>
      </div>
    </section>
  );
}
