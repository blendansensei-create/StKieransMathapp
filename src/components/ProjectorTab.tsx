import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Hash,
  Loader2,
  Pause,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  Shapes,
  Sparkles,
  SplitSquareHorizontal,
  Timer,
  X,
} from "lucide-react";
import {
  CCEA_STRANDS,
  LessonVisualConfig,
  ManipulativeTool,
  NIStrand,
  ProjectedQuestionSet,
  SCHEDULE_DAYS,
  SessionLogEntry,
  SpiralQuestion,
  SpiralQuestionSection,
  SupportGroup,
  TOOLS_BY_STRAND,
  TOOL_LABELS,
  TOOL_SHORT_LABELS,
  TOOL_STRAND_MAP,
  WEEKDAY_FULL_LABELS,
  Weekday,
} from "../types";
import {
  buildStarterQuestionBank,
  formatVisualPreviewLabel,
  getDefaultScheduledDay,
  getLessonForDay,
} from "../utils/analytics";
import SchoolBadge from "./SchoolBadge";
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

interface ProjectorTabProps {
  groups: SupportGroup[];
  sessionLogs: SessionLogEntry[];
  selectedGroupId: string | null;
  selectedDay: Weekday;
  activeTool: ManipulativeTool;
  activeVisualConfig?: LessonVisualConfig;
  projectedQuestions: ProjectedQuestionSet | null;
  generatingQuestionsKey: string | null;
  onSelectGroup: (groupId: string) => void;
  onSelectDay: (day: Weekday) => void;
  onSelectTool: (tool: ManipulativeTool, config?: LessonVisualConfig) => void;
  onUpdateProjectedQuestions: (next: ProjectedQuestionSet | null) => void;
  onGenerateMoreQuestions: (groupId: string, day: Weekday) => Promise<void>;
}

type TimerStage = {
  id: "warmup" | "handson" | "showme";
  label: string;
  seconds: number;
};

const TIMER_STAGES: TimerStage[] = [
  { id: "warmup", label: "5m Warm-Up", seconds: 5 * 60 },
  { id: "handson", label: "15m Hands-On", seconds: 15 * 60 },
  { id: "showme", label: "5m Show-Me", seconds: 5 * 60 },
];

type WhiteboardMode = "off" | "split" | "full";

const STRAND_ICONS: Record<NIStrand, React.ComponentType<{ className?: string }>> = {
  Number: Hash,
  Measures: Ruler,
  "Shape & Space": Shapes,
  "Handling Data": BarChart3,
};

