import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Grid,
  Layers,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  SplitSquareHorizontal,
  Timer,
} from "lucide-react";
import {
  ManipulativeTool,
  SCHEDULE_DAYS,
  SupportGroup,
  TOOL_LABELS,
  WEEKDAY_FULL_LABELS,
  Weekday,
} from "../types";
import { getDefaultScheduledDay, getLessonForDay } from "../utils/analytics";
import SchoolBadge from "./SchoolBadge";
import {
  Base10MatTool,
  HundredSquareTool,
  PartWholeNumberLineTool,
  TenFramesTool,
} from "./projector/Manipulatives";
import WhiteboardPad from "./projector/WhiteboardPad";

interface ProjectorTabProps {
  groups: SupportGroup[];
  selectedGroupId: string | null;
  selectedDay: Weekday;
  activeTool: ManipulativeTool;
  onSelectGroup: (groupId: string) => void;
  onSelectDay: (day: Weekday) => void;
  onSelectTool: (tool: ManipulativeTool) => void;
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

function formatMMSS(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ProjectorTab({
  groups,
  selectedGroupId,
  selectedDay,
  activeTool,
  onSelectGroup,
  onSelectDay,
  onSelectTool,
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
      onSelectDay(nextDay);
      onSelectTool(getLessonForDay(activeGroup, nextDay).recommendedTool);
    }
  }, [activeGroup?.id, activeGroup?.schedule]);

  const activeDayLesson = useMemo(() => {
    if (!activeGroup) return null;
    return getLessonForDay(activeGroup, effectiveDay);
  }, [activeGroup, effectiveDay]);

