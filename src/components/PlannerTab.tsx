import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardEdit,
  Edit3,
  FileSpreadsheet,
  FileText,
  History,
  Layers,
  Loader2,
  MonitorPlay,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  GLPtmBaseline,
  LessonStatus,
  LessonVisualConfig,
  ManipulativeTool,
  PTMAssessmentRecord,
  Pupil,
  SCHEDULE_DAYS,
  SCHEDULE_LABELS,
  SessionLogEntry,
  SupportGroup,
  TOOL_LABELS,
  TOOL_SHORT_LABELS,
  TOOL_STRAND_MAP,
  WEEKDAYS,
  WEEKDAY_FULL_LABELS,
  Weekday,
  WeeklyArchiveEntry,
  WeeklySchedule,
  YEAR_GROUP_META,
  YearGroup,
} from "../types";
import {
  buildStarterQuestionBank,
  buildStarterWeeklyLessons,
  computePupilAnalytics,
  formatShortDate,
  formatUKDate,
  formatVisualPreviewLabel,
  getDefaultScheduledDay,
  getLessonForDay,
  getLogsForWeek,
  getMondayOfWeekIso,
  getPupilAssessments,
  matchSessionLogForDay,
} from "../utils/analytics";
import { TAB_THEMES } from "../utils/tabThemes";
import BulkPtmImportModal, { BulkPtmUpdateItem } from "./BulkPtmImportModal";
import CurrentPupilSnapshotCard from "./CurrentPupilSnapshotCard";
import GLPtmBaselineSection from "./GLPtmBaselineSection";
import PlannerWeekPrintView, { PrintableWeekData } from "./PlannerWeekPrintView";

interface PlannerTabProps {
  schoolName: string;
  teacherName: string;
  groups: SupportGroup[];
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
  selectedGroupId: string | null;
  selectedDay: Weekday;
  onSelectGroup: (groupId: string) => void;
  onSelectDay: (day: Weekday) => void;
  onSaveGroup: (group: SupportGroup, isNew: boolean) => void;
  onDeleteGroup: (groupId: string) => void;
  onLaunchProjector: (
    groupId: string,
    day: Weekday,
    tool: ManipulativeTool,
    visualConfig?: LessonVisualConfig
  ) => void;
  onOpenQuestionBankInProjector: (groupId: string, day: Weekday) => void;
  onSaveGlPtmBaseline: (groupId: string, pupilId: string, baseline: GLPtmBaseline) => void;
  onBulkSaveGlPtmBaselines: (updates: BulkPtmUpdateItem[]) => void;
  onOpenTeacherLog: (groupId: string) => void;
  onOpenProfileCard: (groupId: string, pupilId: string, autoPrint?: boolean) => void;
  onGenerateWeekWithAI: (groupId: string) => Promise<void>;
  onSaveWeekToHistory: (groupId: string) => void;
  onRefreshPupilSnapshot: (groupId: string, pupilId: string) => Promise<void>;
  aiUpdatingGroupId: string | null;
  refreshingSnapshotPupilId: string | null;
  aiError: string | null;
  onClearAiError: () => void;
  onRestoreDemoData: () => void;
}

const YEAR_GROUPS: YearGroup[] = ["P2", "P3", "P4", "P5", "P6", "P7"];

function statusMeta(status: LessonStatus) {
  if (status === "Advance") {
    return {
      text: "text-emerald-800",
      bg: "bg-emerald-50",
      border: "border-emerald-200",
      symbol: "▲",
    };
  }
  if (status === "Repeat with Scaffolding") {
    return {
      text: "text-red-800",
      bg: "bg-red-50",
      border: "border-red-200",
      symbol: "■",
    };
  }
  return {
    text: "text-amber-800",
    bg: "bg-amber-50",
    border: "border-amber-200",
    symbol: "●",
  };
}

