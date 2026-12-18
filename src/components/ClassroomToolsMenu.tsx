import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Circle,
  Dices,
  Grid3X3,
  LayoutGrid,
  PenTool,
  RotateCcw,
  Shuffle,
  Sparkles,
  Square,
  Trash2,
  UserCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { SessionLogEntry, SupportGroup, Weekday } from "../types";
import WhiteboardInkOverlay, {
  BOARD_PEN_COLOURS,
  InkStroke,
  WhiteboardPenBar,
} from "./WhiteboardInkOverlay";

interface ClassroomToolsMenuProps {
  activeGroup: SupportGroup | null;
  sessionLogs: SessionLogEntry[];
  effectiveDay: Weekday;
}

type ToolModalType = null | "scratchpad" | "picker" | "manipulatives";
type ScratchpadBg = "plain" | "squared" | "dot";
type ManipTab = "counters" | "ten-frame" | "dice-spinner" | "number-square";

type CounterItem = { id: string; color: "red" | "yellow" | "blue" | "green" };

const COUNTER_COLOURS: Record<
  CounterItem["color"],
  { bg: string; border: string; label: string }
> = {
  red: { bg: "bg-rose-500", border: "border-rose-700", label: "Red" },
  yellow: { bg: "bg-amber-400", border: "border-amber-600", label: "Yellow" },
  blue: { bg: "bg-blue-500", border: "border-blue-700", label: "Blue" },
  green: { bg: "bg-emerald-500", border: "border-emerald-700", label: "Green" },
};

const SPINNER_PALETTE = [
  "#F59E0B",
  "#14B8A6",
  "#3B82F6",
  "#F97316",
  "#8B5CF6",
  "#10B981",
  "#EC4899",
  "#0EA5E9",
];

function DieFaceSvg({ value, maxFace }: { value: number; maxFace: 6 | 10 }) {
  if (maxFace === 10) {
    return (
      <div className="w-24 h-24 rounded-3xl bg-white border-4 border-[#1E293B] shadow-md flex items-center justify-center font-mono text-4xl font-extrabold text-[#1E293B]">
        {value}
      </div>
    );
  }
  const pips: Record<number, Array<[number, number]>> = {
    1: [[50, 50]],
    2: [
      [26, 26],
      [74, 74],
    ],
    3: [
      [26, 26],
      [50, 50],
      [74, 74],
    ],
    4: [
      [26, 26],
      [74, 26],
      [26, 74],
      [74, 74],
    ],
    5: [
      [26, 26],
      [74, 26],
      [50, 50],
      [26, 74],
      [74, 74],
    ],
    6: [
      [26, 24],
      [74, 24],
      [26, 50],
      [74, 50],
      [26, 76],
      [74, 76],
    ],
  };
  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 100 100"
      className="rounded-3xl bg-white border-4 border-[#1E293B] shadow-md"
      role="img"
      aria-label={`Die showing ${value}`}
    >
      {(pips[value] ?? pips[1]).map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="9.5" fill="#1E293B" />
      ))}
    </svg>
  );
}

