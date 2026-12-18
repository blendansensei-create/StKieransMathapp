import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  History,
  Loader2,
  Play,
  Star,
  Tablet,
  Upload,
  Users,
  X,
} from "lucide-react";
import { PTM_QUESTION_BANK, PTMQuestion } from "../data/questionBank";
import {
  AssessmentType,
  NIStrand,
  PTMAssessmentRecord,
  Pupil,
  StrandScores,
  SupportGroup,
  WEEKDAY_FULL_LABELS,
  Weekday,
  YEAR_GROUP_META,
} from "../types";
import {
  formatUKDate,
  getAssessmentAccuracyPct,
  getPupilAssessments,
  getRagColour,
  getRagStatus,
} from "../utils/analytics";
import { TAB_THEMES } from "../utils/tabThemes";
import {
  buildAssessmentRecordFromIpadCode,
  buildGroupJoinCodes,
  loadIpadSafetyLog,
  parseIpadResultCodes,
} from "../utils/ipadCheckIn";
import ClassroomBackdrop from "./ClassroomBackdrop";
import QuestionVisualAid from "./QuestionVisualAid";

const KIOSK_STRAND_PILL: Record<NIStrand, string> = {
  Number: "bg-[#F59E0B] text-white",
  Measures: "bg-[#14B8A6] text-white",
  "Shape & Space": "bg-[#F97316] text-white",
  "Handling Data": "bg-[#8B5CF6] text-white",
};

interface AssessmentTabProps {
  groups: SupportGroup[];
  assessments: PTMAssessmentRecord[];
  onCompleteAssessment: (
    record: PTMAssessmentRecord,
    groupId: string
  ) => Promise<{ aiUpdated: boolean; updatedDays?: Weekday[]; aiError?: string }>;
  onImportIpadAssessments: (records: PTMAssessmentRecord[]) => void;
  onEnterIpadMode: () => void;
  onNavigateToPlanner: (groupId: string, day?: Weekday) => void;
}

const TOTAL_QUESTIONS = 12;
const STRAND_CYCLE: NIStrand[] = [
  "Number",
  "Measures",
  "Shape & Space",
  "Handling Data",
];

interface AnsweredItem {
  question: PTMQuestion;
  correct: boolean;
}

function pickNextQuestion(
  targetLevel: number,
  targetStrand: NIStrand,
  usedIds: Set<string>
): PTMQuestion {
  // 1. Exact level & strand
  const exact = PTM_QUESTION_BANK.filter(
    (q) => q.level === targetLevel && q.strand === targetStrand && !usedIds.has(q.id)
  );
  if (exact.length > 0) return exact[0];

  // 2. Nearest level in same strand
  const sameStrand = PTM_QUESTION_BANK.filter(
    (q) => q.strand === targetStrand && !usedIds.has(q.id)
  ).sort((a, b) => Math.abs(a.level - targetLevel) - Math.abs(b.level - targetLevel));
  if (sameStrand.length > 0) return sameStrand[0];

  // 3. Any unused question nearest level
  const anyUnused = PTM_QUESTION_BANK.filter((q) => !usedIds.has(q.id)).sort(
    (a, b) => Math.abs(a.level - targetLevel) - Math.abs(b.level - targetLevel)
  );
  return anyUnused[0] ?? PTM_QUESTION_BANK[0];
}