function formatMMSS(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type BankFilter = "all" | SpiralQuestionSection;

const BANK_SECTION_META: Array<{
  key: SpiralQuestionSection;
  label: string;
  shortLabel: string;
  accentText: string;
}> = [
  {
    key: "warmupRetrieval",
    label: "Prior Topic Retrieval",
    shortLabel: "Prior Retrieval",
    accentText: "text-amber-300",
  },
  {
    key: "coreFocus",
    label: "Core Lesson Focus",
    shortLabel: "Core Focus",
    accentText: "text-teal-300",
  },
  {
    key: "stretchReasoning",
    label: "Stretch & Reasoning",
    shortLabel: "Stretch",
    accentText: "text-emerald-300",
  },
];

export default function ProjectorTab({
  groups,
  sessionLogs,
  selectedGroupId,
  selectedDay,
  activeTool,
  activeVisualConfig,
  projectedQuestions,
  generatingQuestionsKey,
  onSelectGroup,
  onSelectDay,
  onSelectTool,
  onUpdateProjectedQuestions,
  onGenerateMoreQuestions,
}: ProjectorTabProps) {
  const activeGroup =
    groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null;

  const scheduledDays: Weekday[] = activeGroup
    ? SCHEDULE_DAYS[activeGroup.schedule]
    : ["Mon"];

  const effectiveDay: Weekday = scheduledDays.includes(selectedDay)
    ? selectedDay
    : scheduledDays[0];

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
    if (activeDayLesson.questionBank) return activeDayLesson.questionBank;
    const dayIdx = Math.max(0, scheduledDays.indexOf(effectiveDay));
    const groupLogs = sessionLogs.filter((l) => l.groupId === activeGroup.id);
    return buildStarterQuestionBank(activeGroup, activeDayLesson, groupLogs, dayIdx);
  }, [activeGroup, activeDayLesson, scheduledDays, effectiveDay, sessionLogs]);

  const activeStrand: NIStrand = TOOL_STRAND_MAP[activeTool] ?? "Number";

  // Resolve visual config: explicit prop if matching active tool, or activeDayLesson.visualConfig if on lesson's tool
  const resolvedVisualConfig: LessonVisualConfig | undefined = useMemo(() => {
    if (activeVisualConfig) return activeVisualConfig;
    if (activeDayLesson && activeDayLesson.recommendedTool === activeTool) {
      return activeDayLesson.visualConfig;
    }
    return undefined;
  }, [activeVisualConfig, activeDayLesson, activeTool]);

  const [whiteboardMode, setWhiteboardMode] = useState<WhiteboardMode>("off");
  const [showLessonDrawer, setShowLessonDrawer] = useState<boolean>(false);
  const [showQuestionBank, setShowQuestionBank] = useState<boolean>(true);
  const [bankFilter, setBankFilter] = useState<BankFilter>("all");
  const [peekBankAnswers, setPeekBankAnswers] = useState<boolean>(false);
  const [revealProjectedAnswer, setRevealProjectedAnswer] = useState<boolean>(false);

  // Reset answer reveal when question changes
  useEffect(() => {
    setRevealProjectedAnswer(false);
  }, [projectedQuestions?.activeIndex, projectedQuestions?.questions.length]);

  // Countdown Timer state
  const [stageId, setStageId] = useState<TimerStage["id"]>("warmup");
  const [secondsLeft, setSecondsLeft] = useState<number>(5 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const currentStage =
    TIMER_STAGES.find((s) => s.id === stageId) ?? TIMER_STAGES[0];

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  function selectStage(stage: TimerStage) {
    setStageId(stage.id);
    setSecondsLeft(stage.seconds);
    setTimerRunning(false);
  }

  function handleGroupSwitch(groupId: string) {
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
    onSelectDay(day);
    if (activeGroup) {
      const lesson = getLessonForDay(activeGroup, day);
      onSelectTool(lesson.recommendedTool, lesson.visualConfig);
    }
  }

  function handleStrandSelect(strand: NIStrand) {
    if (whiteboardMode === "full") setWhiteboardMode("off");
    // If clicking the current lesson's strand, jump straight to that lesson's pre-loaded tool & config
    if (
      activeDayLesson &&
      TOOL_STRAND_MAP[activeDayLesson.recommendedTool] === strand
    ) {
      onSelectTool(activeDayLesson.recommendedTool, activeDayLesson.visualConfig);
      return;
    }
    const firstInStrand = TOOLS_BY_STRAND[strand][0];
    onSelectTool(firstInStrand, undefined);
  }

  const flattenedBankQuestions: Array<{
    q: SpiralQuestion;
    sectionLabel: string;
  }> = useMemo(() => {
    if (!activeQuestionBank) return [];
    const list: Array<{ q: SpiralQuestion; sectionLabel: string }> = [];
    for (const sec of BANK_SECTION_META) {
      if (bankFilter !== "all" && bankFilter !== sec.key) continue;
      for (const q of activeQuestionBank[sec.key]) {
        list.push({ q, sectionLabel: sec.label });
      }
    }
    return list;
  }, [activeQuestionBank, bankFilter]);

  const totalBankCount = activeQuestionBank
    ? activeQuestionBank.warmupRetrieval.length +
      activeQuestionBank.coreFocus.length +
      activeQuestionBank.stretchReasoning.length
    : 0;

  function projectBankQuestionAt(indexInFiltered: number) {
    if (!activeGroup || !activeDayLesson || flattenedBankQuestions.length === 0) return;
    const safeIdx =
      ((indexInFiltered % flattenedBankQuestions.length) +
        flattenedBankQuestions.length) %
      flattenedBankQuestions.length;
    const sectionHeading =
      bankFilter === "all"
        ? `Spiral Question Bank (${WEEKDAY_FULL_LABELS[effectiveDay]})`
        : BANK_SECTION_META.find((s) => s.key === bankFilter)?.label ??
          "Spiral Question Bank";

    onUpdateProjectedQuestions({
      groupId: activeGroup.id,
      day: effectiveDay,
      title: activeDayLesson.title,
      sectionLabel: sectionHeading,
      questions: flattenedBankQuestions.map((item) => item.q),
      activeIndex: safeIdx,
    });
  }

  function stepProjectedQuestion(delta: number) {
    if (!projectedQuestions || projectedQuestions.questions.length === 0) {
      if (flattenedBankQuestions.length > 0) {
        projectBankQuestionAt(delta >= 0 ? 0 : flattenedBankQuestions.length - 1);
      }
      return;
    }
    const total = projectedQuestions.questions.length;
    if (total <= 1) return;
    const nextIdx = (projectedQuestions.activeIndex + delta + total) % total;
    onUpdateProjectedQuestions({
      ...projectedQuestions,
      activeIndex: nextIdx,
    });
  }

  const timerPct = Math.round(
    ((currentStage.seconds - secondsLeft) / currentStage.seconds) * 100
  );

  const currentProjectedQ =
    projectedQuestions?.questions[projectedQuestions.activeIndex] ?? null;

  const isShowingLessonTool =
    activeDayLesson !== null && activeDayLesson.recommendedTool === activeTool;

  const isGeneratingMore =
    activeGroup !== null &&
    generatingQuestionsKey === `${activeGroup.id}:${effectiveDay}`;

  return (
    <div className="space-y-5">
      {/* Deep Slate / Charcoal Control Strip with High-Contrast Teal Highlights */}
      <div className="bg-slate-900 text-white border-2 border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* School Badge + Group Selector + Scheduled Day Selector + Lesson Plan Peek */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-700">
              <div className="rounded-full bg-white p-0.5 shrink-0">
                <SchoolBadge className="w-10 h-10 shrink-0" />
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="font-display text-sm font-extrabold text-white">
                  St Kieran&apos;s Primary School
                </div>
                <div className="text-[11px] font-bold text-teal-300">
                  4-Strand Classroom Projector Board
                </div>
              </div>
            </div>

            {groups.length > 0 && (
              <select
                value={activeGroup?.id ?? ""}
                onChange={(e) => handleGroupSwitch(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 font-display font-bold text-sm sm:text-base text-white focus:outline-none focus:ring-2 focus:ring-teal-400"
                aria-label="Select support group"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id} className="bg-slate-900 text-white">
                    {g.name} ({g.timeSlot})
                  </option>
                ))}
              </select>
            )}

            {/* Specific Scheduled Session Day Selector */}
            {activeGroup && (
              <div
                className="flex items-center gap-1 p-1 bg-slate-800 border border-slate-700 rounded-xl"
                role="group"
                aria-label="Select scheduled session day"
              >
                {scheduledDays.map((day) => {
                  const active = day === effectiveDay;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleDaySwitch(day)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        active
                          ? "bg-teal-400 text-slate-950 shadow-xs"
                          : "text-slate-300 hover:bg-slate-700 hover:text-white"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            )}

            {activeGroup && activeDayLesson && (
              <>
                <button
                  type="button"
                  onClick={() => setShowLessonDrawer((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-teal-500/40 bg-slate-800 text-xs font-bold text-teal-200 hover:bg-slate-700 whitespace-nowrap"
                >
                  {showLessonDrawer ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                  {showLessonDrawer
                    ? `Hide ${effectiveDay} Plan`
                    : `Show 3-Part Lesson Plan (${effectiveDay})`}
                </button>

                <button
                  type="button"
                  onClick={() => setShowQuestionBank((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                    showQuestionBank
                      ? "bg-teal-400 text-slate-950 border-teal-300"
                      : "bg-slate-800 text-teal-200 border-teal-500/40 hover:bg-slate-700"
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  Spiral Questions ({totalBankCount})
                </button>
              </>
            )}
          </div>

          {/* High-Contrast Classroom Countdown Timer */}
          <div className="flex flex-wrap items-center gap-2.5 bg-slate-800 border border-slate-700 rounded-2xl px-3.5 py-2">
            <div className="flex items-center gap-1">
              {TIMER_STAGES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => selectStage(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    stageId === st.id
                      ? "bg-teal-400 text-slate-950"
                      : "text-slate-300 hover:bg-slate-700 hover:text-white"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-700">
              <Timer className="w-4 h-4 text-teal-400" />
              <span
                className={`font-mono text-2xl font-extrabold tabular-nums ${
                  secondsLeft === 0
                    ? "text-amber-300"
                    : secondsLeft <= 30
                    ? "text-rose-400"
                    : "text-white"
                }`}
              >
                {formatMMSS(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="w-9 h-9 rounded-xl bg-teal-400 text-slate-950 flex items-center justify-center hover:bg-teal-300"
                aria-label={timerRunning ? "Pause timer" : "Start timer"}
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(currentStage.seconds);
                }}
                className="w-9 h-9 rounded-xl border border-slate-600 bg-slate-900 text-slate-200 flex items-center justify-center hover:bg-slate-700"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Slim Visual Timer Progress Bar */}
        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            style={{ width: `${timerPct}%` }}
            className="h-full bg-teal-400 transition-all duration-500"
          />
        </div>

        {/* Collapsible 3-Part Lesson Plan Drawer for Selected Day */}
        {showLessonDrawer && activeGroup && activeDayLesson && (
          <div className="pt-3 border-t border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-teal-300">
                  {WEEKDAY_FULL_LABELS[effectiveDay]} Session · {activeDayLesson.targetStrand} ·{" "}
                  {activeDayLesson.status}
                </span>
                <h3 className="font-display text-lg font-bold text-white">
                  {activeDayLesson.title}
                </h3>
              </div>
              <p className="text-xs text-amber-100 bg-amber-950/70 border border-amber-500/40 rounded-lg px-3 py-1.5 max-w-xl">
                <strong className="text-amber-300">Focus:</strong> {activeDayLesson.focusReminder}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-800 border border-slate-700">
                <div className="text-xs font-bold text-teal-300 mb-1">
                  1. Warm-Up (5 mins)
                </div>
                <p className="text-slate-100 leading-relaxed">
                  {activeDayLesson.warmUp}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-800 border border-slate-700">
                <div className="text-xs font-bold text-teal-300 mb-1">
                  2. Hands-On Activity (15 mins)
                </div>
                <p className="text-slate-100 leading-relaxed">
                  {activeDayLesson.handsOnActivity}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-800 border border-slate-700">
                <div className="text-xs font-bold text-teal-300 mb-1">
                  3. Whiteboard Show-Me Check (5 mins)
                </div>
                <p className="text-slate-100 leading-relaxed">
                  {activeDayLesson.showMeCheck}
                </p>
              </div>
            </div>

            {activeDayLesson.pupilDifferentiation &&
              activeDayLesson.pupilDifferentiation.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                  {activeDayLesson.pupilDifferentiation.map((diff) => (
                    <div
                      key={diff.pupilName}
                      className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-white">
                          {diff.pupilName}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-teal-300">
                          {diff.targetNumbers}
                        </span>
                      </div>
                      <p className="text-slate-300 leading-snug">{diff.scaffold}</p>
                    </div>
                  ))}
                </div>
              )}
          </div>
        )}

        {/* CCEA 4-Strand Workspace Switcher + Whiteboard Mode Toggle */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* 4 CCEA Strand Selector Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {CCEA_STRANDS.map((strand) => {
                const Icon = STRAND_ICONS[strand];
                const isSelectedStrand = activeStrand === strand && whiteboardMode !== "full";
                const isLessonStrand =
                  activeDayLesson &&
                  TOOL_STRAND_MAP[activeDayLesson.recommendedTool] === strand;
                return (
                  <button
                    key={strand}
                    type="button"
                    onClick={() => handleStrandSelect(strand)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border-2 text-xs sm:text-sm font-display font-bold transition-colors whitespace-nowrap ${
                      isSelectedStrand
                        ? "bg-teal-400 text-slate-950 border-teal-300"
                        : "bg-slate-800 text-slate-200 border-slate-700 hover:border-teal-400 hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{strand}</span>
                    {isLessonStrand && (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isSelectedStrand ? "bg-slate-950" : "bg-amber-400"
                        }`}
                        title={`Active ${effectiveDay} lesson uses ${strand}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Digital Whiteboard Mode Toggle */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-800 border border-slate-700 rounded-xl">
              <button
                type="button"
                onClick={() => setWhiteboardMode("off")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  whiteboardMode === "off"
                    ? "bg-teal-400 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Visual Full
              </button>
              <button
                type="button"
                onClick={() => setWhiteboardMode("split")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  whiteboardMode === "split"
                    ? "bg-teal-400 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <SplitSquareHorizontal className="w-3.5 h-3.5" />
                Split Whiteboard
              </button>
              <button
                type="button"
                onClick={() => setWhiteboardMode("full")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  whiteboardMode === "full"
                    ? "bg-teal-400 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                Full Whiteboard
              </button>
            </div>
          </div>

          {/* Sub-Tools Strip for the Selected CCEA Strand */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mr-1">
                {activeStrand} Tools:
              </span>
              {TOOLS_BY_STRAND[activeStrand].map((toolId) => {
                const active = activeTool === toolId && whiteboardMode !== "full";
                return (
                  <button
                    key={toolId}
                    type="button"
                    onClick={() => {
                      const cfg =
                        activeDayLesson?.recommendedTool === toolId
                          ? activeDayLesson.visualConfig
                          : undefined;
                      onSelectTool(toolId, cfg);
                      if (whiteboardMode === "full") setWhiteboardMode("off");
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      active
                        ? "bg-white text-slate-950 shadow-xs"
                        : "bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white"
                    }`}
                  >
                    {TOOL_SHORT_LABELS[toolId]}
                  </button>
                );
              })}
            </div>

            {activeDayLesson && !isShowingLessonTool && (
              <button
                type="button"
                onClick={() => {
                  onSelectTool(activeDayLesson.recommendedTool, activeDayLesson.visualConfig);
                  if (whiteboardMode === "full") setWhiteboardMode("off");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold hover:bg-amber-300 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Return to {effectiveDay} Lesson Visual ({TOOL_SHORT_LABELS[activeDayLesson.recommendedTool]})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Two-Zone Classroom Board Display + Spiral Question Bank Side Panel */}
      <div
        className={
          showQuestionBank && activeQuestionBank
            ? "grid grid-cols-1 xl:grid-cols-12 gap-5 items-start"
            : "space-y-5"
        }
      >
        {/* LEFT / MAIN ZONE: Projected Question Banner + Interactive Visual / Whiteboard */}
        <div
          className={
            showQuestionBank && activeQuestionBank
              ? "xl:col-span-8 space-y-5 min-w-0"
              : "space-y-5"
          }
        >
          {/* Projected Question High-Contrast Classroom Display */}
          {projectedQuestions && currentProjectedQ && (
            <section className="bg-slate-900 border-2 border-teal-400 rounded-3xl p-5 sm:p-7 text-white shadow-md space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-lg bg-teal-400 text-slate-950 text-xs font-extrabold uppercase tracking-wide">
                    {projectedQuestions.sectionLabel}
                  </span>
                  {currentProjectedQ.topicTag && (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-teal-200 text-xs font-semibold">
                      {currentProjectedQ.topicTag}
                    </span>
                  )}
                  {projectedQuestions.questions.length > 1 && (
                    <span className="font-mono text-xs font-bold text-slate-300 tabular-nums">
                      Question {projectedQuestions.activeIndex + 1} of{" "}
                      {projectedQuestions.questions.length}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {projectedQuestions.questions.length > 1 && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => stepProjectedQuestion(-1)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-white hover:bg-slate-700"
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => stepProjectedQuestion(1)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-white hover:bg-slate-700"
                      >
                        Next
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setRevealProjectedAnswer((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                      revealProjectedAnswer
                        ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                        : "bg-teal-400 text-slate-950 hover:bg-teal-300"
                    }`}
                  >
                    {revealProjectedAnswer ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                    {revealProjectedAnswer
                      ? "Hide Answer on Board"
                      : "Reveal Answer on Board"}
                  </button>

                  {whiteboardMode === "off" && (
                    <button
                      type="button"
                      onClick={() => setWhiteboardMode("split")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-teal-200 hover:bg-slate-700 whitespace-nowrap"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      Whiteboard
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onUpdateProjectedQuestions(null)}
                    className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700"
                    aria-label="Close projected question"
                    title="Clear question from board"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 sm:p-7 text-center space-y-4">
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-snug text-balance">
                  {currentProjectedQ.prompt}
                </p>

                {revealProjectedAnswer && (
                  <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-400/15 border-2 border-teal-400 text-teal-200 font-display text-xl sm:text-2xl font-extrabold">
                    <span>Answer:</span>
                    <span className="text-white">{currentProjectedQ.answer}</span>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Main Interactive Visual / Whiteboard Stage */}
          {whiteboardMode === "full" ? (
            <WhiteboardPad />
          ) : (
            <div
              className={
                whiteboardMode === "split"
                  ? "grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
                  : "w-full"
              }
            >
              <div
                className={
                  whiteboardMode === "split"
                    ? "lg:col-span-7 bg-[#FFFDF7] border-2 border-slate-300 rounded-3xl p-4 sm:p-5"
                    : "bg-[#FFFDF7] border-2 border-slate-300 rounded-3xl p-5 sm:p-7"
                }
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <div className="text-[11px] font-bold text-teal-700 uppercase tracking-wide">
                      CCEA {activeStrand} Visualiser
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                      {TOOL_LABELS[activeTool]}
                    </h2>
                  </div>
                  {activeGroup && activeDayLesson && (
                    <span className="px-3 py-1.5 rounded-xl bg-slate-900 text-teal-300 text-xs font-bold">
                      {WEEKDAY_FULL_LABELS[effectiveDay]} · {activeDayLesson.title}
                    </span>
                  )}
                </div>

                {/* Pre-Loaded Lesson Visual Prompt Caption */}
                {isShowingLessonTool &&
                  (resolvedVisualConfig?.caption || activeDayLesson?.visualSummary) && (
                    <div className="mb-4 px-4 py-2.5 rounded-xl bg-teal-50 border border-teal-200 text-xs sm:text-sm text-teal-950 font-semibold flex items-center justify-between gap-2">
                      <span>
                        <strong className="text-teal-800">Pre-Loaded Lesson Visual:</strong>{" "}
                        {resolvedVisualConfig?.caption ??
                          (activeDayLesson ? formatVisualPreviewLabel(activeDayLesson) : "")}
                      </span>
                    </div>
                  )}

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
                  <PartWholeNumberLineTool config={resolvedVisualConfig} />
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

        {/* RIGHT ZONE: Full 20-25 Spiral Question Bank Side Panel next to the Board Display */}
        {showQuestionBank && activeGroup && activeDayLesson && activeQuestionBank && (
          <aside className="xl:col-span-4 bg-slate-900 text-white border-2 border-slate-800 rounded-3xl overflow-hidden flex flex-col xl:max-h-[880px]">
            {/* Bank Header */}
            <div className="p-4 bg-slate-950/70 border-b border-slate-800 space-y-3 shrink-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-teal-300">
                    <BookOpen className="w-4 h-4" />
                    <span>Spiral Question Bank ({totalBankCount} Qs)</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {WEEKDAY_FULL_LABELS[effectiveDay]} · Click any question to display on the board
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuestionBank(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Hide Spiral Question Bank"
                  title="Hide side panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Board Playback Controls: Prev / Next + Reveal Answer on Board */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepProjectedQuestion(-1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white hover:bg-slate-700 whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => stepProjectedQuestion(1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white hover:bg-slate-700 whitespace-nowrap"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentProjectedQ && flattenedBankQuestions.length > 0) {
                      projectBankQuestionAt(0);
                    }
                    setRevealProjectedAnswer((v) => !v);
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                    revealProjectedAnswer
                      ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                      : "bg-teal-400 text-slate-950 hover:bg-teal-300"
                  }`}
                >
                  {revealProjectedAnswer ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  {revealProjectedAnswer
                    ? "Hide Answer on Board"
                    : "Reveal Answer on Board"}
                </button>
              </div>

              {/* Section Filter Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setBankFilter("all")}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors text-left flex items-center justify-between ${
                    bankFilter === "all"
                      ? "bg-white text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  <span>All Sections</span>
                  <span className="font-mono tabular-nums">{totalBankCount}</span>
                </button>
                {BANK_SECTION_META.map((sec) => {
                  const count = activeQuestionBank[sec.key].length;
                  const active = bankFilter === sec.key;
                  return (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => setBankFilter(sec.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors text-left flex items-center justify-between ${
                        active
                          ? "bg-white text-slate-950"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      <span className="truncate">{sec.shortLabel}</span>
                      <span className="font-mono tabular-nums ml-1">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Clickable Question List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {BANK_SECTION_META.filter(
                (sec) => bankFilter === "all" || bankFilter === sec.key
              ).map((sec) => {
                const items = activeQuestionBank[sec.key];
                return (
                  <div key={sec.key} className="space-y-1.5">
                    <div className="flex items-center justify-between px-1.5">
                      <span
                        className={`text-[11px] font-extrabold uppercase tracking-wide ${sec.accentText}`}
                      >
                        {sec.label} ({items.length})
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {items.map((q, idxInSection) => {
                        const flatIdx = flattenedBankQuestions.findIndex(
                          (item) => item.q.id === q.id
                        );
                        const isLiveOnBoard = currentProjectedQ?.id === q.id;
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => projectBankQuestionAt(flatIdx)}
                            className={`w-full text-left p-3 rounded-xl border transition-all space-y-1 ${
                              isLiveOnBoard
                                ? "bg-teal-400/15 border-teal-400 ring-1 ring-teal-400"
                                : "bg-slate-800/75 border-slate-700/80 hover:bg-slate-800 hover:border-teal-500/60"
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <span
                                className={`font-mono text-[11px] font-bold tabular-nums mt-0.5 shrink-0 ${
                                  isLiveOnBoard ? "text-teal-300" : "text-slate-400"
                                }`}
                              >
                                {idxInSection + 1}.
                              </span>
                              <span className="text-xs sm:text-[13px] font-medium text-white leading-snug">
                                {q.prompt}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 pl-5 pt-0.5">
                              {q.topicTag && (
                                <span className="text-[10px] font-semibold text-slate-400">
                                  {q.topicTag}
                                </span>
                              )}
                              {isLiveOnBoard && (
                                <span className="text-[10px] font-extrabold text-teal-300 uppercase">
                                  On Board
                                </span>
                              )}
                            </div>
                            {peekBankAnswers && (
                              <div className="pl-5 pt-1 text-[11px] font-mono font-bold text-amber-300">
                                Ans: {q.answer}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Side Panel Footer: Teacher Answer Peek + Generate More Questions */}
            <div className="p-3 bg-slate-950/80 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPeekBankAnswers((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-[11px] font-bold text-slate-200 hover:bg-slate-700 whitespace-nowrap"
              >
                {peekBankAnswers ? (
                  <EyeOff className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-slate-300" />
                )}
                {peekBankAnswers ? "Hide List Answers" : "Peek List Answers"}
              </button>

              <button
                type="button"
                disabled={isGeneratingMore}
                onClick={() => onGenerateMoreQuestions(activeGroup.id, effectiveDay)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-500 disabled:opacity-60 whitespace-nowrap"
              >
                {isGeneratingMore ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                {isGeneratingMore ? "Generating..." : "Generate More Questions"}
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
