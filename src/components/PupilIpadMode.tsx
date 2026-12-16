import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Delete,
  History,
  Lock,
  LogOut,
  Play,
  RotateCcw,
  ShieldCheck,
  Star,
  Tablet,
  X,
} from "lucide-react";
import { PTM_QUESTION_BANK, PTMQuestion } from "../data/questionBank";
import { NIStrand, StrandScores, YEAR_GROUP_META, YearGroup } from "../types";
import { formatUKDate } from "../utils/analytics";
import {
  IpadSafetyLogEntry,
  appendIpadSafetyLog,
  buildIpadResultCodes,
  loadFrozenIpadResult,
  loadIpadSafetyLog,
  saveFrozenIpadResult,
  verifyTeacherPin,
} from "../utils/ipadCheckIn";
import ClassroomBackdrop from "./ClassroomBackdrop";
import QuestionVisualAid from "./QuestionVisualAid";
import SchoolBadge from "./SchoolBadge";

export interface SafeIpadGroupOption {
  code: string;
  yearGroup: YearGroup;
}

interface PupilIpadModeProps {
  groupOptions: SafeIpadGroupOption[];
  onExitIpadMode: () => void;
}

const TOTAL_QUESTIONS = 12;
const STRAND_CYCLE: NIStrand[] = [
  "Number",
  "Measures",
  "Shape & Space",
  "Handling Data",
];
const ALL_YEAR_GROUPS: YearGroup[] = ["P2", "P3", "P4", "P5", "P6", "P7"];

const STRAND_PILL_STYLES: Record<NIStrand, string> = {
  Number: "bg-[#F59E0B] text-white",
  Measures: "bg-[#14B8A6] text-white",
  "Shape & Space": "bg-[#F97316] text-white",
  "Handling Data": "bg-[#8B5CF6] text-white",
};

interface AnsweredItem {
  question: PTMQuestion;
  correct: boolean;
}

function pickNextStaticQuestion(
  targetLevel: number,
  targetStrand: NIStrand,
  usedIds: Set<string>
): PTMQuestion {
  const exact = PTM_QUESTION_BANK.filter(
    (q) => q.level === targetLevel && q.strand === targetStrand && !usedIds.has(q.id)
  );
  if (exact.length > 0) return exact[0];

  const sameStrand = PTM_QUESTION_BANK.filter(
    (q) => q.strand === targetStrand && !usedIds.has(q.id)
  ).sort((a, b) => Math.abs(a.level - targetLevel) - Math.abs(b.level - targetLevel));
  if (sameStrand.length > 0) return sameStrand[0];

  const anyUnused = PTM_QUESTION_BANK.filter((q) => !usedIds.has(q.id)).sort(
    (a, b) => Math.abs(a.level - targetLevel) - Math.abs(b.level - targetLevel)
  );
  return anyUnused[0] ?? PTM_QUESTION_BANK[0];
}

type PinPurpose = "controls" | "history";