export default function AssessmentTab({
  groups,
  assessments,
  onCompleteAssessment,
  onImportIpadAssessments,
  onEnterIpadMode,
  onNavigateToPlanner,
}: AssessmentTabProps) {
  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id ?? "");
  const activeGroup =
    groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null;

  const [selectedPupilId, setSelectedPupilId] = useState<string>(
    activeGroup?.pupils[0]?.id ?? ""
  );
  const activePupil: Pupil | null =
    activeGroup?.pupils.find((p) => p.id === selectedPupilId) ??
    activeGroup?.pupils[0] ??
    null;

  const [checkInType, setCheckInType] = useState<AssessmentType>("Monthly");

  // Active assessment session state
  const [mode, setMode] = useState<"setup" | "active" | "celebration">("setup");
  const [currentDifficulty, setCurrentDifficulty] = useState<number>(2);
  const [consecCorrect, setConsecCorrect] = useState(0);
  const [consecWrong, setConsecWrong] = useState(0);
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());
  const [currentQuestion, setCurrentQuestion] = useState<PTMQuestion | null>(null);
  const [answered, setAnswered] = useState<AnsweredItem[]>([]);
  const [tappedIdx, setTappedIdx] = useState<number | null>(null);
  const [savedRecord, setSavedRecord] = useState<PTMAssessmentRecord | null>(null);
  const [aiStatus, setAiStatus] = useState<{
    loading: boolean;
    updated?: boolean;
    updatedDays?: Weekday[];
    error?: string;
  }>({ loading: false });

  const pupilHistory = useMemo(
    () => (activePupil ? getPupilAssessments(activePupil.id, assessments) : []),
    [activePupil, assessments]
  );

  // Whole-Group Classroom iPad Join Codes whiteboard display modal
  const [showGroupJoinBoard, setShowGroupJoinBoard] = useState<boolean>(false);
  const [copiedJoinBoard, setCopiedJoinBoard] = useState<boolean>(false);

  const groupJoinCodes = useMemo(
    () => (activeGroup ? buildGroupJoinCodes(activeGroup.pupils, checkInType) : []),
    [activeGroup, checkInType]
  );

  function handleCopyAllJoinCodes() {
    if (groupJoinCodes.length === 0) return;
    const text = groupJoinCodes
      .map(({ pupil, joinCode }) => `${pupil.name}: ${joinCode}`)
      .join("\n");
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedJoinBoard(true);
    window.setTimeout(() => setCopiedJoinBoard(false), 2000);
  }

  // Teacher iPad Result Code Importer state
  const [ipadCodesInput, setIpadCodesInput] = useState<string>("");
  const [ipadImportType, setIpadImportType] = useState<AssessmentType>("Monthly");
  const [manualPupilOverrides, setManualPupilOverrides] = useState<
    Record<string, string>
  >({});
  const [ipadImportNotice, setIpadImportNotice] = useState<string | null>(null);

  const allRosterPupils = useMemo(
    () =>
      groups.flatMap((g) =>
        g.pupils.map((p) => ({
          pupil: p,
          group: g,
        }))
      ),
    [groups]
  );

  const parsedIpadRows = useMemo(
    () => parseIpadResultCodes(ipadCodesInput, groups),
    [ipadCodesInput, groups]
  );

  const localIpadSafetyLogCount = useMemo(
    () => loadIpadSafetyLog().length,
    [ipadCodesInput, ipadImportNotice]
  );

  function handleLoadLocalIpadCodes() {
    const saved = loadIpadSafetyLog();
    if (saved.length === 0) return;
    setIpadCodesInput(saved.map((e) => e.code).join("\n"));
    setIpadImportNotice(null);
  }

  function handleImportIpadCodes() {
    const recordsToImport: PTMAssessmentRecord[] = [];
    parsedIpadRows.forEach((row, idx) => {
      if (row.error) return;
      const chosenPupilId = manualPupilOverrides[row.rowKey] ?? row.matchedPupilId;
      if (!chosenPupilId) return;
      const found = allRosterPupils.find((item) => item.pupil.id === chosenPupilId);
      if (!found) return;
      recordsToImport.push(
        buildAssessmentRecordFromIpadCode({
          row,
          pupil: found.pupil,
          fallbackAssessmentType: ipadImportType,
          indexOffset: idx,
        })
      );
    });

    if (recordsToImport.length === 0) return;
    onImportIpadAssessments(recordsToImport);
    setIpadCodesInput("");
    setManualPupilOverrides({});

    const baselineCount = recordsToImport.filter((r) => r.type === "Baseline").length;
    const monthlyCount = recordsToImport.filter((r) => r.type === "Monthly").length;
    const periodSummary =
      baselineCount > 0 && monthlyCount > 0
        ? `(${baselineCount} Baseline, ${monthlyCount} Monthly)`
        : baselineCount > 0
          ? "Baseline"
          : "Monthly";

    setIpadImportNotice(
      `Imported ${recordsToImport.length} iPad ${periodSummary} check-in ${
        recordsToImport.length === 1 ? "result" : "results"
      } into your class file.`
    );
  }

  const readyToImportCount = parsedIpadRows.filter((row) => {
    if (row.error) return false;
    const chosenId = manualPupilOverrides[row.rowKey] ?? row.matchedPupilId;
    return Boolean(chosenId);
  }).length;

  function startCheckIn() {
    if (!activePupil) return;
    const startLvl = YEAR_GROUP_META[activePupil.yearGroup].startDifficulty;
    const firstStrand = STRAND_CYCLE[0];
    const firstQ = pickNextQuestion(startLvl, firstStrand, new Set());

    setCurrentDifficulty(startLvl);
    setConsecCorrect(0);
    setConsecWrong(0);
    setUsedIds(new Set([firstQ.id]));
    setCurrentQuestion(firstQ);
    setAnswered([]);
    setTappedIdx(null);
    setSavedRecord(null);
    setAiStatus({ loading: false });
    setMode("active");
  }

  function handleAnswerTap(optionIndex: number) {
    if (!currentQuestion || !activePupil || !activeGroup || tappedIdx !== null) return;
    setTappedIdx(optionIndex);

    const isCorrect = optionIndex === currentQuestion.correctIndex;
    const nextAnswered: AnsweredItem[] = [
      ...answered,
      { question: currentQuestion, correct: isCorrect },
    ];

    // Adaptive branching: 2 right -> step up; 2 wrong -> step down gently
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

    setTimeout(async () => {
      setAnswered(nextAnswered);
      setCurrentDifficulty(nextLevel);
      setConsecCorrect(nextConsecCorrect);
      setConsecWrong(nextConsecWrong);
      setTappedIdx(null);

      if (nextAnswered.length >= TOTAL_QUESTIONS) {
        // Compute PTM-style results
        const startLvl = YEAR_GROUP_META[activePupil.yearGroup].startDifficulty;
        const correctCount = nextAnswered.filter((a) => a.correct).length;
        const avgAttemptedLevel =
          nextAnswered.reduce((s, a) => s + a.question.level, 0) / nextAnswered.length;

        // PTM-style standardised indicator centred around 100 (range 72–128)
        const accuracyComponent = (correctCount / TOTAL_QUESTIONS - 0.58) * 34;
        const levelBonus = (avgAttemptedLevel - startLvl) * 9;
        const scaledScore = Math.max(
          72,
          Math.min(128, Math.round(98 + accuracyComponent + levelBonus))
        );

        const calcStrandPct = (strand: NIStrand) => {
          const items = nextAnswered.filter((a) => a.question.strand === strand);
          if (items.length === 0) return 50;
          const hits = items.filter((a) => a.correct).length;
          return Math.round((hits / items.length) * 100);
        };

        const strandScores: StrandScores = {
          Number: calcStrandPct("Number"),
          Measures: calcStrandPct("Measures"),
          "Shape & Space": calcStrandPct("Shape & Space"),
          "Handling Data": calcStrandPct("Handling Data"),
        };

        const calcProcessPct = (proc: "Fluency" | "Reasoning") => {
          const items = nextAnswered.filter((a) => a.question.process === proc);
          if (items.length === 0) return 50;
          const hits = items.filter((a) => a.correct).length;
          return Math.round((hits / items.length) * 100);
        };

        const missedTopics = nextAnswered
          .filter((a) => !a.correct)
          .map((a) => `${a.question.strand} (${a.question.process}): ${a.question.prompt.slice(0, 65)}`);

        const calcStrandHits = (strand: NIStrand) =>
          nextAnswered.filter((a) => a.question.strand === strand && a.correct).length;

        const record: PTMAssessmentRecord = {
          id: `asm-${Date.now()}`,
          pupilId: activePupil.id,
          type: checkInType,
          date: new Date().toISOString().slice(0, 10),
          ptmEquivalent: YEAR_GROUP_META[activePupil.yearGroup].ptmLevel,
          scaledScore,
          secureLevel: nextLevel,
          correctCount,
          totalQuestions: TOTAL_QUESTIONS,
          strandScores,
          strandCounts: {
            N: calcStrandHits("Number"),
            M: calcStrandHits("Measures"),
            S: calcStrandHits("Shape & Space"),
            D: calcStrandHits("Handling Data"),
          },
          processScores: {
            Fluency: calcProcessPct("Fluency"),
            Reasoning: calcProcessPct("Reasoning"),
          },
          source: "Teacher Entry",
          missedTopics,
        };

        setSavedRecord(record);
        setMode("celebration");
        setAiStatus({ loading: true });

        const aiResult = await onCompleteAssessment(record, activeGroup.id);
        setAiStatus({
          loading: false,
          updated: aiResult.aiUpdated,
          updatedDays: aiResult.updatedDays,
          error: aiResult.aiError,
        });
      } else {
        const nextStrand = STRAND_CYCLE[nextAnswered.length % STRAND_CYCLE.length];
        const nextQ = pickNextQuestion(nextLevel, nextStrand, usedIds);
        const nextUsed = new Set(usedIds);
        nextUsed.add(nextQ.id);
        setUsedIds(nextUsed);
        setCurrentQuestion(nextQ);
      }
    }, 320);
  }

  if (!activeGroup) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto space-y-4">
        <h2 className="text-xl font-bold text-slate-900">No Support Groups Found</h2>
        <p className="text-sm text-slate-600">
          Add a group and pupils in the Planner tab first to run Baseline or Monthly PTM-style check-ins, or launch Pupil iPad Mode directly on a classroom iPad.
        </p>
        <button
          type="button"
          onClick={onEnterIpadMode}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-bold hover:bg-amber-700"
        >
          <Tablet className="w-4 h-4" />
          Pupil iPad Mode
        </button>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE KID-FRIENDLY ASSESSMENT KIOSK SCREEN (Bright Classroom Theme)
  // =========================================================================
  if (mode === "active" && currentQuestion && activePupil) {
    const qNumber = answered.length + 1;
    const progressPct = Math.round(((qNumber - 1) / TOTAL_QUESTIONS) * 100);
    const strandPillClass =
      KIOSK_STRAND_PILL[currentQuestion.strand] ?? "bg-[#F59E0B] text-white";

    return (
      <ClassroomBackdrop className="max-w-4xl mx-auto p-4 sm:p-7">
        <div className="bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-6 sm:p-10 space-y-7 shadow-md text-[#1E293B]">
          {/* Bright Primary Classroom Kiosk Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#14B8A6] text-white font-display font-extrabold flex items-center justify-center text-lg shadow-sm">
                {activePupil.name.charAt(0)}
              </div>
              <div>
                <div className="font-display font-extrabold text-[#1E293B] text-lg sm:text-xl leading-tight">
                  {activePupil.name}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <span className="text-xs font-bold text-slate-600">
                    Question {qNumber} of {TOTAL_QUESTIONS}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shadow-xs ${strandPillClass}`}
                  >
                    {currentQuestion.strand}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode("setup")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-sky-200 bg-white text-xs font-extrabold text-[#1E293B] hover:bg-sky-50 shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Teacher Exit
            </button>
          </div>

          {/* Friendly Progress Bar */}
          <div className="w-full h-3.5 bg-sky-100 border border-sky-200/80 rounded-full overflow-hidden">
            <div
              style={{ width: `${Math.max(8, progressPct)}%` }}
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
            />
          </div>

          {/* Question Prompt */}
          <div className="text-center space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1E293B] leading-snug text-balance">
              {currentQuestion.prompt}
            </h2>
          </div>

          {/* Clean Visual Prompt */}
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
                  className={`min-h-[76px] px-6 py-4 rounded-2xl border-2 font-display text-xl sm:text-2xl font-extrabold transition-all shadow-sm active:scale-[0.98] ${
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
    );
  }

  // =========================================================================
  // CELEBRATION + TEACHER SUMMARY SCREEN
  // =========================================================================
  if (mode === "celebration" && savedRecord && activePupil) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Kid-Friendly Classroom Celebration Card */}
        <ClassroomBackdrop className="p-4 sm:p-6">
          <div className="bg-[#FFFBEB] border-2 border-amber-200/90 rounded-3xl p-8 sm:p-10 text-center space-y-4 shadow-md text-[#1E293B]">
            <div className="w-20 h-20 mx-auto rounded-full bg-amber-100 border-4 border-[#F59E0B] flex items-center justify-center shadow-sm">
              <Star className="w-10 h-10 text-[#F59E0B] fill-[#F59E0B]" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1E293B]">
              Brilliant Work, {activePupil.name}!
            </h2>
            <p className="text-base font-medium text-slate-700 max-w-md mx-auto">
              You finished all {savedRecord.totalQuestions} maths puzzles. Give yourself a big thumbs up and hand the screen back to your teacher!
            </p>
          </div>
        </ClassroomBackdrop>

        {/* AI Update Status */}
        <div className="bg-white border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-sm">
            {aiStatus.loading ? (
              <>
                <Loader2 className="w-5 h-5 text-amber-600 animate-spin shrink-0" />
                <span className="font-medium text-slate-700">
                  Sending {activePupil.name}&apos;s error patterns to Gemini to adapt {activeGroup.name}&apos;s remaining weekly lessons...
                </span>
              </>
            ) : aiStatus.updated ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="font-medium text-emerald-900">
                  Saved! Gemini adapted {activeGroup.name}&apos;s remaining upcoming lessons
                  {aiStatus.updatedDays && aiStatus.updatedDays.length > 0
                    ? ` (${aiStatus.updatedDays.map((d) => WEEKDAY_FULL_LABELS[d]).join(", ")})`
                    : ""}{" "}
                  with individual prompts for {activePupil.name}.
                </span>
              </>
            ) : (
              <>
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                <span className="font-medium text-amber-900">
                  Check-in saved locally. Gemini planner update did not complete: {aiStatus.error}
                </span>
              </>
            )}
          </div>
          {!aiStatus.loading && (
            <button
              type="button"
              onClick={() => onNavigateToPlanner(activeGroup.id, aiStatus.updatedDays?.[0])}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 whitespace-nowrap shrink-0"
            >
              View Adapted Plan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Teacher PTM-Style Summary Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Teacher Summary · {savedRecord.type} Check-in · {formatUKDate(savedRecord.date)}
              </p>
              <h3 className="text-xl font-bold text-slate-900">
                {activePupil.name} — {savedRecord.ptmEquivalent} Adaptive Check-In
              </h3>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-3xl font-extrabold text-teal-800 font-mono">
                {getAssessmentAccuracyPct(savedRecord)}%
              </div>
              <div className="text-xs text-slate-500">
                {savedRecord.correctCount}/{savedRecord.totalQuestions} Correct (Indicator {savedRecord.scaledScore})
              </div>
            </div>
          </div>

          {/* Strand Breakdown */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-600">
              CCEA NI Curriculum Strand Breakdown
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.entries(savedRecord.strandScores) as Array<[NIStrand, number]>).map(
                ([strand, pct]) => {
                  const rag = getRagStatus(pct);
                  const c = getRagColour(rag);
                  return (
                    <div
                      key={strand}
                      className={`p-3.5 rounded-lg border ${c.bg} ${c.border} flex items-center justify-between`}
                    >
                      <div>
                        <div className="font-semibold text-sm text-slate-900">{strand}</div>
                        <div className={`text-xs font-semibold ${c.text}`}>{rag}</div>
                      </div>
                      <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {pct}%
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          {/* Process Split */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  Fluency in Facts &amp; Procedures
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {getRagStatus(savedRecord.processScores.Fluency)}
                </div>
              </div>
              <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                {savedRecord.processScores.Fluency}%
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">
                  Conceptual Understanding &amp; Reasoning
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {getRagStatus(savedRecord.processScores.Reasoning)}
                </div>
              </div>
              <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                {savedRecord.processScores.Reasoning}%
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setMode("setup")}
              className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Done — Return to Check-in Launcher
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TEACHER CHECK-IN LAUNCHER VIEW
  // =========================================================================
  const theme = TAB_THEMES.assessment;

  return (
    <div className="space-y-8">
      {/* Warm Amber / Ochre Workspace Header Banner */}
      <div
        className={`rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${theme.bannerClasses}`}
      >
        <div>
          <p className={`text-xs font-semibold mb-1 ${theme.bannerKicker}`}>
            GL Assessment PTM 6–11 Structure · Baseline &amp; Monthly Progress Check-Ins Only
          </p>
          <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${theme.bannerTitle}`}>
            PTM-Style Adaptive Assessment
          </h1>
        </div>

        <button
          type="button"
          onClick={onEnterIpadMode}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-amber-950 font-display font-bold text-sm hover:bg-amber-50 shadow-sm transition-colors whitespace-nowrap shrink-0"
          title="Lock this iPad into Pupil iPad Mode (hides all teacher tabs, records, and AI controls behind your 6-digit Teacher PIN)"
        >
          <Tablet className="w-4 h-4 text-amber-700" />
          Pupil iPad Mode
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Launcher Config */}
        <div className="lg:col-span-7 bg-white border border-amber-200/80 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Launch a Pupil Check-In (12 Visual Questions)
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Questions start calibrated to the pupil&apos;s NI Year Group and adapt gently: 2 correct in a row steps up difficulty; 2 incorrect steps down to pinpoint their secure level without frustration.
            </p>
          </div>

          {/* Group Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              1. Select Support Group
            </label>
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setSelectedGroupId(g.id);
                    setSelectedPupilId(g.pupils[0]?.id ?? "");
                  }}
                  className={`px-3.5 py-2.5 rounded-lg border text-sm font-semibold transition-colors ${
                    activeGroup.id === g.id
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-amber-50 hover:border-amber-300"
                  }`}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>

          {/* Pupil Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              2. Select Pupil
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {activeGroup.pupils.map((p) => {
                const selected = activePupil?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPupilId(p.id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? "bg-amber-50 border-amber-600 text-amber-950"
                        : "bg-white border-slate-200 text-slate-800 hover:bg-amber-50/50"
                    }`}
                  >
                    <div className="font-bold text-sm">{p.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {YEAR_GROUP_META[p.yearGroup].label} ·{" "}
                      {YEAR_GROUP_META[p.yearGroup].ptmLevel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Check-in Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              3. Check-In Period (Auto Date-Stamped)
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["Baseline", "Monthly"] as AssessmentType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setCheckInType(type)}
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    checkInType === type
                      ? "bg-amber-800 text-white border-amber-800"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-amber-50"
                  }`}
                >
                  <div className="font-bold text-sm">
                    {type === "Baseline" ? "Baseline Test" : "Monthly Progress Check"}
                  </div>
                  <div
                    className={`text-xs mt-0.5 ${
                      checkInType === type ? "text-amber-100" : "text-slate-500"
                    }`}
                  >
                    {type === "Baseline"
                      ? "Initial term starting level"
                      : "Tracks progress & updates AI plan"}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-1">
            {/* Whole-Group Multi-iPad Session Launcher */}
            <button
              type="button"
              disabled={activeGroup.pupils.length === 0}
              onClick={() => setShowGroupJoinBoard(true)}
              className="w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-xl bg-amber-600 text-white font-display font-bold text-lg hover:bg-amber-700 disabled:opacity-50 transition-colors shadow-xs"
            >
              <Users className="w-5 h-5" />
              Launch Group iPad Session ({activeGroup.name} · {activeGroup.pupils.length}{" "}
              {activeGroup.pupils.length === 1 ? "Pupil" : "Pupils"} ·{" "}
              {checkInType === "Baseline" ? "Baseline" : "Monthly"})
            </button>

            {/* Single-Pupil On-Screen Launcher */}
            <button
              type="button"
              disabled={!activePupil}
              onClick={startCheckIn}
              className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-5 rounded-xl border-2 border-amber-300 bg-amber-50/70 text-amber-950 font-display font-bold text-sm sm:text-base hover:bg-amber-100 disabled:opacity-50 transition-colors"
            >
              <Play className="w-4 h-4 fill-current text-amber-700" />
              Or Run 1-to-1 Check-In Here for {activePupil?.name ?? "Pupil"}
            </button>
          </div>
        </div>

        {/* Right: Selected Pupil Check-In History */}
        <aside className="lg:col-span-5 bg-white border border-amber-200/80 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="w-5 h-5 text-amber-700" />
            <h2 className="text-lg font-bold text-slate-900">
              {activePupil ? `${activePupil.name} — Recorded Check-Ins` : "Check-In History"}
            </h2>
          </div>

          {activePupil && (
            <div className="p-3.5 rounded-lg bg-amber-50/60 border border-amber-200 text-xs text-slate-700 space-y-1">
              <div>
                <span className="font-semibold text-amber-950">Starting Calibration: </span>
                {YEAR_GROUP_META[activePupil.yearGroup].label} (
                {YEAR_GROUP_META[activePupil.yearGroup].ptmLevel} ·{" "}
                {YEAR_GROUP_META[activePupil.yearGroup].keyStage})
              </div>
              <div>
                <span className="font-semibold text-amber-950">Coverage: </span>
                Number (UK £/p), Measures (cm/m/g/kg/ml/l/Time), Shape &amp; Space, Handling Data
              </div>
            </div>
          )}

          {pupilHistory.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              No PTM-style check-ins recorded yet for {activePupil?.name}. Run a Baseline Test to establish their starting profile.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {pupilHistory
                .slice()
                .reverse()
                .map((rec) => (
                  <div key={rec.id} className="py-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-sm text-slate-900">
                          {rec.type} Check-In
                        </span>
                        <span className="text-xs text-slate-500 ml-2">
                          {formatUKDate(rec.date)}
                        </span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 font-mono font-bold text-sm text-amber-800 tabular-nums">
                        <Award className="w-4 h-4" />
                        {rec.scaledScore}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-600 tabular-nums">
                      <span>Number: {rec.strandScores.Number}%</span>
                      <span>Measures: {rec.strandScores.Measures}%</span>
                      <span>Shape &amp; Space: {rec.strandScores["Shape & Space"]}%</span>
                      <span>Handling Data: {rec.strandScores["Handling Data"]}%</span>
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      Fluency {rec.processScores.Fluency}% · Reasoning {rec.processScores.Reasoning}%
                    </div>
                  </div>
                ))}
            </div>
          )}
        </aside>
      </div>

      {/* ================================================================= */}
      {/* PASTE / ENTER IPAD RESULT CODES (MULTI-IPAD SESSION IMPORT)       */}
      {/* ================================================================= */}
      <section className="bg-white border border-amber-200/80 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Tablet className="w-5 h-5 text-amber-700" />
              <h2 className="text-lg font-bold text-slate-900">
                Paste / Enter iPad Result Codes
              </h2>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Finished a whole-group iPad session? Paste or type the short Result Codes below (one per line, e.g.{" "}
              <code className="font-mono text-xs bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 text-amber-950">
                ERINL-5B-1113
              </code>{" "}
              or{" "}
              <code className="font-mono text-xs bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 text-amber-950">
                ERIN-L-5B-1113
              </code>
              ). Also accepts legacy full codes like{" "}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-slate-700">
                ERIN-L-6/12-P5B-N1M1S1D3
              </code>
              .
            </p>
          </div>

          {localIpadSafetyLogCount > 0 && (
            <button
              type="button"
              onClick={handleLoadLocalIpadCodes}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 text-xs font-bold text-amber-950 hover:bg-amber-100 whitespace-nowrap shrink-0"
            >
              <History className="w-3.5 h-3.5 text-amber-700" />
              Load Saved Codes from This iPad ({localIpadSafetyLogCount})
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 space-y-3">
            <textarea
              rows={6}
              value={ipadCodesInput}
              onChange={(e) => {
                setIpadCodesInput(e.target.value);
                setIpadImportNotice(null);
              }}
              placeholder={`ERINL-5B-1113\nCALLUMR-4M-2222\nAOIFED-4M-3232\nERIN-L-6/12-P5B-N1M1S1D3`}
              className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-50/50 font-mono text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-600 focus:bg-white"
              aria-label="Paste or enter iPad Result Codes"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <span title="Used only for legacy date-based codes that do not include 5B / 4M">
                  Fallback period:
                </span>
                {(["Monthly", "Baseline"] as AssessmentType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setIpadImportType(t)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${
                      ipadImportType === t
                        ? "bg-amber-800 text-white border-amber-800"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-amber-50"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={readyToImportCount === 0}
                onClick={handleImportIpadCodes}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-50 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Import {readyToImportCount > 0 ? `${readyToImportCount} ` : ""}iPad{" "}
                {readyToImportCount === 1 ? "Result" : "Results"}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            {ipadImportNotice && (
              <div className="mb-3 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{ipadImportNotice}</span>
              </div>
            )}

            {parsedIpadRows.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-amber-300/80 bg-amber-50/30 text-center text-xs text-slate-500 space-y-1.5">
                <div>
                  Entered codes will preview here with automatic pupil matching,{" "}
                  <span className="font-semibold text-slate-700">Baseline (B) / Monthly (M)</span>{" "}
                  detection, and 4-strand breakdown (N · M · S · D).
                </div>
                <div className="font-mono font-bold text-slate-700">
                  Short: ERINL-5B-1113 · Legacy: ERIN-L-6/12-P5B-N1M1S1D3
                </div>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3 font-bold">Decoded Code</th>
                      <th className="py-2 px-3 font-bold">Pupil Match</th>
                      <th className="py-2 px-3 font-bold">Period</th>
                      <th className="py-2 px-3 font-bold">Score &amp; Strands</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedIpadRows.map((row) => {
                      const selectedId =
                        manualPupilOverrides[row.rowKey] ?? row.matchedPupilId ?? "";
                      const effectiveType = row.detectedAssessmentType ?? ipadImportType;
                      return (
                        <tr key={row.rowKey} className="bg-white">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                            <div>{row.normalizedCode}</div>
                            {row.error && (
                              <div className="font-sans text-[11px] font-medium text-red-600 mt-0.5 whitespace-normal">
                                {row.error}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 min-w-[175px]">
                            {row.error ? (
                              <span className="text-red-600 font-semibold">Invalid</span>
                            ) : (
                              <select
                                value={selectedId}
                                onChange={(e) =>
                                  setManualPupilOverrides((prev) => ({
                                    ...prev,
                                    [row.rowKey]: e.target.value,
                                  }))
                                }
                                className={`w-full px-2 py-1 rounded-lg border text-xs font-semibold ${
                                  selectedId
                                    ? "border-emerald-300 bg-emerald-50/50 text-emerald-950"
                                    : "border-amber-400 bg-amber-50 text-amber-950"
                                }`}
                                aria-label={`Match pupil for ${row.normalizedCode}`}
                              >
                                <option value="">
                                  {row.ambiguousCandidateIds.length > 1
                                    ? "Multiple matches — pick pupil..."
                                    : "Select pupil..."}
                                </option>
                                {allRosterPupils.map(({ pupil, group }) => (
                                  <option key={pupil.id} value={pupil.id}>
                                    {pupil.name} ({group.name})
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {row.error ? (
                              "—"
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                  effectiveType === "Baseline"
                                    ? "bg-indigo-50 text-indigo-800 border border-indigo-200"
                                    : "bg-amber-50 text-amber-900 border border-amber-200"
                                }`}
                                title={
                                  row.detectedAssessmentType
                                    ? "Automatically read from the Result Code"
                                    : "Using selected fallback period"
                                }
                              >
                                {effectiveType}
                                {row.detectedAssessmentType && (
                                  <span className="text-[9px] opacity-75">✓</span>
                                )}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                            {row.error ? (
                              "—"
                            ) : (
                              <div>
                                <div className="font-bold">
                                  {row.correctCount}/{row.totalQuestions} · {row.accuracyPct}%
                                </div>
                                {row.strandCounts && (
                                  <div className="text-[11px] font-semibold text-teal-800 mt-0.5">
                                    N{row.strandCounts.N} · M{row.strandCounts.M} · S
                                    {row.strandCounts.S} · D{row.strandCounts.D}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* CLASSROOM IPAD JOIN CODES WHITEBOARD DISPLAY (2-COLUMN GRID)      */}
      {/* ================================================================= */}
      {showGroupJoinBoard && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#FFFBEB] border-4 border-amber-400 rounded-3xl max-w-5xl w-full shadow-2xl overflow-hidden text-[#1E293B] my-auto">
            {/* High-Contrast Whiteboard Banner */}
            <div className="px-6 py-5 sm:px-8 sm:py-6 bg-[#1E293B] text-white flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  <Tablet className="w-4 h-4" />
                  <span>
                    {activeGroup.name} ·{" "}
                    {checkInType === "Baseline"
                      ? "Baseline Test (B)"
                      : "Monthly Progress Check (M)"}
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Classroom iPad Join Codes
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  Open <span className="font-bold text-white">Pupil iPad Mode</span> on each classroom iPad and ask pupils to type their unique Join Code below.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Quick Baseline / Monthly toggle right on the whiteboard */}
                <div className="inline-flex rounded-xl bg-slate-800 p-1 border border-slate-700">
                  {(["Baseline", "Monthly"] as AssessmentType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCheckInType(t)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        checkInType === t
                          ? "bg-amber-500 text-slate-950"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {t === "Baseline" ? "Baseline (B)" : "Monthly (M)"}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowGroupJoinBoard(false)}
                  className="p-2 rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white"
                  aria-label="Close Classroom iPad Join Codes"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Clean 2-Column Whiteboard Grid (Scannable from the back of the classroom) */}
            <div className="p-5 sm:p-8 max-h-[65vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                {groupJoinCodes.map(({ pupil, joinCode }) => (
                  <div
                    key={pupil.id}
                    className="bg-white border-2 border-slate-200 rounded-2xl px-5 py-4 flex items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-display text-lg sm:text-xl font-extrabold text-[#1E293B] truncate">
                        {pupil.name}
                      </div>
                      <div className="text-xs font-bold text-slate-500">
                        {YEAR_GROUP_META[pupil.yearGroup].label}
                      </div>
                    </div>

                    <div className="px-4 py-2 rounded-xl bg-amber-50 border-2 border-amber-400 font-mono text-lg sm:text-2xl font-extrabold tracking-wider text-slate-950 whitespace-nowrap shrink-0 select-all">
                      {joinCode}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Whiteboard Footer Actions */}
            <div className="px-6 py-4 sm:px-8 bg-white border-t border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyAllJoinCodes}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs sm:text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  {copiedJoinBoard ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      Copied All {groupJoinCodes.length} Codes
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy All Join Codes
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowGroupJoinBoard(false);
                    onEnterIpadMode();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-bold hover:bg-emerald-800"
                >
                  <Tablet className="w-4 h-4" />
                  Open Pupil iPad Mode on This Device
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowGroupJoinBoard(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-bold hover:bg-slate-800"
              >
                Close Board
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