export default function PlannerTab({
  schoolName,
  teacherName,
  groups,
  assessments,
  sessionLogs,
  selectedGroupId,
  selectedDay,
  onSelectGroup,
  onSelectDay,
  onSaveGroup,
  onDeleteGroup,
  onLaunchProjector,
  onOpenQuestionBankInProjector,
  onSaveGlPtmBaseline,
  onBulkSaveGlPtmBaselines,
  onOpenTeacherLog,
  onOpenProfileCard,
  onGenerateWeekWithAI,
  onSaveWeekToHistory,
  onRefreshPupilSnapshot,
  aiUpdatingGroupId,
  refreshingSnapshotPupilId,
  aiError,
  onClearAiError,
  onRestoreDemoData,
}: PlannerTabProps) {
  const theme = TAB_THEMES.planner;
  const [editingGroup, setEditingGroup] = useState<SupportGroup | null>(null);
  const [isNewGroup, setIsNewGroup] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showBulkPtmModal, setShowBulkPtmModal] = useState(false);
  const [editingPtmPupilId, setEditingPtmPupilId] = useState<string | null>(null);

  // Week History Switcher (null = Current Week, otherwise archived week ID)
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);

  // Management-Ready A4 Print View modal/overlay state
  const [printViewState, setPrintViewState] = useState<{
    mode: "single" | "all-archived";
    weeks: PrintableWeekData[];
    autoPrint: boolean;
  } | null>(null);

  // Selected pupil for Quick Pre-Lesson Snapshot card
  const [snapshotPupilId, setSnapshotPupilId] = useState<string>("");

  // Form fields for Group Modal
  const [formName, setFormName] = useState("");
  const [formSchedule, setFormSchedule] = useState<WeeklySchedule>("4x");
  const [formTimeSlot, setFormTimeSlot] = useState("09:30 – 10:00");
  const [formFocus, setFormFocus] = useState("");
  const [formPupils, setFormPupils] = useState<Pupil[]>([]);
  const [newPupilName, setNewPupilName] = useState("");
  const [newPupilYear, setNewPupilYear] = useState<YearGroup>("P3");
  const [formError, setFormError] = useState<string | null>(null);

  const activeGroup =
    groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null;

  const activeScheduleDays: Weekday[] = activeGroup
    ? SCHEDULE_DAYS[activeGroup.schedule]
    : ["Mon"];

  const effectiveDay: Weekday = activeScheduleDays.includes(selectedDay)
    ? selectedDay
    : activeScheduleDays[0];

  useEffect(() => {
    setSelectedArchiveId(null);
  }, [activeGroup?.id]);

  useEffect(() => {
    if (activeGroup && !SCHEDULE_DAYS[activeGroup.schedule].includes(selectedDay)) {
      onSelectDay(getDefaultScheduledDay(activeGroup.schedule));
    }
  }, [activeGroup?.id, activeGroup?.schedule]);

  useEffect(() => {
    if (activeGroup && activeGroup.pupils.length > 0) {
      const stillInGroup = activeGroup.pupils.some((p) => p.id === snapshotPupilId);
      if (!stillInGroup) {
        setSnapshotPupilId(activeGroup.pupils[0].id);
      }
    }
  }, [activeGroup?.id, activeGroup?.pupils.length]);

  const archivedWeeks: WeeklyArchiveEntry[] = useMemo(() => {
    if (!activeGroup || !Array.isArray(activeGroup.weeklyArchives)) return [];
    return [...activeGroup.weeklyArchives].sort(
      (a, b) =>
        b.weekCommencing.localeCompare(a.weekCommencing) ||
        b.archivedAt.localeCompare(a.archivedAt)
    );
  }, [activeGroup]);

  const selectedArchive: WeeklyArchiveEntry | null = useMemo(() => {
    if (!selectedArchiveId) return null;
    return archivedWeeks.find((w) => w.id === selectedArchiveId) ?? null;
  }, [selectedArchiveId, archivedWeeks]);

  const activeWeekMondayIso = activeGroup?.activeWeekCommencing ?? getMondayOfWeekIso();
  const activeWeekLabel = formatUKDate(activeWeekMondayIso);

  const currentWeekLogs = useMemo(() => {
    if (!activeGroup) return [];
    return getLogsForWeek(activeGroup.id, activeWeekMondayIso, sessionLogs);
  }, [activeGroup, activeWeekMondayIso, sessionLogs]);

  const groupLatestLogsCount = useMemo(() => {
    if (!activeGroup) return 0;
    return Math.min(3, sessionLogs.filter((l) => l.groupId === activeGroup.id).length);
  }, [activeGroup, sessionLogs]);

  const activeDayLesson = useMemo(() => {
    if (!activeGroup) return null;
    return getLessonForDay(activeGroup, effectiveDay);
  }, [activeGroup, effectiveDay]);

  // Step backward through [Current Week, ...archivedWeeks]
  function handleStepPrevWeek() {
    if (archivedWeeks.length === 0) return;
    if (!selectedArchiveId) {
      setSelectedArchiveId(archivedWeeks[0].id);
      return;
    }
    const idx = archivedWeeks.findIndex((w) => w.id === selectedArchiveId);
    if (idx >= 0 && idx < archivedWeeks.length - 1) {
      setSelectedArchiveId(archivedWeeks[idx + 1].id);
    }
  }

  const canGoPrevWeek = useMemo(() => {
    if (archivedWeeks.length === 0) return false;
    if (!selectedArchiveId) return true;
    const idx = archivedWeeks.findIndex((w) => w.id === selectedArchiveId);
    return idx >= 0 && idx < archivedWeeks.length - 1;
  }, [archivedWeeks, selectedArchiveId]);

  function buildPrintableFromCurrent(group: SupportGroup): PrintableWeekData {
    const schedDays = SCHEDULE_DAYS[group.schedule];
    const lessons: Partial<Record<Weekday, typeof group.nextLesson>> = {};
    schedDays.forEach((d) => {
      lessons[d] = getLessonForDay(group, d);
    });
    const mondayIso = group.activeWeekCommencing ?? getMondayOfWeekIso();
    return {
      id: `current-${group.id}-${mondayIso}`,
      weekCommencing: mondayIso,
      weekLabel: formatUKDate(mondayIso),
      isArchived: false,
      currentFocus: group.currentFocus,
      schedule: group.schedule,
      timeSlot: group.timeSlot,
      pupils: group.pupils.map((p) => ({
        id: p.id,
        name: p.name,
        yearGroup: p.yearGroup,
      })),
      weeklyLessons: lessons,
      sessionLogs: getLogsForWeek(group.id, mondayIso, sessionLogs),
    };
  }

  function buildPrintableFromArchive(arch: WeeklyArchiveEntry): PrintableWeekData {
    return {
      id: arch.id,
      weekCommencing: arch.weekCommencing,
      weekLabel: arch.weekLabel,
      isArchived: true,
      archivedAt: arch.archivedAt,
      currentFocus: arch.currentFocus,
      schedule: arch.schedule,
      timeSlot: arch.timeSlot,
      pupils: arch.pupilsSnapshot,
      weeklyLessons: arch.weeklyLessons,
      sessionLogs: arch.sessionLogs,
    };
  }

  function handlePrintCurrentOrSelectedWeek() {
    if (!activeGroup) return;
    const printable = selectedArchive
      ? buildPrintableFromArchive(selectedArchive)
      : buildPrintableFromCurrent(activeGroup);
    setPrintViewState({
      mode: "single",
      weeks: [printable],
      autoPrint: true,
    });
  }

  function handlePrintAllArchivedWeeks() {
    if (!activeGroup || archivedWeeks.length === 0) return;
    // Chronological order (oldest to newest) for a clean continuous termly management log
    const ordered = [...archivedWeeks].sort((a, b) =>
      a.weekCommencing.localeCompare(b.weekCommencing)
    );
    setPrintViewState({
      mode: "all-archived",
      weeks: ordered.map(buildPrintableFromArchive),
      autoPrint: true,
    });
  }

  const activeQuestionBank = useMemo(() => {
    if (!activeGroup || !activeDayLesson) return null;
    if (activeDayLesson.questionBank) return activeDayLesson.questionBank;
    const dayIdx = Math.max(0, activeScheduleDays.indexOf(effectiveDay));
    const groupLogs = sessionLogs.filter((l) => l.groupId === activeGroup.id);
    return buildStarterQuestionBank(activeGroup, activeDayLesson, groupLogs, dayIdx);
  }, [activeGroup, activeDayLesson, activeScheduleDays, effectiveDay, sessionLogs]);

  const snapshotPupil = useMemo(() => {
    if (!activeGroup) return null;
    return (
      activeGroup.pupils.find((p) => p.id === snapshotPupilId) ??
      activeGroup.pupils[0] ??
      null
    );
  }, [activeGroup, snapshotPupilId]);

  const snapshotAnalytics = useMemo(() => {
    if (!activeGroup || !snapshotPupil) return null;
    return computePupilAnalytics(
      snapshotPupil,
      activeGroup,
      assessments,
      sessionLogs
    );
  }, [activeGroup, snapshotPupil, assessments, sessionLogs]);

  function openNewGroupModal() {
    setIsNewGroup(true);
    setEditingGroup(null);
    setFormName("");
    setFormSchedule("4x");
    setFormTimeSlot("09:30 – 10:00");
    setFormFocus("");
    setFormPupils([]);
    setNewPupilName("");
    setNewPupilYear("P3");
    setFormError(null);
  }

  function openEditGroupModal(group: SupportGroup) {
    setIsNewGroup(false);
    setEditingGroup(group);
    setFormName(group.name);
    setFormSchedule(group.schedule);
    setFormTimeSlot(group.timeSlot);
    setFormFocus(group.currentFocus);
    setFormPupils(group.pupils.map((p) => ({ ...p })));
    setNewPupilName("");
    setNewPupilYear(group.pupils[0]?.yearGroup ?? "P3");
    setFormError(null);
  }

  function closeModal() {
    setEditingGroup(null);
    setIsNewGroup(false);
    setFormError(null);
  }

  function handleAddPupilToForm() {
    const trimmed = newPupilName.trim();
    if (!trimmed) return;
    if (formPupils.length >= 6) {
      setFormError("Support groups are capped at 6 pupils for effective intervention.");
      return;
    }
    setFormPupils((prev) => [
      ...prev,
      {
        id: `pup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        yearGroup: newPupilYear,
        profileNote: "",
      },
    ]);
    setNewPupilName("");
    setFormError(null);
  }

  function handleRemovePupilFromForm(pupilId: string) {
    setFormPupils((prev) => prev.filter((p) => p.id !== pupilId));
  }

  function handlePupilYearChange(pupilId: string, yearGroup: YearGroup) {
    setFormPupils((prev) =>
      prev.map((p) => (p.id === pupilId ? { ...p, yearGroup } : p))
    );
  }

  function handleSubmitGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError("Please enter a group name (e.g., P4 Place Value Builders).");
      return;
    }
    if (formPupils.length === 0) {
      setFormError("Add at least 1 pupil (3–6 pupils recommended) using first names or initials.");
      return;
    }

    const focusText = formFocus.trim() || "Core Number & Place Value";
    const schedDays = SCHEDULE_DAYS[formSchedule];

    if (editingGroup) {
      // Preserve existing weekly lessons for days still on the schedule; fill any newly added days
      const starter = buildStarterWeeklyLessons(
        {
          name: formName.trim(),
          schedule: formSchedule,
          currentFocus: focusText,
          pupils: formPupils,
        },
        editingGroup.nextLesson
      );
      const mergedWeekly: Partial<Record<Weekday, typeof editingGroup.nextLesson>> = {};
      for (const d of schedDays) {
        mergedWeekly[d] = editingGroup.weeklyLessons?.[d] ?? starter[d]!;
      }
      const firstLesson = mergedWeekly[schedDays[0]] ?? editingGroup.nextLesson;

      const updated: SupportGroup = {
        ...editingGroup,
        name: formName.trim(),
        schedule: formSchedule,
        timeSlot: formTimeSlot.trim() || "09:30 – 10:00",
        currentFocus: focusText,
        pupils: formPupils,
        weeklyLessons: mergedWeekly,
        nextLesson: firstLesson,
      };
      onSaveGroup(updated, false);
    } else {
      const starterWeekly = buildStarterWeeklyLessons({
        name: formName.trim(),
        schedule: formSchedule,
        currentFocus: focusText,
        pupils: formPupils,
      });
      const firstLesson = starterWeekly[schedDays[0]]!;
      const created: SupportGroup = {
        id: `grp-${Date.now()}`,
        name: formName.trim(),
        schedule: formSchedule,
        timeSlot: formTimeSlot.trim() || "09:30 – 10:00",
        currentFocus: focusText,
        pupils: formPupils,
        nextLesson: firstLesson,
        weeklyLessons: starterWeekly,
      };
      onSaveGroup(created, true);
    }

    closeModal();
  }

  if (groups.length === 0 && !isNewGroup) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center bg-white border border-slate-200 rounded-xl p-8">
        <div className="w-12 h-12 mx-auto rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
          <Users className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">
          No Numeracy Support Groups Yet
        </h2>
        <p className="text-slate-600 max-w-md mx-auto mb-6 text-sm leading-relaxed">
          Create your first small maths intervention group (3–6 pupils across Primary 2 to Primary 7) or reload the St Kieran&apos;s Primary School sample groups.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={openNewGroupModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Create Support Group
          </button>
          <button
            type="button"
            onClick={onRestoreDemoData}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Load Sample NI Groups
          </button>
        </div>
      </div>
    );
  }

  const isModalOpen = isNewGroup || editingGroup !== null;
  const sessionIndex = activeScheduleDays.indexOf(effectiveDay) + 1;

  return (
    <div className="space-y-8">
      {/* Deep Emerald / Forest Green Workspace Header Banner */}
      <div className={`rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${theme.bannerClasses}`}>
        <div>
          <p className={`text-xs font-semibold mb-1 ${theme.bannerKicker}`}>
            CCEA Northern Ireland Curriculum · Teacher-Log-Adapted Weekly Planning, Archive History &amp; A4 Management Packs
          </p>
          <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${theme.bannerTitle}`}>
            Group Setup &amp; AI Dynamic Planner
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeGroup && (
            <>
              <button
                type="button"
                onClick={handlePrintCurrentOrSelectedWeek}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-emerald-950/40 border border-emerald-200/40 text-white font-semibold text-xs hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
                title={
                  selectedArchive
                    ? `Print A4 Management Week Pack for archived W/C ${selectedArchive.weekLabel}`
                    : `Print A4 Management Week Pack for current W/C ${activeWeekLabel}`
                }
              >
                <Printer className="w-3.5 h-3.5" />
                Print Week Pack
              </button>
              {archivedWeeks.length > 0 && (
                <button
                  type="button"
                  onClick={handlePrintAllArchivedWeeks}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-emerald-950/40 border border-emerald-200/40 text-emerald-50 font-semibold text-xs hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
                  title="Print all archived weeks for this group as a continuous termly A4 log"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Print All Archived Weeks ({archivedWeeks.length})
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={openNewGroupModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white text-emerald-950 font-bold text-sm hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-emerald-700" />
            New Support Group
          </button>
        </div>
      </div>

      {/* Week History Switcher & Archive Evidence Bar (Top of Planner View) */}
      {activeGroup && (
        <section className="bg-white border border-emerald-200/80 rounded-xl px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 mr-1">
              <History className="w-4 h-4 text-emerald-700" />
              Week History ({activeGroup.name}):
            </span>

            <button
              type="button"
              disabled={!canGoPrevWeek}
              onClick={handleStepPrevWeek}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              title="View previous archived week"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Prev Week
            </button>

            <select
              aria-label="Select week to view"
              value={selectedArchiveId ?? "__current__"}
              onChange={(e) =>
                setSelectedArchiveId(
                  e.target.value === "__current__" ? null : e.target.value
                )
              }
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="__current__">
                Current Week — W/C {activeWeekLabel} ({currentWeekLogs.length}{" "}
                {currentWeekLogs.length === 1 ? "log" : "logs"})
              </option>
              {archivedWeeks.map((arch) => (
                <option key={arch.id} value={arch.id}>
                  W/C {arch.weekLabel} — Archived ({SCHEDULE_DAYS[arch.schedule].length} sessions ·{" "}
                  {arch.sessionLogs.length}{" "}
                  {arch.sessionLogs.length === 1 ? "log" : "logs"})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setSelectedArchiveId(null)}
              disabled={!selectedArchiveId}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap ${
                selectedArchiveId
                  ? "bg-emerald-800 text-white border-emerald-800 hover:bg-emerald-900"
                  : "bg-emerald-50 text-emerald-900 border-emerald-200 cursor-default"
              }`}
            >
              Current Week
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSaveWeekToHistory(activeGroup.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-950 hover:bg-emerald-100 transition-colors whitespace-nowrap"
              title="Manually snapshot the active week's lessons, differentiation, and Teacher Logs into Week History"
            >
              <Archive className="w-3.5 h-3.5 text-emerald-700" />
              Save Current Week to History
            </button>
          </div>
        </section>
      )}

      {/* AI Error Banner if any */}
      {aiError && (
        <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Gemini Planner Update Notice</p>
              <p className="text-red-800 mt-0.5">{aiError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearAiError}
            className="text-red-700 hover:text-red-900 p-1"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Weekly Visual Timetable Grid */}
      <section className="bg-white border border-emerald-200/80 rounded-xl overflow-hidden">
        <div className="px-6 py-4 bg-emerald-50/50 border-b border-emerald-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-emerald-800" />
            <h2 className="text-lg font-bold text-slate-900">
              Weekly Numeracy Timetable (20–30 min sessions)
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Click any scheduled day slot below to inspect that exact day&apos;s lesson &amp; spiral question bank
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5 w-56">Support Group</th>
                {WEEKDAYS.map((day) => (
                  <th key={day} className="py-3 px-2.5 text-center">
                    {day}
                  </th>
                ))}
                <th className="py-3 px-4 text-right w-40">Weekly Sequence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {groups.map((group) => {
                const days = SCHEDULE_DAYS[group.schedule];
                const isSelectedGroup = activeGroup?.id === group.id;
                const years = Array.from(new Set(group.pupils.map((p) => p.yearGroup))).join(
                  ", "
                );
                const aiCount = days.filter(
                  (d) => group.weeklyLessons?.[d]?.updatedByAI
                ).length;

                return (
                  <tr
                    key={group.id}
                    className={`transition-colors ${
                      isSelectedGroup ? "bg-emerald-50/45" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td
                      onClick={() => {
                        onSelectGroup(group.id);
                        if (!days.includes(selectedDay)) {
                          onSelectDay(days[0]);
                        }
                      }}
                      className="py-4 px-5 align-top cursor-pointer"
                    >
                      <div className="font-semibold text-slate-900">{group.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {years} · {group.pupils.length} pupils · {group.timeSlot}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {SCHEDULE_LABELS[group.schedule]}
                      </div>
                    </td>

                    {WEEKDAYS.map((day) => {
                      const scheduled = days.includes(day);
                      const dayLesson = scheduled ? getLessonForDay(group, day) : null;
                      const isActiveCell = isSelectedGroup && effectiveDay === day;
                      const sm = dayLesson ? statusMeta(dayLesson.status) : null;

                      return (
                        <td key={day} className="py-3 px-2 text-center align-middle">
                          {scheduled && dayLesson && sm ? (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectGroup(group.id);
                                onSelectDay(day);
                              }}
                              className={`w-full max-w-[136px] mx-auto text-left p-2 rounded-lg border text-xs transition-all ${
                                isActiveCell
                                  ? "bg-emerald-800 border-emerald-900 text-white shadow-xs"
                                  : isSelectedGroup
                                  ? "bg-white border-emerald-300 text-slate-800 hover:border-emerald-600"
                                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-300"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 font-semibold tabular-nums">
                                <span>{group.timeSlot.split("–")[0].trim()}</span>
                                <span
                                  className={
                                    isActiveCell ? "text-emerald-200" : sm.text
                                  }
                                  title={dayLesson.status}
                                >
                                  {sm.symbol}
                                </span>
                              </div>
                              <div
                                className={`text-[11px] font-medium truncate mt-0.5 ${
                                  isActiveCell ? "text-white" : "text-slate-900"
                                }`}
                                title={dayLesson.title}
                              >
                                {dayLesson.title}
                              </div>
                              <div
                                className={`text-[10px] truncate mt-0.5 ${
                                  isActiveCell ? "text-emerald-100" : "text-slate-500"
                                }`}
                              >
                                {TOOL_SHORT_LABELS[dayLesson.recommendedTool]}
                              </div>
                            </button>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>
                      );
                    })}

                    <td className="py-4 px-4 text-right align-middle">
                      <div className="text-xs font-semibold text-slate-800 tabular-nums">
                        {days.length} distinct lessons
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {aiCount > 0 ? `${aiCount}/${days.length} AI-tailored` : "Baseline sequence"}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Group Detail + Per-Session Dynamic Lesson Plan */}
      {activeGroup && activeDayLesson && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Group Roster & Settings (4 cols) */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{activeGroup.name}</h2>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {SCHEDULE_LABELS[activeGroup.schedule]} · {activeGroup.timeSlot}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditGroupModal(activeGroup)}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  title="Edit group and pupils"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeGroup.id)}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                  title="Delete group"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500 mb-1">
                Current Numeracy Focus
              </div>
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                {activeGroup.currentFocus}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Pupil Roster ({activeGroup.pupils.length} pupils)
                </span>
                <button
                  type="button"
                  onClick={() => setShowBulkPtmModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 transition-colors whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Upload / Paste PTM Data
                </button>
              </div>

              <div className="space-y-2">
                {activeGroup.pupils.map((pupil) => {
                  const history = getPupilAssessments(pupil.id, assessments);
                  const latest = history[history.length - 1];
                  const isFocusedPupil = snapshotPupil?.id === pupil.id;
                  return (
                    <div
                      key={pupil.id}
                      onClick={() => setSnapshotPupilId(pupil.id)}
                      className={`p-3 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                        isFocusedPupil
                          ? "bg-emerald-50/70 border-emerald-300"
                          : "bg-slate-50/50 border-slate-200 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 text-sm">
                        <div>
                          <div className="font-bold text-slate-900">{pupil.name}</div>
                          <div className="text-xs text-slate-500">
                            {YEAR_GROUP_META[pupil.yearGroup].label} ·{" "}
                            {YEAR_GROUP_META[pupil.yearGroup].ptmLevel}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="text-xs font-mono font-bold text-slate-900">
                            {pupil.glPtmBaseline
                              ? `SAS ${pupil.glPtmBaseline.sas} · St ${pupil.glPtmBaseline.stanine}`
                              : "No GL SAS"}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {latest
                              ? `${Math.round((latest.correctCount / latest.totalQuestions) * 100)}% · ${formatShortDate(latest.date)}`
                              : "No check-in"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
                        <span className="text-[11px] text-slate-500 truncate">
                          {pupil.glPtmBaseline?.weakStrands[0]
                            ? `Focus: ${pupil.glPtmBaseline.weakStrands[0]}`
                            : "Log GL PTM strands"}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingPtmPupilId(pupil.id);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-300 bg-white text-emerald-900 text-[11px] font-bold hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Award className="w-3 h-3 text-emerald-700" />
                          PTM Baseline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onLaunchProjector(
                    activeGroup.id,
                    effectiveDay,
                    activeDayLesson.recommendedTool,
                    activeDayLesson.visualConfig
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-800 text-white font-semibold text-sm hover:bg-emerald-900 transition-colors"
              >
                <MonitorPlay className="w-4 h-4" />
                Open {effectiveDay} Lesson on Projector
              </button>
              <button
                type="button"
                onClick={() => onOpenTeacherLog(activeGroup.id)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-emerald-300 text-emerald-950 font-semibold text-sm hover:bg-emerald-50 transition-colors"
              >
                <ClipboardEdit className="w-4 h-4 text-emerald-700" />
                Complete Post-Lesson Log
              </button>
            </div>
          </aside>

          {/* Right Column: Archived Read-Only Evidence View OR Active Per-Session Dynamic Lesson Plan (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {selectedArchive ? (
              <div className="space-y-5">
                {/* Subtle Archived Week Read-Only Evidence Banner */}
                <div className="rounded-xl border border-amber-300 bg-amber-50/80 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-2 text-sm font-extrabold text-amber-950">
                      <Archive className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>
                        Archived Week — W/C {selectedArchive.weekLabel} (Read-Only Evidence View)
                      </span>
                    </div>
                    <p className="text-xs text-amber-900">
                      Focus: <strong>{selectedArchive.currentFocus}</strong> ·{" "}
                      {selectedArchive.archiveTrigger === "auto"
                        ? "Auto-archived before week refresh"
                        : "Saved manually"}{" "}
                      on {formatUKDate(selectedArchive.archivedAt.slice(0, 10))} ·{" "}
                      {selectedArchive.sessionLogs.length} Post-Lesson Teacher{" "}
                      {selectedArchive.sessionLogs.length === 1 ? "Log" : "Logs"} captured
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrintCurrentOrSelectedWeek}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-950 hover:bg-amber-100 whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print This Week
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedArchiveId(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 whitespace-nowrap"
                    >
                      Return to Current Week
                    </button>
                  </div>
                </div>

                {/* All Archived Sessions (S1, S2, S3...) with Full Post-Lesson Teacher Logs Underneath */}
                {(() => {
                  const archDays = SCHEDULE_DAYS[selectedArchive.schedule];
                  const matchedLogIds = new Set<string>();
                  const sessionBlocks = archDays.map((day, idx) => {
                    const lesson = selectedArchive.weeklyLessons[day];
                    const matchedLog = lesson
                      ? matchSessionLogForDay(day, lesson.title, selectedArchive.sessionLogs)
                      : null;
                    if (matchedLog) matchedLogIds.add(matchedLog.id);
                    return { day, idx, lesson, matchedLog };
                  });
                  const extraLogs = selectedArchive.sessionLogs.filter(
                    (l) => !matchedLogIds.has(l.id)
                  );

                  return (
                    <div className="space-y-5">
                      {sessionBlocks.map(({ day, idx, lesson, matchedLog }) => {
                        if (!lesson) return null;
                        const sm = statusMeta(lesson.status);
                        const presentCount = matchedLog
                          ? matchedLog.pupilLogs.filter((p) => p.attendance === "Present").length
                          : 0;
                        const lateCount = matchedLog
                          ? matchedLog.pupilLogs.filter((p) => p.attendance === "Late").length
                          : 0;
                        const absentCount = matchedLog
                          ? matchedLog.pupilLogs.filter((p) => p.attendance === "Absent").length
                          : 0;
                        const efforts = matchedLog
                          ? matchedLog.pupilLogs
                              .map((p) => p.effort)
                              .filter((v): v is 1 | 2 | 3 => v !== null)
                          : [];
                        const understandings = matchedLog
                          ? matchedLog.pupilLogs
                              .map((p) => p.understanding)
                              .filter((v): v is 1 | 2 | 3 => v !== null)
                          : [];
                        const meanEffort =
                          efforts.length > 0
                            ? (efforts.reduce((s, n) => s + n, 0) / efforts.length).toFixed(1)
                            : "—";
                        const meanUnderstanding =
                          understandings.length > 0
                            ? (
                                understandings.reduce((s, n) => s + n, 0) /
                                understandings.length
                              ).toFixed(1)
                            : "—";

                        return (
                          <article
                            key={day}
                            className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                          >
                            {/* Archived Session Header */}
                            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                                  <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[11px] font-bold">
                                    S{idx + 1} · {WEEKDAY_FULL_LABELS[day]}
                                  </span>
                                  <span className="font-semibold text-teal-800">
                                    {lesson.targetStrand}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{TOOL_LABELS[lesson.recommendedTool]}</span>
                                </div>
                                <h3 className="text-lg font-bold text-slate-950">
                                  {lesson.title}
                                </h3>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold ${sm.bg} ${sm.text} ${sm.border}`}
                              >
                                <span aria-hidden="true">{sm.symbol}</span>
                                {lesson.status}
                              </span>
                            </div>

                            {/* Lesson Plan Summary */}
                            <div className="p-5 space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                                  <div className="font-bold text-slate-600 uppercase tracking-wide text-[10px] mb-1">
                                    CCEA NI Curriculum Objective
                                  </div>
                                  <p className="text-slate-800 leading-relaxed">
                                    {lesson.niObjective}
                                  </p>
                                </div>
                                <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200">
                                  <div className="font-bold text-amber-900 uppercase tracking-wide text-[10px] mb-1">
                                    Focus Reminder &amp; Rationale
                                  </div>
                                  <p className="text-amber-950 leading-relaxed">
                                    {lesson.focusReminder}
                                  </p>
                                </div>
                              </div>

                              {/* 3-Part Session Structure */}
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div className="p-3 rounded-lg border border-slate-200 bg-white">
                                  <div className="font-bold text-teal-800 mb-1">
                                    01. Warm-Up (5m)
                                  </div>
                                  <p className="text-slate-700 leading-relaxed">{lesson.warmUp}</p>
                                </div>
                                <div className="p-3 rounded-lg border border-slate-200 bg-white">
                                  <div className="font-bold text-teal-800 mb-1">
                                    02. Hands-On (15m)
                                  </div>
                                  <p className="text-slate-700 leading-relaxed">
                                    {lesson.handsOnActivity}
                                  </p>
                                </div>
                                <div className="p-3 rounded-lg border border-slate-200 bg-white">
                                  <div className="font-bold text-teal-800 mb-1">
                                    03. Show-Me (5m)
                                  </div>
                                  <p className="text-slate-700 leading-relaxed">
                                    {lesson.showMeCheck}
                                  </p>
                                </div>
                              </div>

                              {/* Individual Pupil Differentiation */}
                              {lesson.pupilDifferentiation &&
                                lesson.pupilDifferentiation.length > 0 && (
                                  <div className="space-y-2">
                                    <div className="text-xs font-bold text-slate-700">
                                      Individual Pupil Differentiation
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                                      {lesson.pupilDifferentiation.map((diff) => (
                                        <div
                                          key={diff.pupilName}
                                          className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1"
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="font-bold text-slate-900">
                                              {diff.pupilName}
                                            </span>
                                            <span className="font-mono text-[10px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded">
                                              {diff.targetNumbers}
                                            </span>
                                          </div>
                                          <p className="text-slate-700 leading-relaxed">
                                            {diff.scaffold}
                                          </p>
                                          <div className="text-[11px] text-slate-500">
                                            Tool: {diff.manipulative}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                              {/* Full Post-Lesson Teacher Log Directly Under Every Archived Session Card */}
                              <div className="pt-4 border-t-2 border-orange-200/80 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-orange-950">
                                    <ClipboardEdit className="w-4 h-4 text-orange-700" />
                                    Post-Lesson Teacher Log — S{idx + 1} ({WEEKDAY_FULL_LABELS[day]})
                                  </div>
                                  {matchedLog && (
                                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-semibold text-slate-700">
                                        Logged {formatUKDate(matchedLog.date)}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-bold text-emerald-900">
                                        Attendance: {presentCount + lateCount}/
                                        {matchedLog.pupilLogs.length}
                                        {absentCount > 0 ? ` (${absentCount} absent)` : ""}
                                        {lateCount > 0 ? ` (${lateCount} late)` : ""}
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 font-bold text-orange-950">
                                        Effort: {meanEffort}/3
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 font-bold text-teal-950">
                                        Understanding: {meanUnderstanding}/3
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {matchedLog ? (
                                  <div className="space-y-3">
                                    {matchedLog.teacherNotes && (
                                      <div className="p-3.5 rounded-lg bg-orange-50/70 border border-orange-200 text-xs text-slate-900 leading-relaxed">
                                        <div className="font-bold text-orange-950 mb-1">
                                          Written Teacher Comments &amp; Next Steps
                                        </div>
                                        <p className="whitespace-pre-wrap">
                                          {matchedLog.teacherNotes}
                                        </p>
                                      </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                                      {matchedLog.pupilLogs.map((pl) => {
                                        const pup =
                                          selectedArchive.pupilsSnapshot.find(
                                            (p) => p.id === pl.pupilId
                                          ) ??
                                          activeGroup.pupils.find((p) => p.id === pl.pupilId);
                                        return (
                                          <div
                                            key={pl.pupilId}
                                            className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5"
                                          >
                                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                                              <span className="font-bold text-slate-950">
                                                {pup?.name ?? "Pupil"}
                                              </span>
                                              <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                                                {pl.attendance === "Absent"
                                                  ? "Absent"
                                                  : `${pl.attendance} · Effort ${
                                                      pl.effort ?? "—"
                                                    }/3 · Und. ${pl.understanding ?? "—"}/3`}
                                              </span>
                                            </div>
                                            {pl.chips.length > 0 && (
                                              <div className="flex flex-wrap gap-1">
                                                {pl.chips.map((chip) => (
                                                  <span
                                                    key={chip}
                                                    className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-medium text-slate-700"
                                                  >
                                                    {chip}
                                                  </span>
                                                ))}
                                              </div>
                                            )}
                                            {pl.note && (
                                              <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                                                {pl.note}
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-xs text-slate-500 italic bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                                    No Post-Lesson Teacher Log was recorded for this session in the archived week.
                                  </p>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}

                      {/* Any extra logs recorded during the archived week not mapped to a specific day */}
                      {extraLogs.length > 0 && (
                        <div className="bg-white border border-orange-200 rounded-xl p-5 space-y-3">
                          <h4 className="text-xs font-extrabold uppercase tracking-wide text-orange-950">
                            Additional Post-Lesson Teacher Logs Recorded During W/C{" "}
                            {selectedArchive.weekLabel}
                          </h4>
                          {extraLogs.map((log) => (
                            <div
                              key={log.id}
                              className="p-3.5 rounded-lg bg-orange-50/40 border border-orange-200/80 space-y-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-950">
                                <span>{log.lessonTitle}</span>
                                <span className="font-mono text-[11px] text-slate-600">
                                  {formatUKDate(log.date)}
                                </span>
                              </div>
                              {log.teacherNotes && (
                                <p className="text-slate-800 whitespace-pre-wrap leading-relaxed">
                                  {log.teacherNotes}
                                </p>
                              )}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {log.pupilLogs.map((pl) => {
                                  const pup =
                                    selectedArchive.pupilsSnapshot.find(
                                      (p) => p.id === pl.pupilId
                                    ) ??
                                    activeGroup.pupils.find((p) => p.id === pl.pupilId);
                                  return (
                                    <div
                                      key={pl.pupilId}
                                      className="p-2.5 rounded bg-white border border-slate-200"
                                    >
                                      <div className="font-bold text-slate-900">
                                        {pup?.name ?? "Pupil"} ·{" "}
                                        {pl.attendance === "Absent"
                                          ? "Absent"
                                          : `${pl.attendance} · Effort ${
                                              pl.effort ?? "—"
                                            }/3 · Und. ${pl.understanding ?? "—"}/3`}
                                      </div>
                                      {pl.note && (
                                        <p className="text-slate-700 mt-1 whitespace-pre-wrap">
                                          {pl.note}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <>
            <div className="bg-white border border-emerald-200/80 rounded-xl p-6 space-y-6">
              {/* Day Switcher Bar + Generate / Refresh Week's Lessons CTA */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeScheduleDays.map((day, idx) => {
                    const isSelected = day === effectiveDay;
                    const dLesson = getLessonForDay(activeGroup, day);
                    const sm = statusMeta(dLesson.status);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => onSelectDay(day)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap ${
                          isSelected
                            ? "bg-emerald-800 text-white border-emerald-800"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-200"
                        }`}
                      >
                        <span className="font-mono text-[10px] opacity-75">
                          S{idx + 1}
                        </span>
                        <span>{WEEKDAY_FULL_LABELS[day]}</span>
                        <span
                          className={isSelected ? "text-emerald-200" : sm.text}
                          aria-hidden="true"
                        >
                          {sm.symbol}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={aiUpdatingGroupId === activeGroup.id}
                  onClick={() => onGenerateWeekWithAI(activeGroup.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  {aiUpdatingGroupId === activeGroup.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {aiUpdatingGroupId === activeGroup.id
                    ? `Generating ${activeScheduleDays.length} Lessons & Banks...`
                    : "Generate / Refresh Week's Lessons"}
                </button>
              </div>

              {/* Active Day Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-teal-800">
                      {WEEKDAY_FULL_LABELS[effectiveDay]} · Session {sessionIndex} of{" "}
                      {activeScheduleDays.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeDayLesson.targetStrand}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeDayLesson.updatedByAI
                        ? "Tailored by Gemini 3.5 Flash Lite"
                        : "Baseline Sequence"}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                    {activeDayLesson.title}
                  </h3>
                </div>

                <div className="shrink-0">
                  {(() => {
                    const sm = statusMeta(activeDayLesson.status);
                    return (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${sm.bg} ${sm.text} ${sm.border}`}
                      >
                        <span aria-hidden="true">{sm.symbol}</span>
                        {activeDayLesson.status}
                      </span>
                    );
                  })()}
                </div>
              </div>

              {/* Next Session Focus Reminder Banner */}
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-amber-900">
                    {WEEKDAY_FULL_LABELS[effectiveDay]} Focus Reminder
                  </div>
                  {groupLatestLogsCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-white border border-amber-300 text-[10px] font-bold text-amber-900">
                      Informed by latest {groupLatestLogsCount} Teacher{" "}
                      {groupLatestLogsCount === 1 ? "Log" : "Logs"}
                    </span>
                  )}
                </div>
                <p className="text-sm text-amber-950 leading-relaxed">
                  {activeDayLesson.focusReminder}
                </p>
                <p className="text-xs text-amber-800 pt-1">
                  Sequence rationale: {activeDayLesson.statusReason}
                </p>
              </div>

              {/* NI Objective & Pre-loaded Manipulative */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    CCEA NI Curriculum Objective
                  </div>
                  <p className="text-slate-800 leading-relaxed">
                    {activeDayLesson.niObjective}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-teal-50/70 border border-teal-200 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-teal-800 uppercase tracking-wide">
                        Pre-Loaded Projector Visual Ready
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-teal-200 text-[10px] font-bold text-teal-900">
                        {TOOL_STRAND_MAP[activeDayLesson.recommendedTool]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-slate-950">
                      <Layers className="w-4 h-4 text-teal-700 shrink-0" />
                      <span>{TOOL_LABELS[activeDayLesson.recommendedTool]}</span>
                    </div>
                    <p className="text-xs text-teal-900 leading-snug">
                      {formatVisualPreviewLabel(activeDayLesson)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchProjector(
                        activeGroup.id,
                        effectiveDay,
                        activeDayLesson.recommendedTool,
                        activeDayLesson.visualConfig
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-950 self-start"
                  >
                    Open {WEEKDAY_FULL_LABELS[effectiveDay]} Visual on Projector
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 3-Part Practical Lesson Structure */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900">
                  3-Part Practical Session Structure (25 mins)
                </h4>

                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-4 bg-white">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-teal-800">
                        01. Warm-Up Retrieval
                      </span>
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        5 mins
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {activeDayLesson.warmUp}
                    </p>
                  </div>

                  <div className="p-4 bg-white">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-teal-800">
                        02. Hands-On Concrete Activity
                      </span>
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        15 mins
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {activeDayLesson.handsOnActivity}
                    </p>
                  </div>

                  <div className="p-4 bg-white">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-teal-800">
                        03. Whiteboard Show-Me Check
                      </span>
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        5 mins
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {activeDayLesson.showMeCheck}
                    </p>
                  </div>
                </div>
              </div>

              {/* Individual Pupil Differentiation Table for This Session */}
              {activeDayLesson.pupilDifferentiation &&
                activeDayLesson.pupilDifferentiation.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900">
                        Individual Pupil Differentiation — {WEEKDAY_FULL_LABELS[effectiveDay]}
                      </h4>
                      <span className="text-xs text-slate-500">
                        Tailored from GL PTM SAS, Check-in errors &amp; Teacher Logs
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {activeDayLesson.pupilDifferentiation.map((diff) => (
                        <div
                          key={diff.pupilName}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-slate-950">
                              {diff.pupilName}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                              {diff.targetNumbers}
                            </span>
                          </div>
                          <p className="text-slate-700 leading-relaxed">{diff.scaffold}</p>
                          <div className="text-[11px] text-slate-500 pt-0.5">
                            <span className="font-semibold text-slate-700">Desk tool: </span>
                            {diff.manipulative}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Physical Resources Checklist & Session Count */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
                <div>
                  <span className="font-semibold text-slate-800">Desk resources: </span>
                  {activeDayLesson.resourcesNeeded.join(" · ")}
                </div>
                <div className="text-slate-500 tabular-nums">
                  {sessionLogs.filter((l) => l.groupId === activeGroup.id).length} sessions logged this term
                </div>
              </div>
            </div>

            {/* Compact Spiral Question Bank Launcher (Full bank lives in Lesson Projector) */}
            {activeQuestionBank && (
              <div className="bg-white border border-emerald-200/80 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-900 text-teal-300 flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Spiral Question Bank Ready — {WEEKDAY_FULL_LABELS[effectiveDay]} (
                      {activeQuestionBank.warmupRetrieval.length +
                        activeQuestionBank.coreFocus.length +
                        activeQuestionBank.stretchReasoning.length}{" "}
                      questions)
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                      {activeQuestionBank.warmupRetrieval.length} Prior Retrieval ·{" "}
                      {activeQuestionBank.coreFocus.length} Core Focus ·{" "}
                      {activeQuestionBank.stretchReasoning.length} Stretch &amp; Reasoning · Clickable questions, Prev/Next &amp; Reveal Answer on Board
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenQuestionBankInProjector(activeGroup.id, effectiveDay)
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-teal-300 text-xs font-bold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <MonitorPlay className="w-4 h-4" />
                  Open Question Bank in Projector
                </button>
              </div>
            )}

            {/* Quick Pre-Lesson Pupil Snapshot Strip (Accessible directly from Planner Group View) */}
            {snapshotAnalytics && snapshotPupil && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-600 mr-1">
                      Pre-Lesson Pupil Snapshot:
                    </span>
                    {activeGroup.pupils.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSnapshotPupilId(p.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          snapshotPupil.id === p.id
                            ? "bg-emerald-800 text-white border-emerald-800"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-50"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenProfileCard(activeGroup.id, snapshotPupil.id, false)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-semibold text-emerald-900 hover:bg-emerald-50 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-700" />
                    Profile &amp; GL PTM Baseline
                  </button>
                </div>

                <CurrentPupilSnapshotCard
                  analytics={snapshotAnalytics}
                  onRefreshSnapshot={onRefreshPupilSnapshot}
                  refreshing={refreshingSnapshotPupilId === snapshotPupil.id}
                  compact
                />
              </div>
            )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Group Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {isNewGroup ? "Create Numeracy Support Group" : `Edit ${editingGroup?.name}`}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitGroup} className="p-6 space-y-5">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Group Name
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g., P3 Number Builders"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Session Time Slot (20–30 min)
                  </label>
                  <input
                    type="text"
                    value={formTimeSlot}
                    onChange={(e) => setFormTimeSlot(e.target.value)}
                    placeholder="09:15 – 09:40"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Weekly Schedule (Creates one distinct lesson per scheduled day)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["5x", "4x", "3x"] as WeeklySchedule[]).map((sched) => (
                    <button
                      key={sched}
                      type="button"
                      onClick={() => setFormSchedule(sched)}
                      className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        formSchedule === sched
                          ? "bg-teal-700 text-white border-teal-700"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {SCHEDULE_LABELS[sched]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Current Numeracy Focus (CCEA NI Curriculum)
                </label>
                <input
                  type="text"
                  value={formFocus}
                  onChange={(e) => setFormFocus(e.target.value)}
                  placeholder="e.g., Bridging through 10, UK Coins to £1, or 3-Digit Base-10 Exchange"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              {/* Pupils List */}
              <div className="pt-2 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Pupils ({formPupils.length} / 6 — First Name or Initials Only)
                  </label>
                  <span className="text-xs text-slate-500">Recommended: 3–6 pupils</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newPupilName}
                    onChange={(e) => setNewPupilName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddPupilToForm();
                      }
                    }}
                    placeholder="First name or initials (e.g., Caoimhe M.)"
                    className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <select
                    value={newPupilYear}
                    onChange={(e) => setNewPupilYear(e.target.value as YearGroup)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {YEAR_GROUPS.map((yg) => (
                      <option key={yg} value={yg}>
                        {YEAR_GROUP_META[yg].label} ({YEAR_GROUP_META[yg].ptmLevel})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddPupilToForm}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4" />
                    Add
                  </button>
                </div>

                {formPupils.length > 0 && (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                    {formPupils.map((p) => (
                      <div
                        key={p.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-slate-50/50 text-sm"
                      >
                        <span className="font-semibold text-slate-900">{p.name}</span>
                        <div className="flex items-center gap-2">
                          <select
                            value={p.yearGroup}
                            onChange={(e) =>
                              handlePupilYearChange(p.id, e.target.value as YearGroup)
                            }
                            className="px-2.5 py-1 rounded-md border border-slate-300 text-xs bg-white"
                          >
                            {YEAR_GROUPS.map((yg) => (
                              <option key={yg} value={yg}>
                                {yg} ({YEAR_GROUP_META[yg].ptmLevel})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleRemovePupilFromForm(p.id)}
                            className="p-1 text-slate-400 hover:text-red-600"
                            aria-label={`Remove ${p.name}`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isNewGroup ? "Create Group & Plan Week" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Upload / Paste GL PTM Data Modal */}
      {showBulkPtmModal && activeGroup && (
        <BulkPtmImportModal
          activeGroup={activeGroup}
          allGroups={groups}
          onApplyUpdates={onBulkSaveGlPtmBaselines}
          onClose={() => setShowBulkPtmModal(false)}
        />
      )}

      {/* Individual Pupil GL PTM Baseline Edit Modal */}
      {editingPtmPupilId && activeGroup && (() => {
        const targetPupil = activeGroup.pupils.find((p) => p.id === editingPtmPupilId);
        if (!targetPupil) return null;
        return (
          <div
            className="no-print fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label={`Edit GL PTM Baseline for ${targetPupil.name}`}
          >
            <div className="w-full max-w-2xl my-auto">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setEditingPtmPupilId(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-slate-700 text-xs font-bold hover:bg-slate-100"
                >
                  <X className="w-3.5 h-3.5" />
                  Close
                </button>
              </div>
              <GLPtmBaselineSection
                pupil={targetPupil}
                groupId={activeGroup.id}
                onSaveBaseline={onSaveGlPtmBaseline}
                initialEditing
                onDone={() => setEditingPtmPupilId(null)}
              />
            </div>
          </div>
        );
      })()}

      {/* Delete Group Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Delete Support Group?</h3>
            <p className="text-sm text-slate-600">
              This removes the group and its pupil roster from the planner. You can export a JSON backup first if you want to keep a copy.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteGroup(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
              >
                Delete Group
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Management-Ready A4 Print View (Current Week, Archived Week, or All Archived Weeks Termly Log) */}
      {printViewState && activeGroup && (
        <PlannerWeekPrintView
          schoolName={schoolName}
          teacherName={teacherName}
          groupName={activeGroup.name}
          mode={printViewState.mode}
          weeks={printViewState.weeks}
          autoPrint={printViewState.autoPrint}
          onClose={() => setPrintViewState(null)}
        />
      )}
    </div>
  );
}