export default function ClassroomToolsMenu({
  activeGroup,
  sessionLogs,
  effectiveDay,
}: ClassroomToolsMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ToolModalType>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // 1. Blank Scratchpad state
  const [scratchBg, setScratchBg] = useState<ScratchpadBg>("squared");
  const [penColor, setPenColor] = useState<string>(BOARD_PEN_COLOURS[0].hex);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [scratchStrokes, setScratchStrokes] = useState<InkStroke[]>([]);

  // 2. Random Pupil Picker state
  const [manualAbsentIds, setManualAbsentIds] = useState<Set<string>>(new Set());
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [currentPickedId, setCurrentPickedId] = useState<string | null>(null);
  const [spinningName, setSpinningName] = useState<string | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  // 3. On-Screen Manipulatives Pop-Out state
  const [manipTab, setManipTab] = useState<ManipTab>("counters");
  const [counters, setCounters] = useState<CounterItem[]>([
    { id: "c1", color: "red" },
    { id: "c2", color: "red" },
    { id: "c3", color: "red" },
    { id: "c4", color: "red" },
    { id: "c5", color: "red" },
    { id: "c6", color: "yellow" },
    { id: "c7", color: "yellow" },
    { id: "c8", color: "yellow" },
  ]);
  const [frameCount, setFrameCount] = useState<1 | 2>(2);
  const [frameCells, setFrameCells] = useState<Array<"empty" | "red" | "yellow">>(() =>
    Array.from({ length: 20 }, (_, i) => (i < 8 ? "red" : i < 13 ? "yellow" : "empty"))
  );
  const [diceCount, setDiceCount] = useState<1 | 2>(2);
  const [diceMax, setDiceMax] = useState<6 | 10>(6);
  const [diceValues, setDiceValues] = useState<[number, number]>([4, 3]);
  const [diceRolling, setDiceRolling] = useState(false);
  const [spinnerSides, setSpinnerSides] = useState<4 | 6 | 8>(6);
  const [spinnerAngle, setSpinnerAngle] = useState<number>(0);
  const [spinnerResult, setSpinnerResult] = useState<number>(1);
  const [spinnerSpinning, setSpinnerSpinning] = useState(false);
  const [squareHighlighted, setSquareHighlighted] = useState<Set<number>>(new Set());

  // Close dropdown on outside click
  useEffect(() => {
    if (!menuOpen) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  // Close active modal on Escape
  useEffect(() => {
    if (!activeModal) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveModal(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activeModal]);

  // Reset picker state when active group changes
  useEffect(() => {
    setPickedIds([]);
    setCurrentPickedId(null);
    setSpinningName(null);
    setManualAbsentIds(new Set());
  }, [activeGroup?.id, effectiveDay]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) window.clearInterval(spinTimerRef.current);
    };
  }, []);

  // Determine today's attendance from sessionLogs (if logged today)
  const todayIso = new Date().toISOString().slice(0, 10);
  const todayAttendanceLog = useMemo(() => {
    if (!activeGroup) return null;
    const groupLogs = sessionLogs.filter((l) => l.groupId === activeGroup.id);
    const exactToday = groupLogs.find((l) => l.date === todayIso);
    if (exactToday) return exactToday;
    // Also check if teacher logged for this weekday within the last 24h
    const matchingDay = groupLogs
      .filter((l) => l.sessionDay === effectiveDay)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (matchingDay) {
      const diffMs = Math.abs(
        new Date(todayIso).getTime() - new Date(matchingDay.date).getTime()
      );
      if (diffMs <= 24 * 60 * 60 * 1000) return matchingDay;
    }
    return null;
  }, [activeGroup, sessionLogs, todayIso, effectiveDay]);

  const loggedAbsentIds = useMemo(() => {
    if (!todayAttendanceLog) return new Set<string>();
    return new Set(
      todayAttendanceLog.pupilLogs
        .filter((pl) => pl.attendance === "Absent")
        .map((pl) => pl.pupilId)
    );
  }, [todayAttendanceLog]);

  const presentPupils = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.pupils.filter(
      (p) => !loggedAbsentIds.has(p.id) && !manualAbsentIds.has(p.id)
    );
  }, [activeGroup, loggedAbsentIds, manualAbsentIds]);

  const remainingPupils = useMemo(
    () => presentPupils.filter((p) => !pickedIds.includes(p.id)),
    [presentPupils, pickedIds]
  );

  function handlePickRandomPupil() {
    if (presentPupils.length === 0) return;
    let pool = remainingPupils;
    let resetRound = false;
    if (pool.length === 0) {
      pool = presentPupils;
      resetRound = true;
    }

    if (spinTimerRef.current !== null) {
      window.clearInterval(spinTimerRef.current);
      spinTimerRef.current = null;
    }

    const winner = pool[Math.floor(Math.random() * pool.length)];
    let ticks = 0;
    const totalTicks = pool.length === 1 ? 3 : 10;

    spinTimerRef.current = window.setInterval(() => {
      ticks += 1;
      const preview = pool[ticks % pool.length];
      setSpinningName(preview.name);
      if (ticks >= totalTicks) {
        if (spinTimerRef.current !== null) {
          window.clearInterval(spinTimerRef.current);
          spinTimerRef.current = null;
        }
        setSpinningName(null);
        setCurrentPickedId(winner.id);
        setPickedIds((prev) =>
          resetRound ? [winner.id] : [...prev, winner.id]
        );
      }
    }, 65);
  }

  function toggleManualAbsent(pupilId: string) {
    setManualAbsentIds((prev) => {
      const next = new Set(prev);
      if (next.has(pupilId)) next.delete(pupilId);
      else next.add(pupilId);
      return next;
    });
  }

  // Dice roller
  function rollDice() {
    setDiceRolling(true);
    let ticks = 0;
    const id = window.setInterval(() => {
      ticks += 1;
      const d1 = diceMax === 6 ? Math.floor(Math.random() * 6) + 1 : Math.floor(Math.random() * 10);
      const d2 = diceMax === 6 ? Math.floor(Math.random() * 6) + 1 : Math.floor(Math.random() * 10);
      setDiceValues([d1, d2]);
      if (ticks >= 8) {
        window.clearInterval(id);
        setDiceRolling(false);
      }
    }, 65);
  }

  // Spinner wheel
  function spinWheel() {
    if (spinnerSpinning) return;
    setSpinnerSpinning(true);
    const chosen = Math.floor(Math.random() * spinnerSides) + 1;
    const segAngle = 360 / spinnerSides;
    // Land segment `chosen` right under the top pointer (0 deg)
    const targetSegmentCenter = (chosen - 1) * segAngle + segAngle / 2;
    const extraSpins = 360 * (4 + Math.floor(Math.random() * 2));
    const currentMod = ((spinnerAngle % 360) + 360) % 360;
    const desiredMod = (360 - targetSegmentCenter) % 360;
    const delta = ((desiredMod - currentMod) + 360) % 360;
    setSpinnerAngle((prev) => prev + extraSpins + delta);

    window.setTimeout(() => {
      setSpinnerResult(chosen);
      setSpinnerSpinning(false);
    }, 1100);
  }

  function addCounters(color: CounterItem["color"], count = 1) {
    setCounters((prev) => [
      ...prev,
      ...Array.from({ length: count }, (_, i) => ({
        id: `ctr-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        color,
      })),
    ]);
  }

  function cycleCounterColor(id: string) {
    const order: CounterItem["color"][] = ["red", "yellow", "blue", "green"];
    setCounters((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, color: order[(order.indexOf(c.color) + 1) % order.length] }
          : c
      )
    );
  }

  function cycleFrameCell(index: number) {
    setFrameCells((prev) =>
      prev.map((val, idx) =>
        idx === index
          ? val === "empty"
            ? "red"
            : val === "red"
            ? "yellow"
            : "empty"
          : val
      )
    );
  }

  const activeFrameSlice = frameCells.slice(0, frameCount * 10);
  const frameRedCount = activeFrameSlice.filter((c) => c === "red").length;
  const frameYellowCount = activeFrameSlice.filter((c) => c === "yellow").length;

  const currentPickedPupil =
    activeGroup?.pupils.find((p) => p.id === currentPickedId) ?? null;

  return (
    <>
      {/* Compact Classroom Tools Dropdown Button */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
            menuOpen || activeModal
              ? "bg-[#1E293B] text-white border-[#1E293B] shadow-sm"
              : "bg-white text-[#1E293B] border-sky-200 hover:bg-sky-50"
          }`}
          title="Quick classroom tools: Scratchpad, Pupil Picker & Manipulatives"
        >
          <Wrench className="w-4 h-4 shrink-0" />
          Tools
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-72 bg-white border-2 border-slate-200 rounded-2xl shadow-xl p-2 z-40 space-y-1 text-left"
          >
            <div className="px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
              Quick Classroom Tools
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setActiveModal("scratchpad");
              }}
              className="w-full flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-teal-50 transition-colors text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-teal-100 text-[#0F766E] flex items-center justify-center shrink-0">
                <PenTool className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#1E293B]">
                  Blank Scratchpad
                </div>
                <div className="text-xs text-slate-500">
                  Plain, squared grid, or dot-grid board
                </div>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setActiveModal("picker");
              }}
              className="w-full flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-amber-50 transition-colors text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-[#B45309] flex items-center justify-center shrink-0">
                <Shuffle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#1E293B]">
                  Random Pupil Picker
                </div>
                <div className="text-xs text-slate-500">
                  Present pupils only · avoids repeats
                </div>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                setActiveModal("manipulatives");
              }}
              className="w-full flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-sky-50 transition-colors text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Dices className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#1E293B]">
                  On-Screen Manipulatives
                </div>
                <div className="text-xs text-slate-500">
                  Counters, 10-frame, dice/spinner &amp; 100-square
                </div>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* MODAL 1: BLANK SCRATCHPAD / WHITEBOARD */}
      {activeModal === "scratchpad" && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Blank Scratchpad Whiteboard"
        >
          <div className="bg-white border-2 border-slate-200 rounded-3xl shadow-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden text-[#1E293B]">
            {/* Scratchpad Header */}
            <div className="px-4 sm:px-6 py-3 bg-[#FFFBEB] border-b border-amber-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0F766E] text-white flex items-center justify-center">
                  <PenTool className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight">
                    Blank Classroom Scratchpad
                  </h2>
                  <p className="text-xs text-slate-600">
                    Draw with finger, stylus, or mouse — switch backgrounds anytime
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Background Switcher: Plain | Squared Grid | Dot Grid */}
                <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-300 rounded-xl">
                  {(
                    [
                      { id: "plain", label: "Plain", icon: Square },
                      { id: "squared", label: "Squared Grid", icon: Grid3X3 },
                      { id: "dot", label: "Dot Grid", icon: LayoutGrid },
                    ] as const
                  ).map((bg) => {
                    const Icon = bg.icon;
                    const active = scratchBg === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => setScratchBg(bg.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                          active
                            ? "bg-[#1E293B] text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {bg.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="p-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                  aria-label="Close scratchpad"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Pen Toolbar */}
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex justify-center shrink-0">
              <WhiteboardPenBar
                penColor={penColor}
                isEraser={isEraser}
                canUndo={scratchStrokes.length > 0}
                hasInk={scratchStrokes.length > 0}
                autoClearOnNext={false}
                onSelectColor={(hex) => {
                  setPenColor(hex);
                  setIsEraser(false);
                }}
                onToggleEraser={() => setIsEraser((e) => !e)}
                onUndo={() => setScratchStrokes((prev) => prev.slice(0, -1))}
                onClearInk={() => setScratchStrokes([])}
                onToggleAutoClear={() => {}}
                onStopWriting={() => setActiveModal(null)}
              />
            </div>

            {/* Full Interactive Drawing Canvas */}
            <div
              className={`relative flex-1 w-full select-none touch-none ${
                scratchBg === "squared"
                  ? "whiteboard-grid bg-[#FFFDF9]"
                  : scratchBg === "dot"
                  ? "whiteboard-dot-grid bg-[#FFFDF9]"
                  : "bg-white"
              }`}
            >
              <WhiteboardInkOverlay
                active={true}
                strokes={scratchStrokes}
                penColor={penColor}
                isEraser={isEraser}
                onAddStroke={(s) => setScratchStrokes((prev) => [...prev, s])}
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: RANDOM PUPIL PICKER */}
      {activeModal === "picker" && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Random Pupil Picker"
        >
          <div className="bg-white border-2 border-amber-200 rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden text-[#1E293B]">
            <div className="px-6 py-4 bg-[#FFFBEB] border-b border-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center">
                  <Shuffle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-extrabold leading-tight">
                    Random Pupil Picker
                  </h2>
                  <p className="text-xs text-slate-600">
                    {activeGroup ? activeGroup.name : "No group selected"} ·{" "}
                    {todayAttendanceLog
                      ? `Synced with today's attendance (${presentPupils.length} present)`
                      : `Tap any pupil below to mark absent (${presentPupils.length} in pool)`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-xl bg-white border border-amber-200 text-slate-600 hover:bg-amber-50"
                aria-label="Close pupil picker"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Spotlight Result Stage */}
              <div className="rounded-3xl bg-gradient-to-br from-[#FFFBEB] to-teal-50/70 border-2 border-amber-300 px-6 py-8 text-center space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                  {spinningName
                    ? "Selecting next contributor..."
                    : currentPickedPupil
                    ? "Selected Pupil"
                    : "Ready to Pick"}
                </div>
                <div className="font-display text-4xl sm:text-5xl font-extrabold text-[#1E293B] min-h-[56px] flex items-center justify-center">
                  {spinningName
                    ? spinningName
                    : currentPickedPupil
                    ? currentPickedPupil.name
                    : "Tap Pick Pupil"}
                </div>
                {currentPickedPupil && !spinningName && (
                  <div className="text-xs font-bold text-slate-600">
                    {currentPickedPupil.yearGroup} ·{" "}
                    {remainingPupils.length > 0
                      ? `${remainingPupils.length} pupil${remainingPupils.length === 1 ? "" : "s"} left in this round`
                      : "Everyone present has had a turn — next pick starts a fresh round!"}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={presentPupils.length === 0 || Boolean(spinningName)}
                  onClick={handlePickRandomPupil}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#0F766E] text-white font-display text-lg font-extrabold hover:bg-[#0D5F59] disabled:opacity-50 shadow-md transition-all"
                >
                  <Sparkles className="w-5 h-5" />
                  {remainingPupils.length === 0 && pickedIds.length > 0
                    ? "Start Fresh Round & Pick"
                    : "Pick Random Pupil"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPickedIds([]);
                    setCurrentPickedId(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-2xl border-2 border-slate-200 bg-white text-sm font-extrabold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset Pool
                </button>
              </div>

              {/* Present / Picked Roster Pills (tap to toggle present/absent if not logged) */}
              {activeGroup && activeGroup.pupils.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#0F766E]" />
                      Group Roster ({pickedIds.length}/{presentPupils.length} picked)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Click a name to toggle absent
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeGroup.pupils.map((pupil) => {
                      const isLoggedAbsent = loggedAbsentIds.has(pupil.id);
                      const isAbsent = isLoggedAbsent || manualAbsentIds.has(pupil.id);
                      const isPicked = pickedIds.includes(pupil.id);
                      const isCurrent = currentPickedId === pupil.id;
                      return (
                        <button
                          key={pupil.id}
                          type="button"
                          disabled={isLoggedAbsent}
                          onClick={() => toggleManualAbsent(pupil.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all ${
                            isAbsent
                              ? "bg-slate-100 border-slate-200 text-slate-400 line-through"
                              : isCurrent
                              ? "bg-amber-100 border-amber-500 text-amber-950 ring-2 ring-amber-300"
                              : isPicked
                              ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                              : "bg-white border-sky-200 text-[#1E293B] hover:bg-sky-50"
                          }`}
                          title={
                            isLoggedAbsent
                              ? "Marked Absent in today's Evaluation attendance"
                              : isAbsent
                              ? "Excluded as absent — click to include"
                              : "Click to mark absent for this picker session"
                          }
                        >
                          {!isAbsent && isPicked && (
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          {pupil.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ON-SCREEN MANIPULATIVES POP-OUT */}
      {activeModal === "manipulatives" && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="On-Screen Manipulatives Pop-Out"
        >
          <div className="bg-white border-2 border-sky-200 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-[#1E293B]">
            {/* Header & Tool Tabs */}
            <div className="px-5 py-3.5 bg-[#FFFBEB] border-b border-amber-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-extrabold mr-2">
                  Quick Manipulatives
                </h2>
                <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-sky-200 rounded-xl">
                  {(
                    [
                      { id: "counters", label: "Counters" },
                      { id: "ten-frame", label: "10-Frame" },
                      { id: "dice-spinner", label: "Dice & Spinner" },
                      { id: "number-square", label: "100-Square" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setManipTab(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                        manipTab === t.id
                          ? "bg-[#1E293B] text-white"
                          : "text-slate-700 hover:bg-sky-50"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-2 rounded-xl bg-white border border-amber-200 text-slate-600 hover:bg-amber-50"
                aria-label="Close manipulatives pop-out"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {/* TAB 1: COUNTERS */}
              {manipTab === "counters" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {(["red", "yellow", "blue", "green"] as const).map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => addCounters(col, 1)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border-2 border-slate-200 text-xs font-extrabold hover:bg-slate-50"
                        >
                          <span
                            className={`w-4 h-4 rounded-full border-2 ${COUNTER_COLOURS[col].bg} ${COUNTER_COLOURS[col].border}`}
                          />
                          +1 {COUNTER_COLOURS[col].label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => addCounters("red", 5)}
                        className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-extrabold text-rose-800 hover:bg-rose-100"
                      >
                        +5 Red
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-extrabold bg-slate-100 px-3 py-1.5 rounded-xl tabular-nums">
                        Total: {counters.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCounters([])}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-extrabold text-rose-800 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500">
                    Tap any counter to cycle its colour, or right-click (or double-tap) to remove it.
                  </p>

                  <div className="min-h-[260px] bg-[#FFFDF7] border-2 border-amber-200 rounded-3xl p-6 flex flex-wrap content-start gap-3">
                    {counters.length === 0 ? (
                      <div className="w-full h-48 flex items-center justify-center text-sm font-bold text-slate-400">
                        Add counters using the buttons above
                      </div>
                    ) : (
                      counters.map((c) => {
                        const style = COUNTER_COLOURS[c.color];
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => cycleCounterColor(c.id)}
                            onDoubleClick={() =>
                              setCounters((prev) => prev.filter((x) => x.id !== c.id))
                            }
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setCounters((prev) => prev.filter((x) => x.id !== c.id));
                            }}
                            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border-4 ${style.bg} ${style.border} shadow-sm hover:scale-105 active:scale-95 transition-transform flex items-center justify-center`}
                            title="Tap to change colour · Double-tap or right-click to remove"
                            aria-label={`${style.label} counter`}
                          >
                            <Circle className="w-5 h-5 text-white/30" />
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: INTERACTIVE 10-FRAME */}
              {manipTab === "ten-frame" && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFrameCount(1)}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold ${
                          frameCount === 1
                            ? "bg-[#1E293B] text-white border-[#1E293B]"
                            : "bg-white border-slate-300 text-slate-700"
                        }`}
                      >
                        Single 10-Frame
                      </button>
                      <button
                        type="button"
                        onClick={() => setFrameCount(2)}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold ${
                          frameCount === 2
                            ? "bg-[#1E293B] text-white border-[#1E293B]"
                            : "bg-white border-slate-300 text-slate-700"
                        }`}
                      >
                        Double 20-Frame
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm sm:text-base font-extrabold bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-xl tabular-nums">
                        {frameRedCount} + {frameYellowCount} ={" "}
                        {frameRedCount + frameYellowCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFrameCells(Array(20).fill("empty"))}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-extrabold text-rose-800 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 text-center">
                    Tap any square to cycle: Empty → Red → Yellow → Empty
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-6 py-2">
                    {Array.from({ length: frameCount }).map((_, fIdx) => (
                      <div
                        key={fIdx}
                        className="grid grid-cols-5 gap-2.5 p-4 bg-white border-4 border-[#1E293B] rounded-2xl shadow-sm"
                      >
                        {frameCells
                          .slice(fIdx * 10, fIdx * 10 + 10)
                          .map((cell, cIdx) => {
                            const absIdx = fIdx * 10 + cIdx;
                            return (
                              <button
                                key={absIdx}
                                type="button"
                                onClick={() => cycleFrameCell(absIdx)}
                                className="w-13 h-13 sm:w-16 sm:h-16 rounded-xl border-2 border-slate-300 bg-slate-50 hover:bg-amber-50/50 flex items-center justify-center transition-colors"
                                aria-label={`Frame cell ${absIdx + 1}: ${cell}`}
                              >
                                {cell === "red" && (
                                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-rose-500 border-3 border-rose-700 shadow-inner" />
                                )}
                                {cell === "yellow" && (
                                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-amber-400 border-3 border-amber-600 shadow-inner" />
                                )}
                              </button>
                            );
                          })}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: DICE & SPINNER */}
              {manipTab === "dice-spinner" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Dice Box */}
                  <div className="bg-[#FFFDF7] border-2 border-amber-200 rounded-3xl p-5 flex flex-col items-center justify-between gap-5">
                    <div className="w-full flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-base font-extrabold">
                        Classroom Dice
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDiceCount(diceCount === 1 ? 2 : 1)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-extrabold"
                        >
                          {diceCount === 1 ? "1 Die" : "2 Dice"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDiceMax(diceMax === 6 ? 10 : 6)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-extrabold"
                        >
                          {diceMax === 6 ? "1–6" : "0–9"}
                        </button>
                      </div>
                    </div>

                    <div
                      className={`flex items-center justify-center gap-5 py-3 transition-transform ${
                        diceRolling ? "scale-95 rotate-3" : ""
                      }`}
                    >
                      <DieFaceSvg value={diceValues[0]} maxFace={diceMax} />
                      {diceCount === 2 && (
                        <DieFaceSvg value={diceValues[1]} maxFace={diceMax} />
                      )}
                    </div>

                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#0F766E] tabular-nums">
                        Total:{" "}
                        {diceCount === 1
                          ? diceValues[0]
                          : diceValues[0] + diceValues[1]}
                      </span>
                      <button
                        type="button"
                        disabled={diceRolling}
                        onClick={rollDice}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-extrabold hover:bg-[#0D5F59] shadow-xs"
                      >
                        <Dices className="w-4 h-4" />
                        Roll Dice
                      </button>
                    </div>
                  </div>

                  {/* Spinner Box */}
                  <div className="bg-[#FFFDF7] border-2 border-sky-200 rounded-3xl p-5 flex flex-col items-center justify-between gap-4">
                    <div className="w-full flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-base font-extrabold">
                        Number Spinner
                      </span>
                      <div className="flex items-center gap-1">
                        {([4, 6, 8] as const).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              setSpinnerSides(n);
                              setSpinnerResult(1);
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold ${
                              spinnerSides === n
                                ? "bg-[#1E293B] text-white border-[#1E293B]"
                                : "bg-white border-slate-300 text-slate-700"
                            }`}
                          >
                            1–{n}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative flex items-center justify-center">
                      {/* Top Pointer Triangle */}
                      <div className="absolute -top-2.5 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-[#1E293B]" />
                      <svg
                        width="176"
                        height="176"
                        viewBox="0 0 200 200"
                        style={{
                          transform: `rotate(${spinnerAngle}deg)`,
                          transition: "transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)",
                        }}
                      >
                        {Array.from({ length: spinnerSides }).map((_, idx) => {
                          const seg = 360 / spinnerSides;
                          const a1 = ((idx * seg - 90) * Math.PI) / 180;
                          const a2 = (((idx + 1) * seg - 90) * Math.PI) / 180;
                          const x1 = 100 + 92 * Math.cos(a1);
                          const y1 = 100 + 92 * Math.sin(a1);
                          const x2 = 100 + 92 * Math.cos(a2);
                          const y2 = 100 + 92 * Math.sin(a2);
                          const mid = (((idx + 0.5) * seg - 90) * Math.PI) / 180;
                          const tx = 100 + 58 * Math.cos(mid);
                          const ty = 100 + 58 * Math.sin(mid) + 7;
                          return (
                            <g key={idx}>
                              <path
                                d={`M 100 100 L ${x1} ${y1} A 92 92 0 0 1 ${x2} ${y2} Z`}
                                fill={SPINNER_PALETTE[idx % SPINNER_PALETTE.length]}
                                stroke="#FFFFFF"
                                strokeWidth="3"
                              />
                              <text
                                x={tx}
                                y={ty}
                                textAnchor="middle"
                                className="fill-white font-mono text-[22px] font-extrabold"
                              >
                                {idx + 1}
                              </text>
                            </g>
                          );
                        })}
                        <circle cx="100" cy="100" r="16" fill="#1E293B" stroke="#FFFFFF" strokeWidth="3" />
                      </svg>
                    </div>

                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-extrabold text-[#B45309] tabular-nums">
                        Landed on: {spinnerSpinning ? "..." : spinnerResult}
                      </span>
                      <button
                        type="button"
                        disabled={spinnerSpinning}
                        onClick={spinWheel}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F59E0B] text-white text-sm font-extrabold hover:bg-[#D97706] shadow-xs"
                      >
                        <Sparkles className="w-4 h-4" />
                        Spin
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: 100-SQUARE */}
              {manipTab === "number-square" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[2, 5, 10].map((step) => (
                        <button
                          key={step}
                          type="button"
                          onClick={() => {
                            const next = new Set<number>();
                            for (let n = step; n <= 100; n += step) next.add(n);
                            setSquareHighlighted(next);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-extrabold text-[#92400E] hover:bg-amber-100"
                        >
                          Skip ×{step}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSquareHighlighted(new Set())}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-extrabold text-rose-800 hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear
                    </button>
                  </div>

                  <div className="grid grid-cols-10 gap-1 bg-slate-100 p-2 rounded-2xl border-2 border-slate-200">
                    {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => {
                      const active = squareHighlighted.has(n);
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            setSquareHighlighted((prev) => {
                              const next = new Set(prev);
                              if (next.has(n)) next.delete(n);
                              else next.add(n);
                              return next;
                            })
                          }
                          className={`h-9 sm:h-10 rounded-lg font-mono text-xs sm:text-sm font-extrabold tabular-nums transition-colors ${
                            active
                              ? "bg-[#0F766E] text-white shadow-xs"
                              : "bg-white text-[#1E293B] hover:bg-amber-50"
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
