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
import ClassroomBackdrop from "./ClassroomBackdrop";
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
  activePill: string;
  inactivePill: string;
  progressFill: string;
};

const TIMER_STAGES: TimerStage[] = [
  {
    id: "warmup",
    label: "5m Warm-Up",
    seconds: 5 * 60,
    activePill: "bg-[#F59E0B] text-white border-[#D97706] shadow-md",
    inactivePill:
      "bg-[#FFFBEB] text-[#1E293B] border-amber-200 hover:bg-amber-100/70 shadow-xs",
    progressFill: "bg-[#F59E0B]",
  },
  {
    id: "handson",
    label: "15m Hands-On",
    seconds: 15 * 60,
    activePill: "bg-[#14B8A6] text-white border-[#0D9488] shadow-md",
    inactivePill:
      "bg-teal-50 text-[#1E293B] border-teal-200 hover:bg-teal-100/70 shadow-xs",
    progressFill: "bg-[#14B8A6]",
  },
  {
    id: "showme",
    label: "5m Show-Me",
    seconds: 5 * 60,
    activePill: "bg-[#F97316] text-white border-[#EA580C] shadow-md",
    inactivePill:
      "bg-orange-50 text-[#1E293B] border-orange-200 hover:bg-orange-100/70 shadow-xs",
    progressFill: "bg-[#F97316]",
  },
];

type WhiteboardMode = "off" | "split" | "full";

const STRAND_ICONS: Record<NIStrand, React.ComponentType<{ className?: string }>> = {
  Number: Hash,
  Measures: Ruler,
  "Shape & Space": Shapes,
  "Handling Data": BarChart3,
};

const STRAND_CLASSROOM_STYLES: Record<
  NIStrand,
  {
    activeBtn: string;
    inactiveBtn: string;
    activeSubTool: string;
    kickerText: string;
    dotInactive: string;
    badgeBg: string;
    captionBox: string;
  }