  const [whiteboardMode, setWhiteboardMode] = useState<WhiteboardMode>("off");
  const [showLessonDrawer, setShowLessonDrawer] = useState<boolean>(false);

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
      onSelectDay(nextDay);
      onSelectTool(getLessonForDay(nextGroup, nextDay).recommendedTool);
    }
  }

  function handleDaySwitch(day: Weekday) {
    onSelectDay(day);
    if (activeGroup) {
      onSelectTool(getLessonForDay(activeGroup, day).recommendedTool);
    }
  }

  const timerPct = Math.round(
    ((currentStage.seconds - secondsLeft) / currentStage.seconds) * 100
  );

  return (
    <div className="space-y-5">
      {/* Top Kid-Friendly Projector Control Strip */}
      <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* School Badge + Group Selector + Scheduled Day Selector + Lesson Plan Peek */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 pr-2 border-r border-slate-200">
              <SchoolBadge className="w-11 h-11 shrink-0" />
              <div className="hidden sm:block leading-tight">
                <div className="font-display text-sm font-extrabold text-slate-900">
                  St Kieran&apos;s Primary School
                </div>
                <div className="text-[11px] font-semibold text-teal-700">
                  Projector Workspace
                </div>
              </div>
            </div>

            {groups.length > 0 && (
              <select
                value={activeGroup?.id ?? ""}
                onChange={(e) => handleGroupSwitch(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border-2 border-slate-300 bg-[#FFFDF7] font-display font-bold text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                aria-label="Select support group"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.timeSlot})
                  </option>
                ))}
              </select>
            )}

            {/* Specific Scheduled Session Day Selector */}
            {activeGroup && (
              <div
                className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl"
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
                          ? "bg-teal-700 text-white shadow-xs"
                          : "text-slate-700 hover:bg-white"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            )}

            {activeGroup && activeDayLesson && (
              <button
                type="button"
                onClick={() => setShowLessonDrawer((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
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
            )}
          </div>

          {/* Friendly Visual Countdown Timer */}
          <div className="flex flex-wrap items-center gap-2.5 bg-[#FFFDF7] border-2 border-slate-200 rounded-2xl px-3.5 py-2">
            <div className="flex items-center gap-1">
              {TIMER_STAGES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => selectStage(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    stageId === st.id
                      ? "bg-teal-700 text-white"
                      : "text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <Timer className="w-4 h-4 text-teal-700" />
              <span
                className={`font-mono text-2xl font-extrabold tabular-nums ${
                  secondsLeft === 0
                    ? "text-amber-600"
                    : secondsLeft <= 30
                    ? "text-red-600"
                    : "text-slate-950"
                }`}
              >
                {formatMMSS(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center hover:bg-teal-800"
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
                className="w-9 h-9 rounded-xl border border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-50"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Slim Visual Timer Progress Bar */}
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            style={{ width: `${timerPct}%` }}
            className="h-full bg-teal-600 transition-all duration-500"
          />
        </div>

        {/* Collapsible 3-Part Lesson Plan Drawer for Selected Day */}
        {showLessonDrawer && activeGroup && activeDayLesson && (
          <div className="pt-3 border-t border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-teal-800">
                  {WEEKDAY_FULL_LABELS[effectiveDay]} Session · {activeDayLesson.targetStrand} ·{" "}
                  {activeDayLesson.status}
                </span>
                <h3 className="font-display text-lg font-bold text-slate-950">
                  {activeDayLesson.title}
                </h3>
              </div>
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 max-w-xl">
                <strong>Focus:</strong> {activeDayLesson.focusReminder}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-teal-800 mb-1">
                  1. Warm-Up (5 mins)
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {activeDayLesson.warmUp}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-teal-800 mb-1">
                  2. Hands-On Activity (15 mins)
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {activeDayLesson.handsOnActivity}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-teal-800 mb-1">
                  3. Whiteboard Show-Me Check (5 mins)
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {activeDayLesson.showMeCheck}
                </p>
              </div>
            </div>

            {/* Quick Individual Pupil Targets for the Teacher at the Board */}
            {activeDayLesson.pupilDifferentiation &&
              activeDayLesson.pupilDifferentiation.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                  {activeDayLesson.pupilDifferentiation.map((diff) => (
                    <div
                      key={diff.pupilName}
                      className="p-3 rounded-xl bg-[#FFFDF7] border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-900">
                          {diff.pupilName}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-teal-800">
                          {diff.targetNumbers}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-snug">{diff.scaffold}</p>
                    </div>
                  ))}
                </div>
              )}
          </div>
        )}

        {/* Interactive Classroom Tools Switcher + Whiteboard Mode Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "hundred-square", label: "100-Square" },
                { id: "ten-frames", label: "Ten-Frames (10/20)" },
                { id: "base-10", label: "Base-10 Place Value" },
                { id: "part-whole-number-line", label: "Part-Whole & Number Line" },
              ] as Array<{ id: ManipulativeTool; label: string }>
            ).map((tool) => {
              const active = activeTool === tool.id && whiteboardMode !== "full";
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    onSelectTool(tool.id);
                    if (whiteboardMode === "full") setWhiteboardMode("off");
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 font-display font-bold text-sm transition-colors whitespace-nowrap ${
                    active
                      ? "bg-teal-700 text-white border-teal-700"
                      : "bg-[#FFFDF7] text-slate-800 border-slate-300 hover:border-teal-600"
                  }`}
                >
                  {tool.id === "hundred-square" ? (
                    <Grid className="w-4 h-4" />
                  ) : (
                    <Layers className="w-4 h-4" />
                  )}
                  {tool.label}
                </button>
              );
            })}
          </div>

          {/* Prominent Digital Whiteboard Toggle */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => setWhiteboardMode("off")}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                whiteboardMode === "off"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Tool Full
            </button>
            <button
              type="button"
              onClick={() => setWhiteboardMode("split")}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                whiteboardMode === "split"
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:text-slate-950"
              }`}
            >
              <SplitSquareHorizontal className="w-3.5 h-3.5" />
              Split Whiteboard
            </button>
            <button
              type="button"
              onClick={() => setWhiteboardMode("full")}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                whiteboardMode === "full"
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:text-slate-950"
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              Full Whiteboard
            </button>
          </div>
        </div>
      </div>

      {/* Main Projector Stage */}
      {whiteboardMode === "full" ? (
        <WhiteboardPad />
      ) : (
        <div
          className={
            whiteboardMode === "split"
              ? "grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch"
              : "w-full"
          }
        >
          <div
            className={
              whiteboardMode === "split"
                ? "xl:col-span-7 bg-[#FFFDF7] border-2 border-slate-200 rounded-3xl p-4 sm:p-5"
                : "bg-[#FFFDF7] border-2 border-slate-200 rounded-3xl p-5 sm:p-7"
            }
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                {TOOL_LABELS[activeTool]}
              </h2>
              {activeGroup && activeDayLesson && (
                <span className="text-xs font-semibold text-slate-600">
                  {WEEKDAY_FULL_LABELS[effectiveDay]} · {activeDayLesson.title}
                </span>
              )}
            </div>

            {activeTool === "hundred-square" && <HundredSquareTool />}
            {activeTool === "ten-frames" && <TenFramesTool />}
            {activeTool === "base-10" && <Base10MatTool />}
            {activeTool === "part-whole-number-line" && <PartWholeNumberLineTool />}
          </div>

          {whiteboardMode === "split" && (
            <div className="xl:col-span-5 flex flex-col">
              <WhiteboardPad compact />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
