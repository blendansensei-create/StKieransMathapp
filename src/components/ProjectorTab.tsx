import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardList,
  Hash,
  Layers,
  Pause,
  PenTool,
  Play,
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
  SupportGroup,
  TOOLS_BY_STRAND,
  TOOL_LABELS,
  TOOL_SHORT_LABELS,
  TOOL_STRAND_MAP,
  WEEKDAY_FULL_LABELS,
  Weekday,
} from "../types";
import {
  formatVisualPreviewLabel,
  getDefaultScheduledDay,
  getLessonForDay,
} from "../utils/analytics";
import { formatMathUnits, getShortTopicTag } from "../utils/questionEnhancer";
import {
  resolveHandsOnPlan,
  resolveShowMeQuestion,
  resolveWarmUpPlan,
} from "../utils/lessonSessionFlow";
import { resolveDayQuestionBank } from "../utils/topicQuestionBanks";
import ClassroomBackdrop from "./ClassroomBackdrop";
import ClassroomToolsMenu from "./ClassroomToolsMenu";
import InteractiveWarmUpStage from "./InteractiveWarmUpStage";
import LessonNotesDrawer from "./LessonNotesDrawer";
import LessonQuestionsPage from "./LessonQuestionsPage";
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
  onSelectGroup: (groupId: string) => void;
  onSelectDay: (day: Weekday) => void;
  onSelectTool: (tool: ManipulativeTool, config?: LessonVisualConfig) => void;
  onChangeSubView: (view: LessonSubView) => void;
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
    activePill: "bg-[#F59E0B] text-white border-[#D97706] shadow-sm",
    inactivePill:
      "bg-[#FFFBEB] text-[#1E293B] border-amber-200 hover:bg-amber-100/70",
    progressFill: "bg-[#F59E0B]",
  },
  {
    id: "handson",
    label: "15m Hands-On",
    seconds: 15 * 60,
    activePill: "bg-[#14B8A6] text-white border-[#0D9488] shadow-sm",
    inactivePill:
      "bg-teal-50 text-[#1E293B] border-teal-200 hover:bg-teal-100/70",
    progressFill: "bg-[#14B8A6]",
  },
  {
    id: "showme",
    label: "5m Show-Me",
    seconds: 5 * 60,
    activePill: "bg-[#F97316] text-white border-[#EA580C] shadow-sm",
    inactivePill:
      "bg-orange-50 text-[#1E293B] border-orange-200 hover:bg-orange-100/70",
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
    captionBox: string;
  }
> = {
  Number: {
    activeBtn:
      "bg-[#F59E0B] text-white border-[#D97706] shadow-md shadow-amber-200/80",
    inactiveBtn:
      "bg-[#FFFBEB] text-[#92400E] border-[#F59E0B]/45 hover:bg-amber-100/80 shadow-xs",
    activeSubTool: "bg-[#F59E0B] text-white border-[#D97706] shadow-xs",
    kickerText: "text-[#B45309]",
    dotInactive: "bg-[#F59E0B]",
    captionBox: "bg-amber-50/90 border-amber-300 text-[#1E293B]",
  },
  Measures: {
    activeBtn:
      "bg-[#14B8A6] text-white border-[#0D9488] shadow-md shadow-teal-200/80",
    inactiveBtn:
      "bg-teal-50 text-[#115E59] border-[#14B8A6]/45 hover:bg-teal-100/80 shadow-xs",
    activeSubTool: "bg-[#14B8A6] text-white border-[#0D9488] shadow-xs",
    kickerText: "text-[#0F766E]",
    dotInactive: "bg-[#14B8A6]",
    captionBox: "bg-teal-50/90 border-teal-300 text-[#1E293B]",
  },
  "Shape & Space": {
    activeBtn:
      "bg-[#F97316] text-white border-[#EA580C] shadow-md shadow-orange-200/80",
    inactiveBtn:
      "bg-orange-50 text-[#9A3412] border-[#F97316]/45 hover:bg-orange-100/80 shadow-xs",
    activeSubTool: "bg-[#F97316] text-white border-[#EA580C] shadow-xs",
    kickerText: "text-[#C2410C]",
    dotInactive: "bg-[#F97316]",
    captionBox: "bg-orange-50/90 border-orange-300 text-[#1E293B]",
  },
  "Handling Data": {
    activeBtn:
      "bg-[#8B5CF6] text-white border-[#7C3AED] shadow-md shadow-violet-200/80",
    inactiveBtn:
      "bg-violet-50 text-[#5B21B6] border-[#8B5CF6]/45 hover:bg-violet-100/80 shadow-xs",
    activeSubTool: "bg-[#8B5CF6] text-white border-[#7C3AED] shadow-xs",
    kickerText: "text-[#6D28D9]",
    dotInactive: "bg-[#8B5CF6]",
    captionBox: "bg-violet-50/90 border-violet-300 text-[#1E293B]",
  },
};