> = {
  Number: {
    activeBtn:
      "bg-[#F59E0B] text-white border-[#D97706] shadow-md shadow-amber-200/80",
    inactiveBtn:
      "bg-[#FFFBEB] text-[#92400E] border-[#F59E0B]/45 hover:bg-amber-100/80 shadow-sm",
    activeSubTool: "bg-[#F59E0B] text-white border-[#D97706] shadow-sm",
    kickerText: "text-[#B45309]",
    dotInactive: "bg-[#F59E0B]",
    badgeBg: "bg-amber-100 text-[#92400E] border-amber-300",
    captionBox: "bg-amber-50/90 border-amber-300 text-[#1E293B]",
  },
  Measures: {
    activeBtn:
      "bg-[#14B8A6] text-white border-[#0D9488] shadow-md shadow-teal-200/80",
    inactiveBtn:
      "bg-teal-50 text-[#115E59] border-[#14B8A6]/45 hover:bg-teal-100/80 shadow-sm",
    activeSubTool: "bg-[#14B8A6] text-white border-[#0D9488] shadow-sm",
    kickerText: "text-[#0F766E]",
    dotInactive: "bg-[#14B8A6]",
    badgeBg: "bg-teal-100 text-[#115E59] border-teal-300",
    captionBox: "bg-teal-50/90 border-teal-300 text-[#1E293B]",
  },
  "Shape & Space": {
    activeBtn:
      "bg-[#F97316] text-white border-[#EA580C] shadow-md shadow-orange-200/80",
    inactiveBtn:
      "bg-orange-50 text-[#9A3412] border-[#F97316]/45 hover:bg-orange-100/80 shadow-sm",
    activeSubTool: "bg-[#F97316] text-white border-[#EA580C] shadow-sm",
    kickerText: "text-[#C2410C]",
    dotInactive: "bg-[#F97316]",
    badgeBg: "bg-orange-100 text-[#9A3412] border-orange-300",
    captionBox: "bg-orange-50/90 border-orange-300 text-[#1E293B]",
  },
  "Handling Data": {
    activeBtn:
      "bg-[#8B5CF6] text-white border-[#7C3AED] shadow-md shadow-violet-200/80",
    inactiveBtn:
      "bg-violet-50 text-[#5B21B6] border-[#8B5CF6]/45 hover:bg-violet-100/80 shadow-sm",
    activeSubTool: "bg-[#8B5CF6] text-white border-[#7C3AED] shadow-sm",
    kickerText: "text-[#6D28D9]",
    dotInactive: "bg-[#8B5CF6]",
    badgeBg: "bg-violet-100 text-[#5B21B6] border-violet-300",
    captionBox: "bg-violet-50/90 border-violet-300 text-[#1E293B]",
  },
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
  pillDot: string;
}> = [
  {
    key: "warmupRetrieval",
    label: "Prior Topic Retrieval",
    shortLabel: "Prior Retrieval",
    accentText: "text-[#B45309]",
    pillDot: "bg-[#F59E0B]",
  },
  {
    key: "coreFocus",
    label: "Core Lesson Focus",
    shortLabel: "Core Focus",
    accentText: "text-[#0F766E]",
    pillDot: "bg-[#14B8A6]",
  },
  {
    key: "stretchReasoning",
    label: "Stretch & Reasoning",
    shortLabel: "Stretch",
    accentText: "text-[#6D28D9]",
    pillDot: "bg-[#8B5CF6]",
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
  const activeStrandStyle = STRAND_CLASSROOM_STYLES[activeStrand];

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
    <ClassroomBackdrop className="p-3.5 sm:p-5 lg:p-6">
      <div className="space-y-5 text-[#1E293B]">
        {/* Bright Warm-Cream Primary Classroom Control Header */}
        <div className="bg-[#FFFBEB]/95 text-[#1E293B] border-2 border-amber-200/90 rounded-3xl p-4 sm:p-5 space-y-4 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* School Badge + Group Selector + Scheduled Day Selector + Lesson Plan & Spiral Questions */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2.5 pr-3 border-r border-amber-200">
                <div className="rounded-full bg-white p-0.5 shadow-xs border border-amber-200 shrink-0">
                  <SchoolBadge className="w-10 h-10 shrink-0" />
                </div>
                <div className="hidden sm:block leading-tight">
                  <div className="font-display text-sm font-extrabold text-[#1E293B]">
                    St Kieran&apos;s Primary School
                  </div>
                  <div className="text-[11px] font-bold text-[#0F766E]">
                    4-Strand Classroom Whiteboard
                  </div>
                </div>
              </div>

              {groups.length > 0 && (
                <select
                  value={activeGroup?.id ?? ""}
                  onChange={(e) => handleGroupSwitch(e.target.value)}
                  className="px-3.5 py-2.5 rounded-2xl border-2 border-sky-200 bg-white font-display font-bold text-sm sm:text-base text-[#1E293B] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  aria-label="Select support group"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id} className="bg-white text-[#1E293B]">
                      {g.name} ({g.timeSlot})
                    </option>
                  ))}
                </select>
              )}

              {/* Specific Scheduled Session Day Selector */}
              {activeGroup && (
                <div
                  className="flex items-center gap-1 p-1 bg-white border-2 border-sky-200/90 rounded-2xl shadow-sm"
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
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                          active
                            ? "bg-sky-500 text-white shadow-sm"
                            : "text-[#1E293B] hover:bg-sky-50"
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
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border-2 text-xs font-extrabold transition-all shadow-sm whitespace-nowrap ${
                      showLessonDrawer
                        ? "bg-sky-100 text-[#1E293B] border-sky-400"
                        : "bg-white text-[#1E293B] border-sky-200 hover:bg-sky-50"
                    }`}
                  >
                    {showLessonDrawer ? (
                      <ChevronUp className="w-4 h-4 text-sky-700" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-sky-700" />
                    )}
                    {showLessonDrawer
                      ? `Hide ${effectiveDay} Plan`
                      : `3-Part Plan (${effectiveDay})`}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowQuestionBank((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 text-xs font-extrabold transition-all whitespace-nowrap ${
                      showQuestionBank
                        ? "bg-[#8B5CF6] text-white border-[#7C3AED] shadow-md shadow-violet-200/80"
                        : "bg-white text-[#1E293B] border-violet-300 hover:bg-violet-50 shadow-sm"
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    Spiral Questions ({totalBankCount})
                  </button>
                </>
              )}
            </div>

            {/* Child-Friendly Classroom Countdown Timer with Rounded Phase Pills & Friendly Green Play Button */}
            <div className="flex flex-wrap items-center gap-2.5 bg-white border-2 border-sky-200 rounded-2xl px-3.5 py-2 shadow-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                {TIMER_STAGES.map((st) => {
                  const isActiveStage = stageId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => selectStage(st)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all whitespace-nowrap ${
                        isActiveStage ? st.activePill : st.inactivePill
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pl-2.5 border-l-2 border-sky-100">
                <Timer className="w-4 h-4 text-[#14B8A6]" />
                <span
                  className={`font-mono text-2xl font-extrabold tabular-nums ${
                    secondsLeft === 0
                      ? "text-[#D97706]"
                      : secondsLeft <= 30
                      ? "text-rose-600"
                      : "text-[#1E293B]"
                  }`}
                >
                  {formatMMSS(secondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-white transition-all shadow-md ${
                    timerRunning
                      ? "bg-[#F59E0B] hover:bg-[#D97706] shadow-amber-200"
                      : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200"
                  }`}
                  aria-label={timerRunning ? "Pause timer" : "Start timer"}
                  title={timerRunning ? "Pause timer" : "Start timer"}
                >
                  {timerRunning ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft(currentStage.seconds);
                  }}
                  className="w-9 h-9 rounded-xl border-2 border-sky-200 bg-sky-50 text-[#1E293B] flex items-center justify-center hover:bg-sky-100 shadow-xs transition-colors"
                  aria-label="Reset timer"
                  title="Reset timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Slim Visual Timer Progress Bar */}
          <div className="w-full h-2.5 bg-sky-100 rounded-full overflow-hidden border border-sky-200/70">
            <div
              style={{ width: `${timerPct}%` }}
              className={`h-full transition-all duration-500 rounded-full ${currentStage.progressFill}`}
            />
          </div>

          {/* Collapsible 3-Part Lesson Plan Drawer for Selected Day */}
          {showLessonDrawer && activeGroup && activeDayLesson && (
            <div className="pt-3 border-t-2 border-amber-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-[#0F766E]">
                    {WEEKDAY_FULL_LABELS[effectiveDay]} Session · {activeDayLesson.targetStrand} ·{" "}
                    {activeDayLesson.status}
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-[#1E293B]">
                    {activeDayLesson.title}
                  </h3>
                </div>
                <p className="text-xs text-[#1E293B] bg-amber-100/90 border border-amber-300 rounded-xl px-3 py-1.5 max-w-xl shadow-xs">
                  <strong className="text-[#B45309]">Focus:</strong> {activeDayLesson.focusReminder}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                <div className="p-3.5 rounded-2xl bg-white border-2 border-amber-200 shadow-xs">
                  <div className="text-xs font-extrabold text-[#B45309] mb-1">
                    1. Warm-Up (5 mins)
                  </div>
                  <p className="text-[#1E293B] leading-relaxed">
                    {activeDayLesson.warmUp}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border-2 border-teal-200 shadow-xs">
                  <div className="text-xs font-extrabold text-[#0F766E] mb-1">
                    2. Hands-On Activity (15 mins)
                  </div>
                  <p className="text-[#1E293B] leading-relaxed">
                    {activeDayLesson.handsOnActivity}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border-2 border-orange-200 shadow-xs">
                  <div className="text-xs font-extrabold text-[#C2410C] mb-1">
                    3. Whiteboard Show-Me Check (5 mins)
                  </div>
                  <p className="text-[#1E293B] leading-relaxed">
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
                        className="p-3 rounded-2xl bg-white border border-sky-200 text-xs space-y-1 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-extrabold text-[#1E293B]">
                            {diff.pupilName}
                          </span>
                          <span className="font-mono text-[10px] font-extrabold text-[#0F766E] bg-teal-50 px-1.5 py-0.5 rounded-md">
                            {diff.targetNumbers}
                          </span>
                        </div>
                        <p className="text-slate-700 leading-snug">{diff.scaffold}</p>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}

          {/* Colour-Coded CCEA 4-Strand Workspace Switcher + Whiteboard Mode Toggle */}
          <div className="space-y-3 pt-2 border-t-2 border-amber-200/70">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* 4 Colour-Coded CCEA Strand Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {CCEA_STRANDS.map((strand) => {
                  const Icon = STRAND_ICONS[strand];
                  const style = STRAND_CLASSROOM_STYLES[strand];
                  const isSelectedStrand =
                    activeStrand === strand && whiteboardMode !== "full";
                  const isLessonStrand =
                    activeDayLesson &&
                    TOOL_STRAND_MAP[activeDayLesson.recommendedTool] === strand;
                  return (
                    <button
                      key={strand}
                      type="button"
                      onClick={() => handleStrandSelect(strand)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 text-xs sm:text-sm font-display font-extrabold transition-all whitespace-nowrap ${
                        isSelectedStrand ? style.activeBtn : style.inactiveBtn
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{strand}</span>
                      {isLessonStrand && (
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            isSelectedStrand ? "bg-white" : style.dotInactive
                          }`}
                          title={`Active ${effectiveDay} lesson uses ${strand}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Digital Whiteboard Mode Toggle */}
              <div className="flex items-center gap-1 p-1 bg-white border-2 border-sky-200 rounded-2xl shadow-sm">
                <button
                  type="button"
                  onClick={() => setWhiteboardMode("off")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                    whiteboardMode === "off"
                      ? "bg-[#1E293B] text-white shadow-sm"
                      : "text-[#1E293B] hover:bg-sky-50"
                  }`}
                >
                  Visual Full
                </button>
                <button
                  type="button"
                  onClick={() => setWhiteboardMode("split")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                    whiteboardMode === "split"
                      ? "bg-[#1E293B] text-white shadow-sm"
                      : "text-[#1E293B] hover:bg-sky-50"
                  }`}
                >
                  <SplitSquareHorizontal className="w-3.5 h-3.5" />
                  Split Whiteboard
                </button>
                <button
                  type="button"
                  onClick={() => setWhiteboardMode("full")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                    whiteboardMode === "full"
                      ? "bg-[#1E293B] text-white shadow-sm"
                      : "text-[#1E293B] hover:bg-sky-50"
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  Full Whiteboard
                </button>
              </div>
            </div>

            {/* Sub-Tools Strip for the Selected CCEA Strand */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/95 border-2 border-amber-200/80 rounded-2xl px-3.5 py-2.5 shadow-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-wide mr-1 ${activeStrandStyle.kickerText}`}
                >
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
                      className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all whitespace-nowrap ${
                        active
                          ? activeStrandStyle.activeSubTool
                          : "bg-[#FEF9E7] text-[#1E293B] border-amber-200/80 hover:bg-amber-100/70"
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
                    onSelectTool(
                      activeDayLesson.recommendedTool,
                      activeDayLesson.visualConfig
                    );
                    if (whiteboardMode === "full") setWhiteboardMode("off");
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F59E0B] text-white text-xs font-extrabold hover:bg-[#D97706] shadow-sm whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Return to {effectiveDay} Lesson Visual (
                  {TOOL_SHORT_LABELS[activeDayLesson.recommendedTool]})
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
          {/* LEFT / MAIN ZONE: Projected Question Card + Warm Cream Interactive Whiteboard Stage */}
          <div
            className={
              showQuestionBank && activeQuestionBank
                ? "xl:col-span-8 space-y-5 min-w-0"
                : "space-y-5"
            }
          >
            {/* Projected Question High-Readability Warm Cream Display */}
            {projectedQuestions && currentProjectedQ && (
              <section className="bg-[#FFFBEB] border-2 border-[#F59E0B]/70 rounded-3xl p-5 sm:p-7 text-[#1E293B] shadow-md space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-[#8B5CF6] text-white text-xs font-extrabold uppercase tracking-wide shadow-xs">
                      {projectedQuestions.sectionLabel}
                    </span>
                    {currentProjectedQ.topicTag && (
                      <span className="px-2.5 py-1 rounded-xl bg-white border border-amber-200 text-[#1E293B] text-xs font-bold shadow-xs">
                        {currentProjectedQ.topicTag}
                      </span>
                    )}
                    {projectedQuestions.questions.length > 1 && (
                      <span className="font-mono text-xs font-extrabold text-slate-600 tabular-nums">
                        Question {projectedQuestions.activeIndex + 1} of{" "}
                        {projectedQuestions.questions.length}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {projectedQuestions.questions.length > 1 && (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => stepProjectedQuestion(-1)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border-2 border-sky-200 text-xs font-extrabold text-[#1E293B] hover:bg-sky-50 shadow-xs"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          Previous
                        </button>
                        <button
                          type="button"
                          onClick={() => stepProjectedQuestion(1)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border-2 border-sky-200 text-xs font-extrabold text-[#1E293B] hover:bg-sky-50 shadow-xs"
                        >
                          Next
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setRevealProjectedAnswer((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition-all shadow-sm whitespace-nowrap ${
                        revealProjectedAnswer
                          ? "bg-[#F59E0B] text-white hover:bg-[#D97706]"
                          : "bg-emerald-500 text-white hover:bg-emerald-600"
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
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-teal-200 text-xs font-extrabold text-[#0F766E] hover:bg-teal-50 shadow-xs whitespace-nowrap"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        Whiteboard
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onUpdateProjectedQuestions(null)}
                      className="p-2 rounded-xl bg-white border-2 border-slate-200 text-slate-500 hover:text-[#1E293B] hover:bg-slate-50 shadow-xs"
                      aria-label="Close projected question"
                      title="Clear question from board"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-white border-2 border-amber-200/90 rounded-2xl p-6 sm:p-7 text-center space-y-4 shadow-xs">
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B] leading-snug text-balance">
                    {currentProjectedQ.prompt}
                  </p>

                  {revealProjectedAnswer && (
                    <div className="inline-flex items-center gap-2.5 px-6 py-2.5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 text-emerald-950 font-display text-xl sm:text-2xl font-extrabold shadow-sm">
                      <span className="text-emerald-700">Answer:</span>
                      <span className="text-[#1E293B]">{currentProjectedQ.answer}</span>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Main Interactive Visual / Whiteboard Stage on Warm Cream Board Card */}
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
                      ? "lg:col-span-7 bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-4 sm:p-5 shadow-md"
                      : "bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-5 sm:p-7 shadow-md"
                  }
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-amber-200/70">
                    <div>
                      <div
                        className={`text-[11px] font-extrabold uppercase tracking-wide ${activeStrandStyle.kickerText}`}
                      >
                        CCEA {activeStrand} Visualiser
                      </div>
                      <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1E293B]">
                        {TOOL_LABELS[activeTool]}
                      </h2>
                    </div>
                    {activeGroup && activeDayLesson && (
                      <span
                        className={`px-3.5 py-1.5 rounded-xl border text-xs font-extrabold shadow-xs ${activeStrandStyle.badgeBg}`}
                      >
                        {WEEKDAY_FULL_LABELS[effectiveDay]} · {activeDayLesson.title}
                      </span>
                    )}
                  </div>

                  {/* Pre-Loaded Lesson Visual Prompt Caption */}
                  {isShowingLessonTool &&
                    (resolvedVisualConfig?.caption || activeDayLesson?.visualSummary) && (
                      <div
                        className={`mb-4 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 ${activeStrandStyle.captionBox}`}
                      >
                        <span>
                          <strong className={activeStrandStyle.kickerText}>
                            Pre-Loaded Lesson Visual:
                          </strong>{" "}
                          {resolvedVisualConfig?.caption ??
                            (activeDayLesson
                              ? formatVisualPreviewLabel(activeDayLesson)
                              : "")}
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

          {/* RIGHT ZONE: Warm Cream Spiral Question Bank Side Panel next to the Board Display */}
          {showQuestionBank && activeGroup && activeDayLesson && activeQuestionBank && (
            <aside className="xl:col-span-4 bg-[#FEF9E7] text-[#1E293B] border-2 border-amber-200/90 rounded-3xl overflow-hidden flex flex-col xl:max-h-[880px] shadow-md">
              {/* Bank Header */}
              <div className="p-4 bg-[#FFFBEB] border-b-2 border-amber-200/80 space-y-3 shrink-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#6D28D9]">
                      <BookOpen className="w-4 h-4 text-[#8B5CF6]" />
                      <span>Spiral Question Bank ({totalBankCount} Qs)</span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-600 mt-0.5">
                      {WEEKDAY_FULL_LABELS[effectiveDay]} · Tap any question to show on the board
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQuestionBank(false)}
                    className="p-1.5 rounded-xl text-slate-500 hover:bg-amber-100 hover:text-[#1E293B]"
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
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border-2 border-sky-200 text-xs font-extrabold text-[#1E293B] hover:bg-sky-50 shadow-xs whitespace-nowrap"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => stepProjectedQuestion(1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border-2 border-sky-200 text-xs font-extrabold text-[#1E293B] hover:bg-sky-50 shadow-xs whitespace-nowrap"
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
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all shadow-sm whitespace-nowrap ${
                      revealProjectedAnswer
                        ? "bg-[#F59E0B] text-white hover:bg-[#D97706]"
                        : "bg-emerald-500 text-white hover:bg-emerald-600"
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
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition-all text-left flex items-center justify-between shadow-xs ${
                      bankFilter === "all"
                        ? "bg-[#1E293B] text-white border-[#1E293B]"
                        : "bg-white text-[#1E293B] border-amber-200 hover:bg-amber-50"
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
                        className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold transition-all text-left flex items-center justify-between shadow-xs ${
                          active
                            ? "bg-[#1E293B] text-white border-[#1E293B]"
                            : "bg-white text-[#1E293B] border-amber-200 hover:bg-amber-50"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${sec.pillDot}`} />
                          <span className="truncate">{sec.shortLabel}</span>
                        </span>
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
                              className={`w-full text-left p-3 rounded-2xl border-2 transition-all space-y-1 ${
                                isLiveOnBoard
                                  ? "bg-sky-50 border-sky-500 ring-2 ring-sky-200 shadow-sm"
                                  : "bg-white border-amber-200/70 hover:border-sky-400 hover:bg-sky-50/40 shadow-xs"
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <span
                                  className={`font-mono text-[11px] font-extrabold tabular-nums mt-0.5 shrink-0 ${
                                    isLiveOnBoard ? "text-sky-700" : "text-slate-500"
                                  }`}
                                >
                                  {idxInSection + 1}.
                                </span>
                                <span className="text-xs sm:text-[13px] font-bold text-[#1E293B] leading-snug">
                                  {q.prompt}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 pl-5 pt-0.5">
                                {q.topicTag && (
                                  <span className="text-[10px] font-semibold text-slate-500">
                                    {q.topicTag}
                                  </span>
                                )}
                                {isLiveOnBoard && (
                                  <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-extrabold uppercase">
                                    On Board
                                  </span>
                                )}
                              </div>
                              {peekBankAnswers && (
                                <div className="pl-5 pt-1 text-[11px] font-mono font-extrabold text-emerald-700">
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
              <div className="p-3 bg-[#FFFBEB] border-t-2 border-amber-200/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPeekBankAnswers((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-amber-200 bg-white text-[11px] font-extrabold text-[#1E293B] hover:bg-amber-50 shadow-xs whitespace-nowrap"
                >
                  {peekBankAnswers ? (
                    <EyeOff className="w-3.5 h-3.5 text-[#D97706]" />
                  ) : (
                    <Eye className="w-3.5 h-3.5 text-slate-600" />
                  )}
                  {peekBankAnswers ? "Hide List Answers" : "Peek List Answers"}
                </button>

                <button
                  type="button"
                  disabled={isGeneratingMore}
                  onClick={() => onGenerateMoreQuestions(activeGroup.id, effectiveDay)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 text-white text-[11px] font-extrabold hover:bg-emerald-600 disabled:opacity-60 shadow-sm whitespace-nowrap"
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
    </ClassroomBackdrop>
  );
}
