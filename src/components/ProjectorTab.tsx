import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Eye,
  EyeOff,
  Hash,
  Layers,
  PenTool,
  RotateCcw,
  Ruler,
  Shapes,
  Sparkles,
  SplitSquareHorizontal,
  Target,
  Users,
} from "lucide-react";
import {
  CCEA_STRANDS,
  LessonVisualConfig,
  ManipulativeTool,
  NIStrand,
  ProjectedQuestionSet,
  SCHEDULE_DAYS,
  SessionLogEntry,
  SupportGroup,
  TOOLS_BY_STRAND,
  TOOL_LABELS,
  TOOL_SHORT_LABELS,
  TOOL_STRAND_MAP,
  Weekday,
} from "../types";
import { getDefaultScheduledDay, getLessonForDay } from "../utils/analytics";
import {
  extractHandsOnSumExamples,
  resolveHandsOnPlan,
  resolveShowMeQuestion,
  resolveWarmUpItems,
} from "../utils/lessonSessionFlow";
import { formatMathUnits, getShortTopicTag } from "../utils/questionEnhancer";
import { resolveDayQuestionBank } from "../utils/topicQuestionBanks";
import ClassroomToolsMenu from "./ClassroomToolsMenu";
import InteractiveWarmUpStage from "./InteractiveWarmUpStage";
import LessonNotesDrawer from "./LessonNotesDrawer";
import LessonQuestionsPage from "./LessonQuestionsPage";
import { InteractiveDataVisualizerTool } from "./projector/HandlingDataTools";
import {
  Base10MatTool,
  FractionVisualizerTool,
  HundredSquareTool,
  PartWholeNumberLineTool,
  TenFramesTool,
} from "./projector/Manipulatives";
import {
  AnalogueDigitalClockTool,
  InteractiveRulerTool,
  JugAndScalesTool,
  UkMoneyTool,
} from "./projector/MeasuresTools";
import {
  AngleComparerTool,
  CoordinateCompassTool,
  ShapeExplorerTool,
  SymmetryMirrorGridTool,
} from "./projector/ShapeSpaceTools";
import WhiteboardPad from "./projector/WhiteboardPad";

export type LessonSubView = "visual" | "questions";

interface ProjectorTabProps {
  groups: SupportGroup[];
  sessionLogs: SessionLogEntry[];
  selectedGroupId: string | null;
  selectedDay: Weekday;
  activeTool: ManipulativeTool;
  activeVisualConfig?: LessonVisualConfig;
  activeSubView: LessonSubView;
  projectedQuestions: ProjectedQuestionSet | null;
  generatingQuestionsKey: string | null;
  generatingWarmUpsKey: string | null;
  onSelectGroup: (groupId: string) => void;
  onSelectDay: (day: Weekday) => void;
  onSelectTool: (tool: ManipulativeTool, config?: LessonVisualConfig) => void;
  onChangeSubView: (view: LessonSubView) => void;
  onUpdateProjectedQuestions: (next: ProjectedQuestionSet | null) => void;
  onGenerateMoreQuestions: (groupId: string, day: Weekday) => Promise<void>;
  onGenerateWarmUps: (
    groupId: string,
    day: Weekday,
    mode: "replace" | "append"
  ) => Promise<number>;
}

type LessonStep = "warmup" | "handson" | "showme";
type WhiteboardMode = "off" | "split" | "full";

const STRAND_ICONS: Record<NIStrand, React.ComponentType<{ className?: string }>> = {
  Number: Hash,
  Measures: Ruler,
  "Shape & Space": Shapes,
  "Handling Data": BarChart3,
};

const STRAND_ACCENT_TEXT: Record<NIStrand, string> = {
  Number: "text-[#B45309]",
  Measures: "text-[#0F766E]",
  "Shape & Space": "text-[#C2410C]",
  "Handling Data": "text-[#6D28D9]",
};

function getCompactCardTopic(title: string, fallbackTag: string): string {
  const clean = title.trim();
  if (!clean) return fallbackTag;
  if (clean.length <= 34) return clean;
  // Prefer the core phrase before "&" or "(" if it keeps it clear
  const beforeParen = clean.split("(")[0].trim();
  if (beforeParen.length <= 34) return beforeParen;
  return `${beforeParen.slice(0, 32).trim()}…`;
}