export default function PupilIpadMode({
  groupOptions,
  onExitIpadMode,
}: PupilIpadModeProps) {
  // Restore frozen result immediately if Safari was refreshed/reopened before Teacher PIN unlock
  const [frozenResult, setFrozenResult] = useState<IpadSafetyLogEntry | null>(
    loadFrozenIpadResult
  );
  const [safetyLog, setSafetyLog] = useState<IpadSafetyLogEntry[]>(loadIpadSafetyLog);

  // Entry screen fields (zero teacher pupil rosters shown)
  const [pupilFirstName, setPupilFirstName] = useState<string>("");
  const [selectedYearGroup, setSelectedYearGroup] = useState<YearGroup>(
    groupOptions[0]?.yearGroup ?? "P4"
  );
  const [selectedGroupCode, setSelectedGroupCode] = useState<string>(
    groupOptions[0]?.code ?? "P4"
  );
  const [nameError, setNameError] = useState<string | null>(null);

  // Active static check-in state (zero Gemini API calls)
  const [screen, setScreen] = useState<"entry" | "quiz" | "frozen">(() =>
    loadFrozenIpadResult() ? "frozen" : "entry"
  );
  const [currentDifficulty, setCurrentDifficulty] = useState<number>(3);
  const [consecCorrect, setConsecCorrect] = useState<number>(0);
  const [consecWrong, setConsecWrong] = useState<number>(0);
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());
  const [currentQuestion, setCurrentQuestion] = useState<PTMQuestion | null>(null);
  const [answered, setAnswered] = useState<AnsweredItem[]>([]);
  const [tappedIdx, setTappedIdx] = useState<number | null>(null);

  // Teacher PIN & Teacher Controls modals
  const [pinModalPurpose, setPinModalPurpose] = useState<PinPurpose | null>(null);
  const [pinDraft, setPinDraft] = useState<string>("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [showTeacherControls, setShowTeacherControls] = useState<boolean>(false);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Keep frozen result persisted across accidental reloads
  useEffect(() => {
    saveFrozenIpadResult(frozenResult);
  }, [frozenResult]);

  function openPinPrompt(purpose: PinPurpose) {
    setPinDraft("");
    setPinError(null);
    setPinModalPurpose(purpose);
  }

  function handlePinDigit(digit: string) {
    setPinError(null);
    setPinDraft((prev) => (prev.length < 4 ? prev + digit : prev));
  }

  function handlePinBackspace() {
    setPinError(null);
    setPinDraft((prev) => prev.slice(0, -1));
  }

  function handlePinSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!verifyTeacherPin(pinDraft)) {
      setPinError("Incorrect 4-digit Teacher PIN. Please try again.");
      setPinDraft("");
      return;
    }
    const purpose = pinModalPurpose;
    setPinModalPurpose(null);
    setPinDraft("");
    setPinError(null);
    if (purpose === "history") {
      setSafetyLog(loadIpadSafetyLog());
      setShowHistoryModal(true);
    } else {
      setShowTeacherControls(true);
    }
  }

  // Auto-submit when 4 digits are entered via touch keypad
  useEffect(() => {
    if (pinModalPurpose && pinDraft.length === 4) {
      if (verifyTeacherPin(pinDraft)) {
        const purpose = pinModalPurpose;
        setPinModalPurpose(null);
        setPinDraft("");
        setPinError(null);
        if (purpose === "history") {
          setSafetyLog(loadIpadSafetyLog());
          setShowHistoryModal(true);
        } else {
          setShowTeacherControls(true);
        }
      } else {
        setPinError("Incorrect 4-digit Teacher PIN. Please try again.");
        setPinDraft("");
      }
    }
  }, [pinDraft, pinModalPurpose]);

  function handleStartQuiz(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = pupilFirstName.trim();
    if (!cleaned) {
      setNameError("Please type your first name before starting.");
      return;
    }
    setNameError(null);

    const startLvl = YEAR_GROUP_META[selectedYearGroup].startDifficulty;
    const firstQ = pickNextStaticQuestion(startLvl, STRAND_CYCLE[0], new Set());

    setCurrentDifficulty(startLvl);
    setConsecCorrect(0);
    setConsecWrong(0);
    setUsedIds(new Set([firstQ.id]));
    setCurrentQuestion(firstQ);
    setAnswered([]);
    setTappedIdx(null);
    setFrozenResult(null);
    setScreen("quiz");
  }

  function handleAnswerTap(optionIndex: number) {
    if (!currentQuestion || tappedIdx !== null) return;
    setTappedIdx(optionIndex);

    const isCorrect = optionIndex === currentQuestion.correctIndex;
    const nextAnswered: AnsweredItem[] = [
      ...answered,
      { question: currentQuestion, correct: isCorrect },
    ];

    let nextLevel = currentDifficulty;
    let nextConsecCorrect = isCorrect ? consecCorrect + 1 : 0;
    let nextConsecWrong = isCorrect ? 0 : consecWrong + 1;

    if (nextConsecCorrect >= 2) {
      nextLevel = Math.min(6, currentDifficulty + 1);
      nextConsecCorrect = 0;
    } else if (nextConsecWrong >= 2) {
      nextLevel = Math.max(1, currentDifficulty - 1);
      nextConsecWrong = 0;
    }

    window.setTimeout(() => {
      setAnswered(nextAnswered);
      setCurrentDifficulty(nextLevel);
      setConsecCorrect(nextConsecCorrect);
      setConsecWrong(nextConsecWrong);
      setTappedIdx(null);

      if (nextAnswered.length >= TOTAL_QUESTIONS) {
        // Compute local static check-in results (ZERO Gemini API calls)
        const startLvl = YEAR_GROUP_META[selectedYearGroup].startDifficulty;
        const correctCount = nextAnswered.filter((a) => a.correct).length;
        const avgAttemptedLevel =
          nextAnswered.reduce((s, a) => s + a.question.level, 0) / nextAnswered.length;

        const accuracyComponent = (correctCount / TOTAL_QUESTIONS - 0.58) * 34;
        const levelBonus = (avgAttemptedLevel - startLvl) * 9;
        const scaledScore = Math.max(
          72,
          Math.min(128, Math.round(98 + accuracyComponent + levelBonus))
        );

        const strandCounts = {
          Number: { correct: 0, total: 0 },
          Measures: { correct: 0, total: 0 },
          "Shape & Space": { correct: 0, total: 0 },
          "Handling Data": { correct: 0, total: 0 },
        } as Record<NIStrand, { correct: number; total: number }>;

        nextAnswered.forEach((a) => {
          strandCounts[a.question.strand].total += 1;
          if (a.correct) strandCounts[a.question.strand].correct += 1;
        });

        const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 50);
        const strandScores: StrandScores = {
          Number: pct(strandCounts.Number.correct, strandCounts.Number.total),
          Measures: pct(strandCounts.Measures.correct, strandCounts.Measures.total),
          "Shape & Space": pct(
            strandCounts["Shape & Space"].correct,
            strandCounts["Shape & Space"].total
          ),
          "Handling Data": pct(
            strandCounts["Handling Data"].correct,
            strandCounts["Handling Data"].total
          ),
        };

        const calcProcessPct = (proc: "Fluency" | "Reasoning") => {
          const items = nextAnswered.filter((a) => a.question.process === proc);
          if (items.length === 0) return 50;
          return Math.round(
            (items.filter((a) => a.correct).length / items.length) * 100
          );
        };

        const dateIso = new Date().toISOString().slice(0, 10);
        const cleanFirstName = pupilFirstName.trim() || "Pupil";
        const { code, detailedCode } = buildIpadResultCodes({
          pupilFirstName: cleanFirstName,
          correctCount,
          totalQuestions: TOTAL_QUESTIONS,
          dateIso,
          strandCounts,
        });

        const entry: IpadSafetyLogEntry = {
          id: `ipad-${Date.now()}`,
          code,
          detailedCode,
          pupilFirstName: cleanFirstName,
          groupCode: selectedGroupCode,
          yearGroup: selectedYearGroup,
          correctCount,
          totalQuestions: TOTAL_QUESTIONS,
          dateIso,
          completedAt: new Date().toISOString(),
          strandCounts,
          strandScores,
          processScores: {
            Fluency: calcProcessPct("Fluency"),
            Reasoning: calcProcessPct("Reasoning"),
          },
          scaledScore,
          secureLevel: nextLevel,
        };

        // Immediately persist to iPad localStorage Safety Log + Frozen Lock State
        const updatedLog = appendIpadSafetyLog(entry);
        setSafetyLog(updatedLog);
        saveFrozenIpadResult(entry);
        setFrozenResult(entry);
        setScreen("frozen");
      } else {
        const nextStrand = STRAND_CYCLE[nextAnswered.length % STRAND_CYCLE.length];
        const nextQ = pickNextStaticQuestion(nextLevel, nextStrand, usedIds);
        const nextUsed = new Set(usedIds);
        nextUsed.add(nextQ.id);
        setUsedIds(nextUsed);
        setCurrentQuestion(nextQ);
      }
    }, 300);
  }

  function handleTeacherResetForNextPupil() {
    saveFrozenIpadResult(null);
    setFrozenResult(null);
    setPupilFirstName("");
    setAnswered([]);
    setCurrentQuestion(null);
    setTappedIdx(null);
    setShowTeacherControls(false);
    setScreen("entry");
  }

  function handleTeacherExitCompletely() {
    saveFrozenIpadResult(null);
    setFrozenResult(null);
    setShowTeacherControls(false);
    onExitIpadMode();
  }

  function handleCopyText(text: string, id: string) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 2000);
  }

  const allCodesText = safetyLog.map((e) => e.detailedCode).join("\n");

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#E6F4FE] via-[#F0F9FF] to-[#FEF9E7] text-[#1E293B] flex flex-col p-3 sm:p-6">
      {/* Subtle Top Strip: Crest + Locked iPad Station Indicator + Small Corner Teacher PIN Controls */}
      <div className="max-w-4xl w-full mx-auto mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="rounded-full bg-white p-0.5 border border-sky-200 shadow-xs shrink-0">
            <SchoolBadge className="w-9 h-9" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-sm sm:text-base font-extrabold text-[#1E293B]">
              St Kieran&apos;s Primary School
            </div>
            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F766E]">
              <Tablet className="w-3 h-3" />
              <span>Pupil iPad Mode · Offline Static Check-In</span>
            </div>
          </div>
        </div>

        {/* Small unobtrusive corner Teacher PIN triggers (never dismissible by pupils) */}
        <div className="flex items-center gap-2">
          {screen === "entry" && (
            <button
              type="button"
              onClick={() => openPinPrompt("history")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-sky-200/90 bg-white/80 text-[11px] font-bold text-slate-600 hover:text-[#1E293B] hover:bg-white shadow-xs transition-colors"
            >
              <History className="w-3.5 h-3.5 text-sky-600" />
              View Recent iPad Codes ({safetyLog.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => openPinPrompt("controls")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-300/80 bg-white/75 text-[11px] font-bold text-slate-600 hover:text-[#1E293B] hover:bg-white shadow-xs transition-colors"
          >
            <Lock className="w-3 h-3 text-slate-500" />
            Teacher Reset / Exit (PIN)
          </button>
        </div>
      </div>

      {/* Main Pupil Stage */}
      <main className="flex-1 flex items-center justify-center">
        {/* =============================================================== */}
        {/* 1. PUPIL NAME & GROUP CODE ENTRY SCREEN                         */}
        {/* =============================================================== */}
        {screen === "entry" && (
          <ClassroomBackdrop className="max-w-2xl w-full p-4 sm:p-7">
            <form
              onSubmit={handleStartQuiz}
              className="bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-6 sm:p-9 shadow-md space-y-6 text-[#1E293B]"
            >
              <div className="text-center space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 text-[#0F766E] text-xs font-extrabold border border-teal-200">
                  <SparkleBadge />
                  12 Visual Maths Puzzles
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
                  Ready for Your Maths Check-In?
                </h1>
                <p className="text-sm text-slate-600 font-medium">
                  Type your first name and pick your group code, then tap the green button to start.
                </p>
              </div>

              {/* First Name Input */}
              <div className="space-y-2">
                <label
                  htmlFor="ipad-pupil-first-name"
                  className="block text-sm font-extrabold text-[#1E293B]"
                >
                  1. What is your first name?
                </label>
                <input
                  id="ipad-pupil-first-name"
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  value={pupilFirstName}
                  onChange={(e) => {
                    setPupilFirstName(e.target.value);
                    setNameError(null);
                  }}
                  placeholder="Type your first name (e.g. Conor)"
                  className="w-full px-5 py-4 rounded-2xl border-2 border-sky-200 bg-white font-display text-xl sm:text-2xl font-bold text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-teal-200 shadow-xs"
                />
                {nameError && (
                  <p className="text-xs font-bold text-rose-600">{nameError}</p>
                )}
              </div>

              {/* Group Code or Year Group Picker (Zero pupil names or teacher records shown) */}
              <div className="space-y-2.5">
                <div className="text-sm font-extrabold text-[#1E293B]">
                  2. Pick your group code or year
                </div>

                {groupOptions.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {groupOptions.map((opt) => {
                      const active = selectedGroupCode === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            setSelectedGroupCode(opt.code);
                            setSelectedYearGroup(opt.yearGroup);
                          }}
                          className={`px-4 py-3 rounded-2xl border-2 text-left transition-all shadow-xs ${
                            active
                              ? "bg-[#14B8A6] text-white border-[#0D9488] shadow-md"
                              : "bg-white text-[#1E293B] border-sky-200 hover:bg-sky-50"
                          }`}
                        >
                          <div className="font-display font-extrabold text-sm sm:text-base">
                            {opt.code}
                          </div>
                          <div
                            className={`text-[11px] font-bold ${
                              active ? "text-teal-50" : "text-slate-500"
                            }`}
                          >
                            {YEAR_GROUP_META[opt.yearGroup].label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {ALL_YEAR_GROUPS.map((yg) => {
                    const active =
                      selectedYearGroup === yg &&
                      !groupOptions.some(
                        (g) => g.code === selectedGroupCode && g.yearGroup === yg
                      );
                    return (
                      <button
                        key={yg}
                        type="button"
                        onClick={() => {
                          setSelectedYearGroup(yg);
                          setSelectedGroupCode(yg);
                        }}
                        className={`px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold transition-all ${
                          active
                            ? "bg-[#F59E0B] text-white border-[#D97706] shadow-sm"
                            : "bg-white text-[#1E293B] border-amber-200 hover:bg-amber-50"
                        }`}
                      >
                        {yg}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-extrabold text-xl shadow-md shadow-emerald-200 transition-all active:scale-[0.99]"
              >
                <Play className="w-6 h-6 fill-current" />
                Start My Maths Check-In
              </button>
            </form>
          </ClassroomBackdrop>
        )}

        {/* =============================================================== */}
        {/* 2. ACTIVE STATIC CHECK-IN QUESTIONS (ZERO GEMINI API CALLS)     */}
        {/* =============================================================== */}
        {screen === "quiz" && currentQuestion && (
          <ClassroomBackdrop className="max-w-4xl w-full p-4 sm:p-7">
            <div className="bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-6 sm:p-10 space-y-7 shadow-md text-[#1E293B]">
              {/* Bright Classroom Pupil Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#14B8A6] text-white font-display font-extrabold flex items-center justify-center text-lg shadow-sm">
                    {pupilFirstName.trim().charAt(0).toUpperCase() || "P"}
                  </div>
                  <div>
                    <div className="font-display font-extrabold text-[#1E293B] text-lg sm:text-xl leading-tight">
                      {pupilFirstName.trim()}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <span className="text-xs font-bold text-slate-600">
                        Question {answered.length + 1} of {TOTAL_QUESTIONS}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shadow-xs ${
                          STRAND_PILL_STYLES[currentQuestion.strand]
                        }`}
                      >
                        {currentQuestion.strand}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 text-xs font-extrabold text-slate-600 shadow-xs">
                  {selectedGroupCode}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-3.5 bg-sky-100 border border-sky-200/80 rounded-full overflow-hidden">
                <div
                  style={{
                    width: `${Math.max(
                      8,
                      Math.round((answered.length / TOTAL_QUESTIONS) * 100)
                    )}%`,
                  }}
                  className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                />
              </div>

              {/* Question Prompt */}
              <div className="text-center">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B] leading-snug text-balance">
                  {currentQuestion.prompt}
                </h2>
              </div>

              {/* Static SVG Visual Prompt */}
              <div className="py-2 flex justify-center">
                <QuestionVisualAid visual={currentQuestion.visual} />
              </div>

              {/* Large Tap-Friendly Answer Pad */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {currentQuestion.options.map((opt, idx) => {
                  const isTapped = tappedIdx === idx;
                  return (
                    <button
                      key={`${currentQuestion.id}-${idx}`}
                      type="button"
                      onClick={() => handleAnswerTap(idx)}
                      className={`min-h-[78px] px-6 py-4 rounded-2xl border-2 font-display text-xl sm:text-2xl font-extrabold transition-all shadow-sm active:scale-[0.98] ${
                        isTapped
                          ? "bg-emerald-500 text-white border-emerald-600 scale-[0.99] shadow-md"
                          : "bg-white text-[#1E293B] border-sky-200 hover:border-[#14B8A6] hover:bg-sky-50/70"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </ClassroomBackdrop>
        )}

        {/* =============================================================== */}
        {/* 3. FROZEN RESULT CODE SCREEN (CANNOT DISMISS WITHOUT PIN)       */}
        {/* =============================================================== */}
        {screen === "frozen" && frozenResult && (
          <ClassroomBackdrop className="max-w-3xl w-full p-5 sm:p-8">
            <div className="bg-[#FFFBEB] border-2 border-[#F59E0B]/80 rounded-3xl p-7 sm:p-12 text-center space-y-6 shadow-lg text-[#1E293B]">
              <div className="w-24 h-24 mx-auto rounded-full bg-amber-100 border-4 border-[#F59E0B] flex items-center justify-center shadow-sm">
                <Star className="w-12 h-12 text-[#F59E0B] fill-[#F59E0B]" />
              </div>

              <div className="space-y-2">
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1E293B]">
                  Well Done, {frozenResult.pupilFirstName}!
                </h1>
                <p className="font-display text-xl sm:text-2xl font-bold text-[#0F766E]">
                  Show This Screen to Your Teacher
                </p>
              </div>

              {/* Giant High-Contrast Result Code Box */}
              <div className="bg-white border-4 border-[#14B8A6] rounded-3xl px-5 py-6 sm:px-8 sm:py-8 shadow-md space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-widest text-slate-500">
                  Teacher Result Code
                </div>
                <div className="font-mono text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-wide text-[#1E293B] break-all select-all">
                  {frozenResult.code}
                </div>
                <div className="pt-2 text-xs sm:text-sm font-mono font-bold text-slate-500 select-all">
                  Full strand code: {frozenResult.detailedCode}
                </div>
              </div>

              {/* Calm Locked Status — NO Finish / Close / Home / Start Again buttons */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-bold text-emerald-900">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Score saved safely on this iPad · Leave this screen open for your teacher
                </span>
              </div>
            </div>
          </ClassroomBackdrop>
        )}
      </main>

      {/* ================================================================= */}
      {/* TEACHER 4-DIGIT PIN MODAL                                         */}
      {/* ================================================================= */}
      {pinModalPurpose && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-5 shadow-xl text-[#1E293B]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-emerald-700" />
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  Teacher PIN Required
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPinModalPurpose(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close PIN modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Enter your 4-digit Teacher PIN to{" "}
              {pinModalPurpose === "history"
                ? "view recent Result Codes saved on this iPad."
                : "reset this iPad for the next pupil or exit Pupil iPad Mode."}{" "}
              <span className="font-semibold text-slate-800">(Default PIN: 1234)</span>
            </p>

            {/* 4-dot PIN display */}
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="flex items-center justify-center gap-3 py-1">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-mono text-2xl font-extrabold ${
                      pinDraft.length > idx
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-slate-300 bg-slate-50 text-slate-300"
                    }`}
                  >
                    {pinDraft.length > idx ? "•" : ""}
                  </div>
                ))}
              </div>

              {/* Hidden/accessible keyboard input for desktop or iPad keyboard users */}
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={pinDraft}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
                  setPinError(null);
                  setPinDraft(digits);
                }}
                placeholder="Type 4-digit PIN"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-center font-mono text-base tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                aria-label="4-digit Teacher PIN"
              />

              {pinError && (
                <p className="text-xs font-bold text-red-600 text-center">{pinError}</p>
              )}

              {/* Touch-Friendly Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handlePinDigit(d)}
                    className="py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono text-lg font-extrabold text-slate-900 active:scale-95"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPinDraft("")}
                  className="py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => handlePinDigit("0")}
                  className="py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono text-lg font-extrabold text-slate-900 active:scale-95"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handlePinBackspace}
                  className="py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700"
                  aria-label="Backspace"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* UNLOCKED TEACHER IPAD CONTROLS MODAL                              */}
      {/* ================================================================= */}
      {showTeacherControls && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl text-[#1E293B]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  Teacher iPad Controls
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTeacherControls(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {frozenResult && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                <div className="text-[11px] font-bold uppercase text-amber-900">
                  Current Pupil Result Code (Saved to iPad Log)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-extrabold text-slate-900">
                    {frozenResult.code}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(frozenResult.detailedCode, frozenResult.id)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-950 hover:bg-amber-100"
                  >
                    {copiedId === frozenResult.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Code
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleTeacherResetForNextPupil}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Screen for Next Pupil (Stay in iPad Mode)
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowTeacherControls(false);
                  setSafetyLog(loadIpadSafetyLog());
                  setShowHistoryModal(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-sky-300 bg-sky-50 text-sky-950 text-sm font-bold hover:bg-sky-100"
              >
                <History className="w-4 h-4 text-sky-700" />
                View Recent iPad Codes ({safetyLog.length})
              </button>

              <button
                type="button"
                onClick={handleTeacherExitCompletely}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-bold hover:bg-slate-50"
              >
                <LogOut className="w-4 h-4" />
                Exit Pupil iPad Mode (Return to Teacher Hub)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW RECENT IPAD CODES SAFETY LOG MODAL (PIN-PROTECTED)           */}
      {/* ================================================================= */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl text-[#1E293B]">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-emerald-700" />
                <div>
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    Recent iPad Result Codes (Safety Log)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Automatically stored in this iPad&apos;s browser even if Safari closes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {safetyLog.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No completed check-ins recorded on this iPad yet.
                </p>
              ) : (
                safetyLog.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="font-mono text-sm font-extrabold text-slate-950">
                        {item.code}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {item.detailedCode}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {item.pupilFirstName} · {item.groupCode} ({item.yearGroup}) ·{" "}
                        {formatUKDate(item.dateIso)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyText(item.detailedCode, item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-100"
                    >
                      {copiedId === item.id ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              {safetyLog.length > 0 ? (
                <button
                  type="button"
                  onClick={() => handleCopyText(allCodesText, "all")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
                >
                  {copiedId === "all" ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Copied All {safetyLog.length} Codes!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy All {safetyLog.length} Codes
                    </>
                  )}
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SparkleBadge() {
  return <span className="w-2 h-2 rounded-full bg-[#14B8A6] inline-block" />;
}
