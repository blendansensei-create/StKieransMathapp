import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Delete,
  History,
  Home,
  KeyRound,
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
import { NIStrand, StrandScores, YEAR_GROUP_META } from "../types";
import { formatUKDate } from "../utils/analytics";
import {
  DEFAULT_TEACHER_PIN,
  IpadSafetyLogEntry,
  ParsedJoinCode,
  appendIpadSafetyLog,
  buildIpadResultCodes,
  getTeacherPin,
  loadFrozenIpadResult,
  loadIpadSafetyLog,
  parsePupilJoinCode,
  saveFrozenIpadResult,
  verifyTeacherPin,
} from "../utils/ipadCheckIn";
import ClassroomBackdrop from "./ClassroomBackdrop";
import QuestionVisualAid from "./QuestionVisualAid";
import SchoolBadge from "./SchoolBadge";

interface PupilIpadModeProps {
  onExitToWelcome: () => void;
  onExitToTeacherHub: () => void;
}

const TOTAL_QUESTIONS = 12;
const STRAND_CYCLE: NIStrand[] = [
  "Number",
  "Measures",
  "Shape & Space",
  "Handling Data",
];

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
  onExitToWelcome,
  onExitToTeacherHub,
}: PupilIpadModeProps) {
  // Restore frozen result immediately if Safari was refreshed/reopened before Teacher PIN unlock
  const [frozenResult, setFrozenResult] = useState<IpadSafetyLogEntry | null>(
    loadFrozenIpadResult
  );
  const [safetyLog, setSafetyLog] = useState<IpadSafetyLogEntry[]>(loadIpadSafetyLog);

  // Join-Code-Only Entry Screen (ZERO class roster stored or shown on public pupil screen)
  const [joinCodeInput, setJoinCodeInput] = useState<string>("");
  const [joinCodeError, setJoinCodeError] = useState<string | null>(null);
  const [activeJoin, setActiveJoin] = useState<ParsedJoinCode | null>(null);

  const parsedJoinPreview = useMemo(
    () => parsePupilJoinCode(joinCodeInput),
    [joinCodeInput]
  );

  // Active static check-in state (ZERO Gemini API calls)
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

  // Teacher 6-Digit PIN & Teacher Controls modals
  const [pinModalPurpose, setPinModalPurpose] = useState<PinPurpose | null>(null);
  const [pinDraft, setPinDraft] = useState<string>("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [showTeacherControls, setShowTeacherControls] = useState<boolean>(false);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isDefaultPin = getTeacherPin() === DEFAULT_TEACHER_PIN;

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
    setPinDraft((prev) => (prev.length < 6 ? prev + digit : prev));
  }

  function handlePinBackspace() {
    setPinError(null);
    setPinDraft((prev) => prev.slice(0, -1));
  }

  function handlePinSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!verifyTeacherPin(pinDraft)) {
      setPinError("Incorrect 6-digit Teacher PIN. Please try again.");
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

  // Auto-submit when 6 digits are entered via touch keypad
  useEffect(() => {
    if (pinModalPurpose && pinDraft.length === 6) {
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
        setPinError("Incorrect 6-digit Teacher PIN. Please try again.");
        setPinDraft("");
      }
    }
  }, [pinDraft, pinModalPurpose]);

  function handleStartQuiz(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parsePupilJoinCode(joinCodeInput);
    if (!parsed) {
      setJoinCodeError(
        'Check the whiteboard for your full Pupil Join Code, like "ERIN-L-P5B" or "CALLUM-R-P4M".'
      );
      return;
    }

    setJoinCodeError(null);
    setActiveJoin(parsed);

    const startLvl = YEAR_GROUP_META[parsed.yearGroup].startDifficulty;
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
    if (!currentQuestion || !activeJoin || tappedIdx !== null) return;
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
        const startLvl = YEAR_GROUP_META[activeJoin.yearGroup].startDifficulty;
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
        const { code, detailedCode } = buildIpadResultCodes({
          nameToken: activeJoin.nameToken,
          correctCount,
          totalQuestions: TOTAL_QUESTIONS,
          yearGroup: activeJoin.yearGroup,
          assessmentType: activeJoin.assessmentType,
          strandCounts,
        });

        const entry: IpadSafetyLogEntry = {
          id: `ipad-${Date.now()}`,
          code,
          detailedCode,
          joinCode: activeJoin.joinCode,
          pupilFirstName: activeJoin.displayName,
          groupCode: activeJoin.periodTag,
          yearGroup: activeJoin.yearGroup,
          assessmentType: activeJoin.assessmentType,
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
    setJoinCodeInput("");
    setJoinCodeError(null);
    setActiveJoin(null);
    setAnswered([]);
    setCurrentQuestion(null);
    setTappedIdx(null);
    setShowTeacherControls(false);
    setScreen("entry");
  }

  function handleTeacherExitToWelcome() {
    saveFrozenIpadResult(null);
    setFrozenResult(null);
    setShowTeacherControls(false);
    onExitToWelcome();
  }

  function handleTeacherExitToHub() {
    saveFrozenIpadResult(null);
    setFrozenResult(null);
    setShowTeacherControls(false);
    onExitToTeacherHub();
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

  const allCodesText = safetyLog.map((e) => e.code).join("\n");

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
        {/* 1. PUPIL JOIN CODE ENTRY SCREEN (ZERO ROSTER ON PUBLIC SCREEN)  */}
        {/* =============================================================== */}
        {screen === "entry" && (
          <ClassroomBackdrop className="max-w-2xl w-full p-4 sm:p-7">
            <form
              onSubmit={handleStartQuiz}
              className="bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-6 sm:p-10 shadow-md space-y-6 text-[#1E293B]"
            >
              <div className="text-center space-y-2">
                <div className="text-xs font-extrabold text-[#0F766E]">
                  12 Visual Maths Puzzles
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B]">
                  Enter Your Pupil Join Code
                </h1>
                <p className="text-sm sm:text-base text-slate-600 font-medium max-w-md mx-auto">
                  Find your name on the whiteboard and type your Pupil Join Code below, then tap the green button to begin.
                </p>
              </div>

              {/* Single Pupil Join Code Input */}
              <div className="space-y-3">
                <label
                  htmlFor="ipad-pupil-join-code"
                  className="flex items-center gap-2 text-sm font-extrabold text-[#1E293B]"
                >
                  <KeyRound className="w-4 h-4 text-[#0F766E]" />
                  <span>Your Pupil Join Code from the Whiteboard</span>
                </label>

                <input
                  id="ipad-pupil-join-code"
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={joinCodeInput}
                  onChange={(e) => {
                    setJoinCodeInput(e.target.value.toUpperCase());
                    setJoinCodeError(null);
                  }}
                  placeholder="e.g. ERIN-L-P5B"
                  className="w-full px-5 py-4 rounded-2xl border-2 border-sky-200 bg-white font-mono text-2xl sm:text-3xl font-extrabold tracking-wider text-center uppercase text-[#1E293B] placeholder:text-slate-300 focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-teal-200 shadow-xs"
                />

                {/* Live Parsed Code Confirmation (Read purely from the code, zero roster data) */}
                {parsedJoinPreview ? (
                  <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-emerald-50 border-2 border-emerald-200 text-emerald-950 text-sm font-extrabold">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>{parsedJoinPreview.displayName}</span>
                    <span className="text-emerald-400">·</span>
                    <span>{YEAR_GROUP_META[parsedJoinPreview.yearGroup].label}</span>
                    <span className="text-emerald-400">·</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold">
                      {parsedJoinPreview.assessmentType === "Baseline"
                        ? "Baseline Test"
                        : "Monthly Check-In"}
                    </span>
                  </div>
                ) : (
                  <div className="text-center text-xs font-semibold text-slate-500">
                    Example codes:{" "}
                    <span className="font-mono font-bold text-slate-700">
                      ERIN-L-P5B
                    </span>{" "}
                    (Baseline) or{" "}
                    <span className="font-mono font-bold text-slate-700">
                      CALLUM-R-P4M
                    </span>{" "}
                    (Monthly)
                  </div>
                )}

                {joinCodeError && (
                  <p className="text-xs sm:text-sm font-bold text-rose-600 text-center">
                    {joinCodeError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={!parsedJoinPreview}
                className="w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none text-white font-display font-extrabold text-xl shadow-md shadow-emerald-200 transition-all active:scale-[0.99]"
              >
                <Play className="w-6 h-6 fill-current" />
                {parsedJoinPreview
                  ? `Start ${parsedJoinPreview.displayName}'s Maths Check-In`
                  : "Enter Join Code to Start"}
              </button>
            </form>
          </ClassroomBackdrop>
        )}

        {/* =============================================================== */}
        {/* 2. ACTIVE STATIC CHECK-IN QUESTIONS (ZERO GEMINI API CALLS)     */}
        {/* =============================================================== */}
        {screen === "quiz" && currentQuestion && activeJoin && (
          <ClassroomBackdrop className="max-w-4xl w-full p-4 sm:p-7">
            <div className="bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-6 sm:p-10 space-y-7 shadow-md text-[#1E293B]">
              {/* Bright Classroom Pupil Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#14B8A6] text-white font-display font-extrabold flex items-center justify-center text-lg shadow-sm">
                    {activeJoin.firstName.charAt(0).toUpperCase() || "P"}
                  </div>
                  <div>
                    <div className="font-display font-extrabold text-[#1E293B] text-lg sm:text-xl leading-tight">
                      {activeJoin.displayName}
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

                <span className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 font-mono text-xs font-extrabold text-slate-700 shadow-xs">
                  {activeJoin.joinCode}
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
            <div className="bg-[#FFFBEB] border-2 border-[#F59E0B]/80 rounded-3xl p-6 sm:p-11 text-center space-y-6 shadow-lg text-[#1E293B]">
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

              {/* Short High-Contrast Result Code Box — generous padding, responsive font, zero right clipping */}
              <div className="bg-emerald-50/70 border-4 border-emerald-500 rounded-3xl px-6 sm:px-10 py-6 sm:py-8 shadow-md space-y-2.5 max-w-full">
                <div className="text-xs font-extrabold tracking-wide text-emerald-900">
                  Teacher Result Code ·{" "}
                  {frozenResult.assessmentType === "Baseline"
                    ? "Baseline Test"
                    : "Monthly Check-In"}
                </div>
                <div className="w-full overflow-x-auto py-1">
                  <div className="text-2xl sm:text-3xl font-mono font-extrabold tracking-wider text-slate-950 whitespace-nowrap select-all px-2 inline-block">
                    {frozenResult.code}
                  </div>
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
      {/* TEACHER 6-DIGIT PIN MODAL                                         */}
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
              Enter your 6-digit Teacher PIN to{" "}
              {pinModalPurpose === "history"
                ? "view recent Result Codes saved on this iPad."
                : "reset this iPad for the next pupil or exit Pupil iPad Mode."}
              {isDefaultPin && (
                <span className="font-semibold text-slate-800">
                  {" "}
                  (Default PIN: {DEFAULT_TEACHER_PIN})
                </span>
              )}
            </p>

            {/* 6-dot PIN display */}
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="flex items-center justify-center gap-2 py-1">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-10 h-11 rounded-xl border-2 flex items-center justify-center font-mono text-xl font-extrabold ${
                      pinDraft.length > idx
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-slate-300 bg-slate-50 text-slate-300"
                    }`}
                  >
                    {pinDraft.length > idx ? "•" : ""}
                  </div>
                ))}
              </div>

              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={pinDraft}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setPinError(null);
                  setPinDraft(digits);
                }}
                placeholder="Type 6-digit PIN"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-center font-mono text-base tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                aria-label="6-digit Teacher PIN"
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
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                <div className="text-[11px] font-bold text-amber-900">
                  Current Pupil Result Code (Saved to iPad Log)
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-extrabold text-slate-900 whitespace-nowrap overflow-x-auto">
                    {frozenResult.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(frozenResult.code, frozenResult.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-950 hover:bg-amber-100 shrink-0"
                  >
                    {copiedId === frozenResult.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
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
                onClick={handleTeacherExitToHub}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-950 text-sm font-bold hover:bg-emerald-100"
              >
                <LogOut className="w-4 h-4" />
                Open Full Teacher Hub
              </button>

              <button
                type="button"
                onClick={handleTeacherExitToWelcome}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-bold hover:bg-slate-50"
              >
                <Home className="w-4 h-4" />
                Return to Welcome Screen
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
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl text-[#1E293B]">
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
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-mono text-sm font-extrabold text-slate-950 whitespace-nowrap overflow-x-auto">
                        {item.code}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {item.pupilFirstName} ·{" "}
                        {item.assessmentType ?? "Monthly"} ({item.yearGroup}) ·{" "}
                        {formatUKDate(item.dateIso)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyText(item.code, item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-100 shrink-0"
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