export default function ProjectorTab({
  groups,
  sessionLogs,
  selectedGroupId,
  selectedDay,
  activeTool,
  activeVisualConfig,
  activeSubView,
  generatingQuestionsKey,
  generatingWarmUpsKey,
  onSelectGroup,
  onSelectDay,
  onSelectTool,
  onChangeSubView,
  onGenerateMoreQuestions,
  onGenerateWarmUps,
}: ProjectorTabProps) {
  const activeGroup =
    groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null;

  const scheduledDays: Weekday[] = activeGroup
    ? SCHEDULE_DAYS[activeGroup.schedule]
    : ["Mon"];

  const effectiveDay: Weekday = scheduledDays.includes(selectedDay)
    ? selectedDay
    : scheduledDays[0];

  const sessionNumber = Math.max(1, scheduledDays.indexOf(effectiveDay) + 1);

  useEffect(() => {
    if (activeGroup && !SCHEDULE_DAYS[activeGroup.schedule].includes(selectedDay)) {
      const nextDay = getDefaultScheduledDay(activeGroup.schedule);
      const nextLesson = getLessonForDay(activeGroup, nextDay);
      onSelectDay(nextDay);
      onSelectTool(nextLesson.recommendedTool, nextLesson.visualConfig);
    }
  }, [activeGroup?.id, activeGroup?.schedule]);

  const activeDayLesson = useMemo(() => {
    if (!activeGroup) return null;
    return getLessonForDay(activeGroup, effectiveDay);
  }, [activeGroup, effectiveDay]);

  const activeQuestionBank = useMemo(() => {
    if (!activeGroup || !activeDayLesson) return null;
    const dayIdx = Math.max(0, scheduledDays.indexOf(effectiveDay));
    const groupLogs = sessionLogs.filter((l) => l.groupId === activeGroup.id);
    return resolveDayQuestionBank(activeGroup, activeDayLesson, groupLogs, dayIdx);
  }, [activeGroup, activeDayLesson, scheduledDays, effectiveDay, sessionLogs]);

  const activeStrand: NIStrand = TOOL_STRAND_MAP[activeTool] ?? "Number";

  const resolvedVisualConfig: LessonVisualConfig | undefined = useMemo(() => {
    if (activeVisualConfig) return activeVisualConfig;
    if (activeDayLesson && activeDayLesson.recommendedTool === activeTool) {
      return activeDayLesson.visualConfig;
    }
    return undefined;
  }, [activeVisualConfig, activeDayLesson, activeTool]);

  // Default to Warm-Up on launch so lessons open straight into mental retrieval
  const [lessonStep, setLessonStep] = useState<LessonStep>(
    activeSubView === "questions" ? "showme" : "warmup"
  );
  const [showWeekStrip, setShowWeekStrip] = useState<boolean>(true);
  const [showHandsOnBanner, setShowHandsOnBanner] = useState<boolean>(true);
  const [whiteboardMode, setWhiteboardMode] = useState<WhiteboardMode>("off");
  const [showLessonNotes, setShowLessonNotes] = useState<boolean>(false);
  const [visualMenuOpen, setVisualMenuOpen] = useState<boolean>(false);
  const [launchShowMeRequest, setLaunchShowMeRequest] = useState<{
    token: number;
    fullScreen?: boolean;
  } | null>(null);

  const visualMenuRef = useRef<HTMLDivElement | null>(null);

  // Close Switch Visual pull-down on outside click or Escape
  useEffect(() => {
    if (!visualMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (
        visualMenuRef.current &&
        !visualMenuRef.current.contains(e.target as Node)
      ) {
        setVisualMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setVisualMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [visualMenuOpen]);

  const warmUpItems = useMemo(() => {
    if (!activeGroup || !activeDayLesson) return [];
    return resolveWarmUpItems(activeGroup, activeDayLesson);
  }, [activeGroup, activeDayLesson]);

  const handsOnPlan = useMemo(() => {
    if (!activeDayLesson) return null;
    return resolveHandsOnPlan(activeDayLesson);
  }, [activeDayLesson]);

  const handsOnSumExamples = useMemo(() => {
    if (!activeDayLesson) return [];
    return extractHandsOnSumExamples(activeDayLesson.handsOnActivity);
  }, [activeDayLesson]);

  const showMeResolution = useMemo(() => {
    if (!activeGroup || !activeDayLesson) {
      return { question: null, hasCleanStructuredShowMe: false };
    }
    return resolveShowMeQuestion(activeGroup, activeDayLesson, activeQuestionBank);
  }, [activeGroup, activeDayLesson, activeQuestionBank]);

  function launchWarmUp() {
    setShowLessonNotes(false);
    setVisualMenuOpen(false);
    setLaunchShowMeRequest(null);
    setLessonStep("warmup");
    onChangeSubView("visual");
  }

  function launchHandsOn() {
    setShowLessonNotes(false);
    setVisualMenuOpen(false);
    setLaunchShowMeRequest(null);
    setLessonStep("handson");
    setShowHandsOnBanner(true);
    if (whiteboardMode === "full") setWhiteboardMode("off");
    onChangeSubView("visual");
    if (activeDayLesson) {
      onSelectTool(activeDayLesson.recommendedTool, activeDayLesson.visualConfig);
    }
  }

  function launchShowMe(openFullScreen = false) {
    setShowLessonNotes(false);
    setVisualMenuOpen(false);
    setLessonStep("showme");
    onChangeSubView("questions");
    setLaunchShowMeRequest({ token: Date.now(), fullScreen: openFullScreen });
  }

  function handleNextStep() {
    if (activeSubView === "visual" && lessonStep === "warmup") {
      launchHandsOn();
    } else if (activeSubView === "visual") {
      launchShowMe(false);
    }
  }

  function handleGroupSwitch(groupId: string) {
    setLaunchShowMeRequest(null);
    setVisualMenuOpen(false);
    setLessonStep("warmup");
    setShowHandsOnBanner(true);
    onChangeSubView("visual");
    onSelectGroup(groupId);
    const nextGroup = groups.find((g) => g.id === groupId);
    if (nextGroup) {
      const nextDays = SCHEDULE_DAYS[nextGroup.schedule];
      const nextDay = nextDays.includes(effectiveDay)
        ? effectiveDay
        : getDefaultScheduledDay(nextGroup.schedule);
      const nextLesson = getLessonForDay(nextGroup, nextDay);
      onSelectDay(nextDay);
      onSelectTool(nextLesson.recommendedTool, nextLesson.visualConfig);
    }
  }

  function handleDaySwitch(day: Weekday) {
    setLaunchShowMeRequest(null);
    setVisualMenuOpen(false);
    setLessonStep("warmup");
    setShowHandsOnBanner(true);
    onChangeSubView("visual");
    onSelectDay(day);
    if (activeGroup) {
      const lesson = getLessonForDay(activeGroup, day);
      onSelectTool(lesson.recommendedTool, lesson.visualConfig);
    }
  }

  const totalBankCount = activeQuestionBank
    ? activeQuestionBank.warmupRetrieval.length +
      activeQuestionBank.coreFocus.length +
      activeQuestionBank.stretchReasoning.length
    : 0;

  const isShowingLessonTool =
    activeDayLesson !== null && activeDayLesson.recommendedTool === activeTool;

  const isGeneratingMore =
    activeGroup !== null &&
    generatingQuestionsKey === `${activeGroup.id}:${effectiveDay}`;

  const isGeneratingWarmUps =
    activeGroup !== null &&
    generatingWarmUpsKey === `${activeGroup.id}:${effectiveDay}`;

  const shortTopicTag = activeDayLesson
    ? getShortTopicTag(activeDayLesson)
    : activeStrand;

  const isWarmUpView = activeSubView === "visual" && lessonStep === "warmup";
  const isHandsOnView = activeSubView === "visual" && lessonStep !== "warmup";
  const isQuestionsView = activeSubView === "questions";

  return (
    <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 p-4 sm:p-5 lg:p-6 text-[#1E293B] min-w-0 max-w-full">
      <div className="space-y-4 min-w-0 max-w-full">
        {/* 1. PROMINENT CLASS SELECTOR & COLLAPSIBLE MINI WEEKLY PLANNER STRIP */}
        <section
          aria-label="Class selector and weekly lesson strip"
          className="bg-white border border-slate-200 rounded-xl px-4 py-3 space-y-3 min-w-0 max-w-full"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0 flex-1">
              <label
                htmlFor="lessons-group-select"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap"
              >
                <Users className="w-4 h-4 text-[#0F766E] shrink-0" />
                Class
              </label>

              {groups.length > 0 && (
                <select
                  id="lessons-group-select"
                  value={activeGroup?.id ?? ""}
                  onChange={(e) => handleGroupSwitch(e.target.value)}
                  className="min-w-[210px] max-w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-[#F8FAFC] font-display font-extrabold text-sm sm:text-base text-[#1E293B] hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E] focus:bg-white transition-colors"
                  aria-label="Select support group"
                >
                  {groups.map((g) => (
                    <option
                      key={g.id}
                      value={g.id}
                      className="bg-white text-[#1E293B]"
                    >
                      {g.name} · {g.timeSlot}
                    </option>
                  ))}
                </select>
              )}

              {activeGroup && !showWeekStrip && (
                <span className="text-xs font-bold text-slate-500 whitespace-nowrap hidden sm:inline">
                  {effectiveDay} · Session {sessionNumber} of {scheduledDays.length}
                </span>
              )}
            </div>

            {activeGroup && (
              <button
                type="button"
                onClick={() => setShowWeekStrip((open) => !open)}
                aria-expanded={showWeekStrip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
              >
                <CalendarDays className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                {showWeekStrip ? "Hide Week" : "Change Lesson"}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    showWeekStrip ? "rotate-180" : ""
                  }`}
                />
              </button>
            )}
          </div>

          {/* Mini Weekly Planner Strip (Clickable compact day cards) */}
          {activeGroup && showWeekStrip && (
            <div
              className={`grid gap-2 pt-2.5 border-t border-slate-100 ${
                scheduledDays.length === 2
                  ? "grid-cols-1 sm:grid-cols-2"
                  : "grid-cols-1 sm:grid-cols-3"
              }`}
              role="group"
              aria-label="This week's scheduled lessons"
            >
              {scheduledDays.map((day, idx) => {
                const dayLesson = getLessonForDay(activeGroup, day);
                const dayTag = getShortTopicTag(dayLesson);
                const active = day === effectiveDay;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDaySwitch(day)}
                    aria-pressed={active}
                    className={`group text-left rounded-xl border px-3.5 py-2.5 transition-all min-w-0 ${
                      active
                        ? "bg-[#1E293B] border-[#1E293B] text-white"
                        : "bg-[#F8FAFC] border-slate-200 text-[#1E293B] hover:bg-slate-100/90 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span
                        className={
                          active ? "text-teal-300" : "text-[#0F766E]"
                        }
                      >
                        {day} · Session {idx + 1}
                      </span>
                      <span
                        className={`truncate ${
                          active ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {dayTag.includes("·")
                          ? dayTag.split("·")[1].trim()
                          : dayTag}
                      </span>
                    </div>
                    <div
                      className={`mt-0.5 font-display text-xs sm:text-sm font-extrabold truncate ${
                        active ? "text-white" : "text-[#1E293B]"
                      }`}
                      title={dayLesson.title}
                    >
                      {formatMathUnits(
                        getCompactCardTopic(dayLesson.title, dayTag)
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. ONE SLIM STICKY TEACHING BAR (Title + Accurate Topic Tag + Visual | Questions | Lesson Notes | Tools) */}
        <div className="sticky top-2 z-20 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-4 py-2.5 shadow-xs min-w-0 max-w-full">
          <div className="flex flex-wrap items-center justify-between gap-2.5 min-w-0">
            {/* Left: Active Lesson Title & Unboxed Topic Metadata */}
            <div className="min-w-[200px] flex-1">
              {activeGroup && activeDayLesson ? (
                <>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold">
                    <span className="text-[#0F766E] whitespace-nowrap">
                      {effectiveDay} · Session {sessionNumber}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-600 whitespace-nowrap">
                      {shortTopicTag}
                    </span>
                  </div>
                  <h1
                    className="font-display text-base sm:text-lg font-extrabold text-[#1E293B] truncate leading-tight"
                    title={activeDayLesson.title}
                  >
                    {formatMathUnits(activeDayLesson.title)}
                  </h1>
                </>
              ) : (
                <h1 className="font-display text-lg font-extrabold text-[#1E293B]">
                  Lessons Whiteboard
                </h1>
              )}
            </div>

            {/* Right: Sub-Tabs (Visual | Questions | Lesson Notes | Tools) */}
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <div
                className="flex flex-wrap items-center gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-xl max-w-full"
                role="tablist"
                aria-label="Lesson workspace sub-views"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isHandsOnView}
                  onClick={() => {
                    setLessonStep("handson");
                    onChangeSubView("visual");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    isHandsOnView
                      ? "bg-[#1E293B] text-white"
                      : "text-[#1E293B] hover:bg-white"
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  Visual
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={isQuestionsView}
                  onClick={() => {
                    setLessonStep("showme");
                    onChangeSubView("questions");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    isQuestionsView
                      ? "bg-[#1E293B] text-white"
                      : "text-[#1E293B] hover:bg-white"
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  Questions
                  {totalBankCount > 0 && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isQuestionsView ? "text-teal-300" : "text-slate-500"
                      }`}
                    >
                      ({totalBankCount})
                    </span>
                  )}
                </button>

                {activeGroup && activeDayLesson && (
                  <button
                    type="button"
                    aria-expanded={showLessonNotes}
                    onClick={() => setShowLessonNotes((open) => !open)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                      showLessonNotes
                        ? "bg-[#0F766E] text-white"
                        : "text-[#0F766E] hover:bg-white"
                    }`}
                  >
                    <ClipboardList className="w-4 h-4 shrink-0" />
                    Lesson Notes
                  </button>
                )}
              </div>

              <ClassroomToolsMenu
                activeGroup={activeGroup}
                sessionLogs={sessionLogs}
                effectiveDay={effectiveDay}
              />
            </div>
          </div>
        </div>

        {/* 3. LINEAR 3-PART SESSION FLOW + VISUAL CONTROLS BAR (No Timer · Compact Switch Visual Pull-Down) */}
        <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 min-w-0 max-w-full">
          {/* Linear Progression: Warm-Up → Hands-On → Show-Me + Next → */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={launchWarmUp}
              aria-current={isWarmUpView ? "step" : undefined}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                isWarmUpView
                  ? "bg-[#F59E0B] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              Warm-Up
            </button>

            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />

            <button
              type="button"
              onClick={launchHandsOn}
              aria-current={isHandsOnView ? "step" : undefined}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                isHandsOnView
                  ? "bg-[#0F766E] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]"
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              Hands-On
            </button>

            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />

            <button
              type="button"
              onClick={() => launchShowMe(false)}
              aria-current={isQuestionsView ? "step" : undefined}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                isQuestionsView
                  ? "bg-[#EA580C] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#1E293B]"
              }`}
            >
              <Target className="w-3.5 h-3.5 shrink-0" />
              Show-Me
            </button>

            {!isQuestionsView && (
              <button
                type="button"
                onClick={handleNextStep}
                className="ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-bold text-[#1E293B] hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>

          {/* Right Controls (when in Visual / Hands-On): Switch Visual ▾ · Return to [Day] Visual · Whiteboard Segmented Toggle */}
          {isHandsOnView && (
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {/* Compact Switch Visual Pull-Down Menu grouped by CCEA Strand */}
              <div className="relative" ref={visualMenuRef}>
                <button
                  type="button"
                  onClick={() => setVisualMenuOpen((o) => !o)}
                  aria-expanded={visualMenuOpen}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                    visualMenuOpen
                      ? "bg-[#1E293B] text-white border-[#1E293B]"
                      : "bg-[#F8FAFC] text-[#1E293B] border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  Switch Visual
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      visualMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {visualMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-80 sm:w-96 max-h-[70vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl p-3 z-40 space-y-3 text-left"
                  >
                    <div className="flex items-center justify-between px-1 pb-1.5 border-b border-slate-100">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        CCEA Interactive Visuals
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {TOOL_SHORT_LABELS[activeTool]}
                      </span>
                    </div>

                    {CCEA_STRANDS.map((strand) => {
                      const StrandIcon = STRAND_ICONS[strand];
                      return (
                        <div key={strand} className="space-y-1">
                          <div
                            className={`px-2 py-0.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${STRAND_ACCENT_TEXT[strand]}`}
                          >
                            <StrandIcon className="w-3.5 h-3.5 shrink-0" />
                            {strand}
                          </div>
                          <div className="grid grid-cols-1 gap-0.5">
                            {TOOLS_BY_STRAND[strand].map((toolId) => {
                              const isSelected = activeTool === toolId;
                              const isLessonDefault =
                                activeDayLesson?.recommendedTool === toolId;
                              return (
                                <button
                                  key={toolId}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    const cfg = isLessonDefault
                                      ? activeDayLesson?.visualConfig
                                      : undefined;
                                    onSelectTool(toolId, cfg);
                                    if (whiteboardMode === "full") {
                                      setWhiteboardMode("off");
                                    }
                                    setVisualMenuOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors text-left ${
                                    isSelected
                                      ? "bg-[#1E293B] text-white"
                                      : "text-[#1E293B] hover:bg-slate-100"
                                  }`}
                                >
                                  <span className="truncate">
                                    {TOOL_LABELS[toolId]}
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 shrink-0">
                                    {isLessonDefault && (
                                      <span
                                        className={`text-[10px] font-extrabold uppercase tracking-wide ${
                                          isSelected
                                            ? "text-teal-300"
                                            : "text-[#0F766E]"
                                        }`}
                                      >
                                        {effectiveDay} Default
                                      </span>
                                    )}
                                    {isSelected && (
                                      <Check className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Only show Return to [Day] Visual when switched away from default */}
              {activeDayLesson && !isShowingLessonTool && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectTool(
                      activeDayLesson.recommendedTool,
                      activeDayLesson.visualConfig
                    );
                    if (whiteboardMode === "full") setWhiteboardMode("off");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-xs font-extrabold text-[#92400E] hover:bg-amber-100 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  Return to {effectiveDay} Visual
                </button>
              )}

              {/* Prominent Segmented Toggle: Visual Full | Split Whiteboard | Full Whiteboard */}
              <div
                className="inline-flex items-center gap-0.5 p-1 bg-[#F8FAFC] border border-slate-200 rounded-xl"
                role="group"
                aria-label="Whiteboard layout mode"
              >
                <button
                  type="button"
                  onClick={() => setWhiteboardMode("off")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    whiteboardMode === "off"
                      ? "bg-[#1E293B] text-white"
                      : "text-slate-700 hover:bg-white"
                  }`}
                >
                  Visual Full
                </button>
                <button
                  type="button"
                  onClick={() => setWhiteboardMode("split")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    whiteboardMode === "split"
                      ? "bg-[#1E293B] text-white"
                      : "text-slate-700 hover:bg-white"
                  }`}
                >
                  <SplitSquareHorizontal className="w-3.5 h-3.5 shrink-0" />
                  Split Whiteboard
                </button>
                <button
                  type="button"
                  onClick={() => setWhiteboardMode("full")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    whiteboardMode === "full"
                      ? "bg-[#1E293B] text-white"
                      : "text-slate-700 hover:bg-white"
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5 shrink-0" />
                  Full Whiteboard
                </button>
              </div>
            </div>
          )}
        </div>

        {/* SUB-VIEW 1A: GUIDED STEP 01 — INTERACTIVE PUPIL-FACING WARM-UP CAROUSEL */}
        {isWarmUpView && activeGroup && activeDayLesson && (
          <InteractiveWarmUpStage
            sessionKey={`${activeGroup.id}:${effectiveDay}`}
            topicTag={shortTopicTag}
            items={warmUpItems}
            generatingWarmUps={isGeneratingWarmUps}
            onGenerateWarmUps={(mode) =>
              onGenerateWarmUps(activeGroup.id, effectiveDay, mode)
            }
            onContinueToHandsOn={launchHandsOn}
          />
        )}

        {/* SUB-VIEW 1B: GUIDED STEP 02 — FULL-WIDTH INTERACTIVE VISUAL & WHITEBOARD STAGE */}
        {isHandsOnView && (
          <div className="space-y-4">
            {/* Pupil-Clean Hands-On Activity Strip with Reversible Hide / Show Toggle */}
            {handsOnPlan && activeDayLesson && (
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm">
                    <span className="font-extrabold text-[#0F766E] whitespace-nowrap">
                      02 · Hands-On Activity
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-bold text-slate-600">
                      {TOOL_LABELS[activeDayLesson.recommendedTool]}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHandsOnBanner((v) => !v)}
                      aria-expanded={showHandsOnBanner}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-[#1E293B] transition-colors whitespace-nowrap"
                    >
                      {showHandsOnBanner ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          Show
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => launchShowMe(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EA580C] text-white text-xs font-bold hover:bg-[#C2410C] transition-colors whitespace-nowrap"
                    >
                      Next: Show-Me
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {showHandsOnBanner && handsOnPlan.instructions && (
                  <p className="text-xs sm:text-sm font-medium text-[#1E293B] leading-relaxed">
                    {formatMathUnits(handsOnPlan.instructions)}
                  </p>
                )}
              </div>
            )}

            {/* Full-Width Interactive Visual / Whiteboard Stage */}
            {whiteboardMode === "full" ? (
              <WhiteboardPad />
            ) : (
              <div
                className={
                  whiteboardMode === "split"
                    ? "grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
                    : "w-full"
                }
              >
                <div
                  className={
                    whiteboardMode === "split"
                      ? "lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5"
                      : "bg-white border border-slate-200 rounded-2xl p-5 sm:p-6"
                  }
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-extrabold ${STRAND_ACCENT_TEXT[activeStrand]}`}
                      >
                        CCEA {activeStrand} Visualiser
                      </div>
                      <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1E293B]">
                        {TOOL_LABELS[activeTool]}
                      </h2>
                    </div>

                    {isShowingLessonTool && resolvedVisualConfig?.caption && (
                      <div className="text-xs sm:text-sm font-semibold text-slate-600 max-w-xl">
                        {formatMathUnits(resolvedVisualConfig.caption)}
                      </div>
                    )}
                  </div>

                  {/* NUMBER STRAND */}
                  {activeTool === "hundred-square" && (
                    <HundredSquareTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "ten-frames" && (
                    <TenFramesTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "base-10" && (
                    <Base10MatTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "part-whole-number-line" && (
                    <PartWholeNumberLineTool
                      config={resolvedVisualConfig}
                      examples={isShowingLessonTool ? handsOnSumExamples : undefined}
                    />
                  )}
                  {activeTool === "fraction-visual" && (
                    <FractionVisualizerTool config={resolvedVisualConfig} />
                  )}

                  {/* MEASURES STRAND */}
                  {activeTool === "ruler" && (
                    <InteractiveRulerTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "jug-scales" && (
                    <JugAndScalesTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "clock" && (
                    <AnalogueDigitalClockTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "uk-money" && (
                    <UkMoneyTool config={resolvedVisualConfig} />
                  )}

                  {/* SHAPE & SPACE STRAND */}
                  {activeTool === "shape-explorer" && (
                    <ShapeExplorerTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "symmetry-grid" && (
                    <SymmetryMirrorGridTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "angle-comparer" && (
                    <AngleComparerTool config={resolvedVisualConfig} />
                  )}
                  {activeTool === "coord-compass" && (
                    <CoordinateCompassTool config={resolvedVisualConfig} />
                  )}

                  {/* HANDLING DATA STRAND */}
                  {activeTool === "data-visualizer" && (
                    <InteractiveDataVisualizerTool config={resolvedVisualConfig} />
                  )}
                </div>

                {whiteboardMode === "split" && (
                  <div className="lg:col-span-5 flex flex-col">
                    <WhiteboardPad compact />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* SUB-VIEW 2: GUIDED STEP 03 — DEDICATED FULL-SCREEN QUESTIONS & SHOW-ME PAGE */}
        {isQuestionsView && activeGroup && activeQuestionBank && (
          <LessonQuestionsPage
            groupId={activeGroup.id}
            day={effectiveDay}
            bank={activeQuestionBank}
            generatingMore={isGeneratingMore}
            onGenerateMore={() =>
              onGenerateMoreQuestions(activeGroup.id, effectiveDay)
            }
            showMeQuestion={showMeResolution.question}
            hasCleanShowMe={showMeResolution.hasCleanStructuredShowMe}
            generatingShowMe={isGeneratingWarmUps}
            onGenerateCleanShowMe={() =>
              onGenerateWarmUps(activeGroup.id, effectiveDay, "replace")
            }
            pupilNames={activeGroup.pupils.map((p) => p.name)}
            launchShowMeRequest={launchShowMeRequest}
          />
        )}
      </div>

      {/* Collapsible Slide-Over Lesson Notes Drawer (Defaults Closed on Launch) */}
      {activeGroup && activeDayLesson && (
        <LessonNotesDrawer
          open={showLessonNotes}
          onClose={() => setShowLessonNotes(false)}
          groupName={activeGroup.name}
          day={effectiveDay}
          sessionNumber={sessionNumber}
          totalSessions={scheduledDays.length}
          lesson={activeDayLesson}
          onLaunchWarmUp={launchWarmUp}
          onLaunchHandsOn={launchHandsOn}
          onLaunchShowMe={() => launchShowMe(true)}
        />
      )}
    </div>
  );
}