function formatMMSS(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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
  onSelectGroup,
  onSelectDay,
  onSelectTool,
  onChangeSubView,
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
  const activeStrandStyle = STRAND_CLASSROOM_STYLES[activeStrand];

  const resolvedVisualConfig: LessonVisualConfig | undefined = useMemo(() => {
    if (activeVisualConfig) return activeVisualConfig;
    if (activeDayLesson && activeDayLesson.recommendedTool === activeTool) {
      return activeDayLesson.visualConfig;
    }
    return undefined;
  }, [activeVisualConfig, activeDayLesson, activeTool]);

  const [whiteboardMode, setWhiteboardMode] = useState<WhiteboardMode>("off");
  // Lesson Notes slide-over drawer defaults to CLOSED on launch so the visual stays front and centre
  const [showLessonNotes, setShowLessonNotes] = useState<boolean>(false);

  // Guided 3-Part Session Flow states
  const [warmUpActive, setWarmUpActive] = useState<boolean>(false);
  const [showHandsOnPromptStrip, setShowHandsOnPromptStrip] = useState<boolean>(false);
  const [launchShowMeRequest, setLaunchShowMeRequest] = useState<{
    token: number;
    fullScreen?: boolean;
  } | null>(null);

  const dayIdx = Math.max(0, scheduledDays.indexOf(effectiveDay));

  const warmUpPlan = useMemo(() => {
    if (!activeGroup || !activeDayLesson) return null;
    return resolveWarmUpPlan(activeGroup, activeDayLesson, dayIdx);
  }, [activeGroup, activeDayLesson, dayIdx]);

  const handsOnPlan = useMemo(() => {
    if (!activeDayLesson) return null;
    return resolveHandsOnPlan(activeDayLesson);
  }, [activeDayLesson]);

  const showMeQuestion = useMemo(() => {
    if (!activeGroup || !activeDayLesson) return null;
    return resolveShowMeQuestion(activeGroup, activeDayLesson, activeQuestionBank);
  }, [activeGroup, activeDayLesson, activeQuestionBank]);

  // Classroom Countdown Timer state
  const [stageId, setStageId] = useState<TimerStage["id"]>("handson");
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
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

  function launchWarmUp() {
    setStageId("warmup");
    setSecondsLeft(5 * 60);
    setTimerRunning(false);
    setShowLessonNotes(false);
    setWarmUpActive(true);
    setShowHandsOnPromptStrip(false);
    setLaunchShowMeRequest(null);
    onChangeSubView("visual");
  }

  function launchHandsOn() {
    setStageId("handson");
    setSecondsLeft(15 * 60);
    setTimerRunning(false);
    setShowLessonNotes(false);
    setWarmUpActive(false);
    setShowHandsOnPromptStrip(true);
    setLaunchShowMeRequest(null);
    if (whiteboardMode === "full") setWhiteboardMode("off");
    onChangeSubView("visual");
    if (activeDayLesson) {
      onSelectTool(activeDayLesson.recommendedTool, activeDayLesson.visualConfig);
    }
  }

  function launchShowMe() {
    setStageId("showme");
    setSecondsLeft(5 * 60);
    setTimerRunning(false);
    setShowLessonNotes(false);
    setWarmUpActive(false);
    setShowHandsOnPromptStrip(false);
    onChangeSubView("questions");
    setLaunchShowMeRequest({ token: Date.now(), fullScreen: true });
  }

  function selectStage(stage: TimerStage) {
    if (stage.id === "warmup") {
      launchWarmUp();
    } else if (stage.id === "handson") {
      launchHandsOn();
    } else {
      launchShowMe();
    }
  }

  function handleGroupSwitch(groupId: string) {
    setWarmUpActive(false);
    setShowHandsOnPromptStrip(false);
    setLaunchShowMeRequest(null);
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
    setWarmUpActive(false);
    setShowHandsOnPromptStrip(false);
    setLaunchShowMeRequest(null);
    onSelectDay(day);
    if (activeGroup) {
      const lesson = getLessonForDay(activeGroup, day);
      onSelectTool(lesson.recommendedTool, lesson.visualConfig);
    }
  }

  function handleStrandSelect(strand: NIStrand) {
    if (whiteboardMode === "full") setWhiteboardMode("off");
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

  const totalBankCount = activeQuestionBank
    ? activeQuestionBank.warmupRetrieval.length +
      activeQuestionBank.coreFocus.length +
      activeQuestionBank.stretchReasoning.length
    : 0;

  const timerPct = Math.round(
    ((currentStage.seconds - secondsLeft) / currentStage.seconds) * 100
  );

  const isShowingLessonTool =
    activeDayLesson !== null && activeDayLesson.recommendedTool === activeTool;

  const isGeneratingMore =
    activeGroup !== null &&
    generatingQuestionsKey === `${activeGroup.id}:${effectiveDay}`;

  const shortTopicTag = activeDayLesson
    ? getShortTopicTag(activeDayLesson)
    : activeStrand;

  return (
    <ClassroomBackdrop className="p-3.5 sm:p-5 lg:p-6">
      <div className="space-y-4 text-[#1E293B] min-w-0 max-w-full">
        {/* Slim Pinned Active Lesson Header Bar (Visible across Visual, Questions & Lesson Notes) */}
        <div className="sticky top-2 z-20 bg-[#FFFBEB]/95 backdrop-blur-sm border-2 border-amber-200/95 rounded-2xl px-3.5 sm:px-5 py-3 shadow-md min-w-0 max-w-full">
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 min-w-0">
            {/* Left: Active Lesson Context (Day & Session · Lesson Title · Short Topic Tag) */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-[200px] flex-1">
              <div className="rounded-full bg-white p-0.5 shadow-2xs border border-amber-200 shrink-0 hidden sm:block">
                <SchoolBadge className="w-9 h-9 shrink-0" />
              </div>

              <div className="min-w-0 flex-1">
                {activeGroup && activeDayLesson ? (
                  <>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-extrabold">
                      <span className="text-[#0F766E] whitespace-nowrap">
                        {effectiveDay} · Session {sessionNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className="text-[#B45309] whitespace-nowrap">
                        {shortTopicTag}
                      </span>
                      <span aria-hidden="true" className="text-slate-400 hidden md:inline">
                        ·
                      </span>
                      <span className="text-slate-600 font-bold hidden md:inline truncate">
                        {activeGroup.name}
                      </span>
                    </div>
                    <h1
                      className="font-display text-base sm:text-lg lg:text-xl font-extrabold text-[#1E293B] truncate leading-tight"
                      title={activeDayLesson.title}
                    >
                      {activeDayLesson.title}
                    </h1>
                  </>
                ) : (
                  <h1 className="font-display text-lg font-extrabold text-[#1E293B]">
                    Lessons Whiteboard
                  </h1>
                )}
              </div>
            </div>

            {/* Right: Clean Sub-View Tabs: Visual | Questions | Lesson Notes + Quick Classroom Tools */}
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <div
                className="flex flex-wrap items-center gap-1 p-1 bg-white border-2 border-sky-200 rounded-2xl shadow-2xs max-w-full"
                role="tablist"
                aria-label="Lesson workspace sub-views"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSubView === "visual" && !warmUpActive}
                  onClick={() => {
                    setWarmUpActive(false);
                    onChangeSubView("visual");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
                    activeSubView === "visual" && !warmUpActive
                      ? "bg-[#1E293B] text-white shadow-sm"
                      : "text-[#1E293B] hover:bg-sky-50"
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  Visual
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSubView === "questions"}
                  onClick={() => {
                    setWarmUpActive(false);
                    onChangeSubView("questions");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
                    activeSubView === "questions"
                      ? "bg-[#1E293B] text-white shadow-sm"
                      : "text-[#1E293B] hover:bg-sky-50"
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  Questions
                  {totalBankCount > 0 && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        activeSubView === "questions"
                          ? "text-teal-300"
                          : "text-slate-500"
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
                    className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
                      showLessonNotes
                        ? "bg-[#0F766E] text-white shadow-sm"
                        : "text-[#0F766E] hover:bg-teal-50"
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

        {/* Clean Session Switcher & Classroom Countdown Timer Row */}
        <div className="bg-white/95 border-2 border-amber-200/80 rounded-2xl px-3.5 sm:px-4 py-3 shadow-xs space-y-2.5 min-w-0 max-w-full">
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 min-w-0">
            {/* Group Selector + Scheduled Day Selector */}
            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              {groups.length > 0 && (
                <select
                  value={activeGroup?.id ?? ""}
                  onChange={(e) => handleGroupSwitch(e.target.value)}
                  className="max-w-full min-w-0 px-3 py-2 rounded-xl border-2 border-sky-200 bg-[#FFFBEB]/60 font-display font-bold text-xs sm:text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  aria-label="Select support group"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id} className="bg-white text-[#1E293B]">
                      {g.name} ({g.timeSlot})
                    </option>
                  ))}
                </select>
              )}

              {activeGroup && (
                <div
                  className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-50 border border-sky-200 rounded-xl max-w-full"
                  role="group"
                  aria-label="Select scheduled session day"
                >
                  {scheduledDays.map((day, idx) => {
                    const active = day === effectiveDay;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleDaySwitch(day)}
                        className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all whitespace-nowrap ${
                          active
                            ? "bg-sky-600 text-white shadow-xs"
                            : "text-[#1E293B] hover:bg-sky-50"
                        }`}
                        title={`${WEEKDAY_FULL_LABELS[day]} · Session ${idx + 1}`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Compact Classroom Countdown Timer */}
            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              <div className="flex flex-wrap items-center gap-1.5">
                {TIMER_STAGES.map((st) => {
                  const isActiveStage = stageId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => selectStage(st)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-extrabold transition-all whitespace-nowrap ${
                        isActiveStage ? st.activePill : st.inactivePill
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 rounded-xl bg-slate-50/90 border border-sky-200 shrink-0">
                <Timer className="w-4 h-4 text-[#14B8A6] shrink-0" />
                <span
                  className={`font-mono text-lg sm:text-xl font-extrabold tabular-nums ${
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
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-white transition-all shadow-sm shrink-0 ${
                    timerRunning
                      ? "bg-[#F59E0B] hover:bg-[#D97706]"
                      : "bg-emerald-500 hover:bg-emerald-600"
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
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-sky-200 bg-white text-[#1E293B] flex items-center justify-center hover:bg-sky-50 transition-colors shrink-0"
                  aria-label="Reset timer"
                  title="Reset timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Slim Visual Timer Progress Bar */}
          <div className="w-full h-2 bg-sky-100 rounded-full overflow-hidden">
            <div
              style={{ width: `${timerPct}%` }}
              className={`h-full transition-all duration-500 rounded-full ${currentStage.progressFill}`}
            />
          </div>
        </div>

        {/* SUB-VIEW 1A: GUIDED STEP 01 — INTERACTIVE WARM-UP RETRIEVAL STAGE */}
        {activeSubView === "visual" &&
          warmUpActive &&
          activeGroup &&
          activeDayLesson &&
          warmUpPlan && (
            <InteractiveWarmUpStage
              sessionKey={`${activeGroup.id}:${effectiveDay}`}
              dayLabel={`${WEEKDAY_FULL_LABELS[effectiveDay]} · Session ${sessionNumber}`}
              topicTag={shortTopicTag}
              warmUpSummary={activeDayLesson.warmUp}
              plan={warmUpPlan}
              onContinueToHandsOn={launchHandsOn}
            />
          )}

        {/* SUB-VIEW 1B: FULL-WIDTH INTERACTIVE VISUAL & WHITEBOARD STAGE */}
        {activeSubView === "visual" && !warmUpActive && (
          <div className="space-y-4">
            {/* Compact Hands-On Activity Prompts Strip (shown when launched via 15m Hands-On or Pre-Load Visual) */}
            {showHandsOnPromptStrip && handsOnPlan && activeDayLesson && (
              <div className="bg-teal-50/95 border-2 border-teal-300 rounded-3xl px-4 sm:px-5 py-3.5 shadow-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#14B8A6] text-white text-xs font-extrabold whitespace-nowrap">
                      <Layers className="w-3.5 h-3.5" />
                      02 · Hands-On Concrete Activity
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold text-[#115E59]">
                      {formatMathUnits(
                        handsOnPlan.preloadCaption ||
                          activeDayLesson.visualSummary ||
                          activeDayLesson.title
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={launchShowMe}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F97316] text-white text-xs font-extrabold hover:bg-[#EA580C] transition-colors whitespace-nowrap"
                    >
                      Next: 5m Show-Me
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHandsOnPromptStrip(false)}
                      className="p-1.5 rounded-lg bg-white border border-teal-200 text-slate-500 hover:text-[#1E293B]"
                      aria-label="Hide Hands-On prompts"
                      title="Hide Hands-On prompts"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs sm:text-sm font-semibold text-[#1E293B] leading-relaxed">
                  {formatMathUnits(handsOnPlan.instructions)}
                </p>

                {handsOnPlan.keyPrompts && handsOnPlan.keyPrompts.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {handsOnPlan.keyPrompts.map((promptText, idx) => (
                      <span
                        key={idx}
                        className="text-xs font-bold text-[#0F766E] bg-white/90 border border-teal-200 rounded-xl px-3 py-1.5 leading-snug"
                      >
                        {formatMathUnits(promptText)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Colour-Coded CCEA 4-Strand Workspace Switcher + Whiteboard Mode Toggle */}
            <div className="bg-[#FFFBEB]/95 border-2 border-amber-200/90 rounded-3xl p-4 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* 4 Colour-Coded CCEA Strand Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {CCEA_STRANDS.map((strand) => {
                    const Icon = STRAND_ICONS[strand];
                    const style = STRAND_CLASSROOM_STYLES[strand];
                    const isSelectedStrand =
                      activeStrand === strand && whiteboardMode !== "full";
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
                      </button>
                    );
                  })}
                </div>

                {/* Digital Whiteboard Mode Toggle */}
                <div className="flex items-center gap-1 p-1 bg-white border-2 border-sky-200 rounded-2xl shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setWhiteboardMode("off")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                      whiteboardMode === "off"
                        ? "bg-[#1E293B] text-white shadow-xs"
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
                        ? "bg-[#1E293B] text-white shadow-xs"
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
                        ? "bg-[#1E293B] text-white shadow-xs"
                        : "text-[#1E293B] hover:bg-sky-50"
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    Full Whiteboard
                  </button>
                </div>
              </div>

              {/* Sub-Tools Strip for the Selected CCEA Strand */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-amber-200/80 rounded-2xl px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-xs font-extrabold mr-1 ${activeStrandStyle.kickerText}`}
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F59E0B] text-white text-xs font-extrabold hover:bg-[#D97706] shadow-xs whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Return to {effectiveDay} Visual (
                    {TOOL_SHORT_LABELS[activeDayLesson.recommendedTool]})
                  </button>
                )}
              </div>
            </div>

            {/* Full-Width Interactive Visual / Whiteboard Stage */}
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
                      ? "lg:col-span-7 bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-5 shadow-md"
                      : "bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-5 sm:p-7 shadow-md"
                  }
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-200/80">
                    <div>
                      <div
                        className={`text-xs font-extrabold ${activeStrandStyle.kickerText}`}
                      >
                        CCEA {activeStrand} Visualiser
                      </div>
                      <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1E293B]">
                        {TOOL_LABELS[activeTool]}
                      </h2>
                    </div>

                    {isShowingLessonTool &&
                      (resolvedVisualConfig?.caption ||
                        activeDayLesson?.visualSummary) && (
                        <div
                          className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold max-w-xl ${activeStrandStyle.captionBox}`}
                        >
                          <strong className={activeStrandStyle.kickerText}>
                            Pre-Loaded:
                          </strong>{" "}
                          {formatMathUnits(
                            resolvedVisualConfig?.caption ??
                              (activeDayLesson
                                ? formatVisualPreviewLabel(activeDayLesson)
                                : "")
                          )}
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
        )}

        {/* SUB-VIEW 2: DEDICATED FULL-SCREEN QUESTIONS PAGE */}
        {activeSubView === "questions" && activeGroup && activeQuestionBank && (
          <LessonQuestionsPage
            groupId={activeGroup.id}
            day={effectiveDay}
            bank={activeQuestionBank}
            generatingMore={isGeneratingMore}
            onGenerateMore={() =>
              onGenerateMoreQuestions(activeGroup.id, effectiveDay)
            }
            showMeQuestion={showMeQuestion}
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
          onLaunchShowMe={launchShowMe}
        />
      )}
    </ClassroomBackdrop>
  );
}
