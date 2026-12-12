import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardEdit,
  Download,
  FileText,
  KeyRound,
  MonitorPlay,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AssessmentTab from "./components/AssessmentTab";
import PlannerTab from "./components/PlannerTab";
import PrincipalReportTab from "./components/PrincipalReportTab";
import ProgressTab from "./components/ProgressTab";
import ProjectorTab from "./components/ProjectorTab";
import PupilProfileCard from "./components/PupilProfileCard";
import SchoolBadge from "./components/SchoolBadge";
import TeacherLogTab from "./components/TeacherLogTab";
import { EMPTY_HUB_STATE, createDemoHubState } from "./data/demoData";
import {
  GLPtmBaseline,
  HubState,
  ManipulativeTool,
  PTMAssessmentRecord,
  SCHEDULE_DAYS,
  SessionLogEntry,
  SupportGroup,
  TabId,
  WEEKDAY_FULL_LABELS,
  Weekday,
} from "./types";
import {
  GEMINI_MODEL,
  getSavedGeminiKey,
  requestPupilSnapshotAI,
  requestWeeklyLessonsAI,
  saveGeminiKey,
} from "./utils/aiPlanner";
import {
  buildStarterWeeklyLessons,
  computePupilAnalytics,
  getDefaultScheduledDay,
  getLessonForDay,
  getRemainingScheduledDays,
} from "./utils/analytics";

const STORAGE_KEY = "ni_numeracy_hub_v1";

function migrateHubState(parsed: HubState): HubState {
  const demo = createDemoHubState();
  const demoGroupMap = new Map(demo.groups.map((g) => [g.id, g]));

  const schoolName =
    !parsed.schoolName ||
    parsed.schoolName.includes("Ballymena") ||
    parsed.schoolName.includes("Sample")
      ? "St Kieran's Primary School"
      : parsed.schoolName;

  const migratedGroups: SupportGroup[] = parsed.groups.map((group) => {
    const demoGroup = demoGroupMap.get(group.id);
    const schedDays = SCHEDULE_DAYS[group.schedule] ?? SCHEDULE_DAYS["4x"];

    const migratedPupils = group.pupils.map((pupil) => {
      const demoPupil = demoGroup?.pupils.find((dp) => dp.id === pupil.id);
      return {
        ...pupil,
        glPtmBaseline: pupil.glPtmBaseline ?? demoPupil?.glPtmBaseline,
        currentSnapshot: pupil.currentSnapshot ?? demoPupil?.currentSnapshot,
      };
    });

    const existingWeekly = group.weeklyLessons ?? {};
    const hasAllScheduledDays = schedDays.every((d) => Boolean(existingWeekly[d]));

    let weeklyLessons = existingWeekly;
    if (!hasAllScheduledDays) {
      const fallback = demoGroup?.weeklyLessons
        ? demoGroup.weeklyLessons
        : buildStarterWeeklyLessons(
            {
              name: group.name,
              schedule: group.schedule,
              currentFocus: group.currentFocus,
              pupils: migratedPupils,
            },
            group.nextLesson
          );
      weeklyLessons = { ...fallback, ...existingWeekly };
    }

    const firstLesson = weeklyLessons[schedDays[0]] ?? group.nextLesson;

    return {
      ...group,
      pupils: migratedPupils,
      weeklyLessons,
      nextLesson: firstLesson,
    };
  });

  return {
    ...parsed,
    schoolName,
    groups: migratedGroups,
  };
}

function loadInitialState(): HubState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HubState;
      if (parsed && Array.isArray(parsed.groups)) {
        return migrateHubState(parsed);
      }
    }
  } catch {
    // Fall back to demo data if localStorage is corrupt
  }
  return createDemoHubState();
}

const NAV_TABS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "planner", label: "Planner", icon: CalendarDays },
  { id: "assessment", label: "PTM Check-in", icon: ClipboardCheck },
  { id: "progress", label: "Progress", icon: BarChart3 },
  { id: "projector", label: "Projector", icon: MonitorPlay },
  { id: "log", label: "Teacher Log", icon: ClipboardEdit },
  { id: "report", label: "Term Report", icon: FileText },
];

export default function App() {
  const [hubState, setHubState] = useState<HubState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabId>("planner");
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    () => loadInitialState().groups[0]?.id ?? null
  );
  const [selectedDay, setSelectedDay] = useState<Weekday>(() => {
    const firstGroup = loadInitialState().groups[0];
    return firstGroup ? getDefaultScheduledDay(firstGroup.schedule) : "Mon";
  });
  const [projectorTool, setProjectorTool] = useState<ManipulativeTool>(() => {
    const firstGroup = loadInitialState().groups[0];
    if (!firstGroup) return "ten-frames";
    const day = getDefaultScheduledDay(firstGroup.schedule);
    return getLessonForDay(firstGroup, day).recommendedTool;
  });

  // Gemini API key modal state
  const [geminiKey, setGeminiKey] = useState<string>(getSavedGeminiKey);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState("");

  // AI loading & error state
  const [aiUpdatingGroupId, setAiUpdatingGroupId] = useState<string | null>(null);
  const [refreshingSnapshotPupilId, setRefreshingSnapshotPupilId] = useState<string | null>(
    null
  );
  const [aiError, setAiError] = useState<string | null>(null);

  // Toast notifications & confirmations
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Single-page A4 Pupil Profile Card overlay state
  const [profileCardTarget, setProfileCardTarget] = useState<{
    groupId: string;
    pupilId: string;
    autoPrint: boolean;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-save every change to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hubState));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [hubState]);

  function showToast(kind: "ok" | "error", text: string) {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  }

  function openGeminiKeyModal() {
    setKeyDraft(geminiKey);
    setShowKeyModal(true);
  }

  function handleSaveGeminiKeySubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = keyDraft.trim();
    saveGeminiKey(cleaned);
    setGeminiKey(cleaned);
    setShowKeyModal(false);
    setAiError(null);
    showToast(
      "ok",
      cleaned
        ? `Gemini API key saved locally for ${GEMINI_MODEL}.`
        : "Gemini API key cleared from browser storage."
    );
  }

  // Export Backup (JSON)
  function handleExportBackup() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(hubState, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `st-kierans-numeracy-hub-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("ok", `Backup exported as st-kierans-numeracy-hub-backup-${dateStamp}.json`);
  }

  // Import Backup (JSON)
  function handleImportFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rawParsed = JSON.parse(String(reader.result)) as HubState;
        if (
          !rawParsed ||
          !Array.isArray(rawParsed.groups) ||
          !Array.isArray(rawParsed.assessments) ||
          !Array.isArray(rawParsed.sessionLogs)
        ) {
          throw new Error("Invalid NI Numeracy Hub backup file format.");
        }
        const migrated = migrateHubState(rawParsed);
        setHubState(migrated);
        const firstGroup = migrated.groups[0] ?? null;
        setSelectedGroupId(firstGroup?.id ?? null);
        if (firstGroup) {
          const day = getDefaultScheduledDay(firstGroup.schedule);
          setSelectedDay(day);
          setProjectorTool(getLessonForDay(firstGroup, day).recommendedTool);
        }
        showToast(
          "ok",
          `Backup imported: ${migrated.groups.length} groups and ${migrated.assessments.length} check-ins restored.`
        );
      } catch (err) {
        showToast(
          "error",
          err instanceof Error ? err.message : "Could not read JSON backup file."
        );
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleClearDemoData() {
    setHubState(EMPTY_HUB_STATE);
    setSelectedGroupId(null);
    setShowClearConfirm(false);
    showToast("ok", "Demo data cleared. You now have a clean workspace.");
  }

  function handleRestoreDemoData() {
    const demo = createDemoHubState();
    setHubState(demo);
    const first = demo.groups[0];
    setSelectedGroupId(first?.id ?? null);
    if (first) {
      const day = getDefaultScheduledDay(first.schedule);
      setSelectedDay(day);
      setProjectorTool(getLessonForDay(first, day).recommendedTool);
    }
    showToast("ok", "St Kieran's Primary School sample P3, P4 & P5 groups loaded.");
  }

  // Helper to merge regenerated weekly lessons into a group cleanly
  function mergeWeeklyLessonsIntoState(
    groupId: string,
    newLessons: Partial<Record<Weekday, SupportGroup["nextLesson"]>>,
    focusDay?: Weekday
  ) {
    setHubState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.id !== groupId) return g;
        const mergedWeekly = {
          ...g.weeklyLessons,
          ...newLessons,
        };
        const schedDays = SCHEDULE_DAYS[g.schedule];
        const primaryDay =
          focusDay && mergedWeekly[focusDay]
            ? focusDay
            : schedDays.find((d) => Boolean(mergedWeekly[d])) ?? schedDays[0];
        const nextLesson = mergedWeekly[primaryDay] ?? g.nextLesson;
        return {
          ...g,
          weeklyLessons: mergedWeekly,
          nextLesson,
        };
      }),
    }));
  }

  // Generate / Refresh full week's progressive lessons for a group
  async function handleGenerateWeekWithAI(
    groupId: string,
    overrideGroup?: SupportGroup,
    triggerSource: "New Group Creation" | "Generate / Refresh Week's Lessons" = "Generate / Refresh Week's Lessons"
  ) {
    const group =
      overrideGroup ?? hubState.groups.find((g) => g.id === groupId) ?? null;
    if (!group) return;

    const targetDays = SCHEDULE_DAYS[group.schedule];
    setAiUpdatingGroupId(group.id);
    setAiError(null);

    try {
      const latestLog =
        hubState.sessionLogs
          .filter((l) => l.groupId === group.id)
          .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;

      const generated = await requestWeeklyLessonsAI({
        apiKey: geminiKey,
        group,
        assessments: hubState.assessments,
        sessionLogs: hubState.sessionLogs,
        targetDays,
        latestLog,
        triggerSource,
      });

      const firstDay = targetDays[0];
      mergeWeeklyLessonsIntoState(group.id, generated, firstDay);
      setSelectedDay(firstDay);
      if (generated[firstDay]) {
        setProjectorTool(generated[firstDay]!.recommendedTool);
      }
      showToast(
        "ok",
        `Generated ${targetDays.length} progressive, pupil-differentiated lessons for ${group.name} (${targetDays.join(", ")}).`
      );
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Failed to generate weekly lessons with Gemini."
      );
    } finally {
      setAiUpdatingGroupId(null);
    }
  }

  // Group CRUD (auto-generates full week's lessons on new group creation if Gemini key is configured)
  function handleSaveGroup(group: SupportGroup, isNew: boolean) {
    setHubState((prev) => ({
      ...prev,
      groups: isNew
        ? [...prev.groups, group]
        : prev.groups.map((g) => (g.id === group.id ? group : g)),
    }));
    setSelectedGroupId(group.id);
    const firstDay = SCHEDULE_DAYS[group.schedule][0];
    setSelectedDay(firstDay);
    setProjectorTool(getLessonForDay(group, firstDay).recommendedTool);

    if (isNew) {
      if (geminiKey.trim()) {
        showToast(
          "ok",
          `Created "${group.name}". Generating ${SCHEDULE_DAYS[group.schedule].length} progressive lessons with Gemini...`
        );
        void handleGenerateWeekWithAI(group.id, group, "New Group Creation");
      } else {
        showToast(
          "ok",
          `Created "${group.name}" with starter weekly lessons. Add your Gemini API key to personalise them with AI.`
        );
      }
    } else {
      showToast("ok", `Updated "${group.name}".`);
    }
  }

  function handleDeleteGroup(groupId: string) {
    setHubState((prev) => {
      const nextGroups = prev.groups.filter((g) => g.id !== groupId);
      setSelectedGroupId((cur) => (cur === groupId ? nextGroups[0]?.id ?? null : cur));
      return {
        ...prev,
        groups: nextGroups,
      };
    });
    showToast("ok", "Support group deleted.");
  }

  // Post-Lesson Teacher Log Submission -> Auto-Regenerate Remaining Upcoming Weekly Lessons
  async function handleSubmitSessionLog(
    entry: SessionLogEntry
  ): Promise<{ aiUpdated: boolean; updatedDays?: Weekday[]; aiError?: string }> {
    const group = hubState.groups.find((g) => g.id === entry.groupId);
    const nextLogs = [...hubState.sessionLogs, entry];
    setHubState((prev) => ({
      ...prev,
      sessionLogs: [...prev.sessionLogs, entry],
    }));

    if (!group) return { aiUpdated: false, aiError: "Group not found." };

    const targetDays = getRemainingScheduledDays(
      group.schedule,
      entry.sessionDay,
      entry.date
    );

    setAiUpdatingGroupId(group.id);
    setAiError(null);
    try {
      const regenerated = await requestWeeklyLessonsAI({
        apiKey: geminiKey,
        group,
        assessments: hubState.assessments,
        sessionLogs: nextLogs,
        targetDays,
        latestLog: entry,
        triggerSource: "Post-Lesson Teacher Log",
      });

      const nextFocusDay = targetDays[0];
      mergeWeeklyLessonsIntoState(group.id, regenerated, nextFocusDay);
      setSelectedDay(nextFocusDay);
      if (regenerated[nextFocusDay]) {
        setProjectorTool(regenerated[nextFocusDay]!.recommendedTool);
      }
      return { aiUpdated: true, updatedDays: targetDays };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gemini request could not complete.";
      setAiError(message);
      return { aiUpdated: false, aiError: message };
    } finally {
      setAiUpdatingGroupId(null);
    }
  }

  // PTM-Style Adaptive Assessment Completion -> Auto-Regenerate Remaining Upcoming Weekly Lessons
  async function handleCompleteAssessment(
    record: PTMAssessmentRecord,
    groupId: string
  ): Promise<{ aiUpdated: boolean; updatedDays?: Weekday[]; aiError?: string }> {
    const nextAssessments = [...hubState.assessments, record];
    setHubState((prev) => ({
      ...prev,
      assessments: [...prev.assessments, record],
    }));

    const group = hubState.groups.find((g) => g.id === groupId);
    if (!group) return { aiUpdated: false, aiError: "Group not found." };

    const latestLog =
      hubState.sessionLogs
        .filter((l) => l.groupId === groupId)
        .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;

    const targetDays = getRemainingScheduledDays(group.schedule, null, record.date);

    setAiUpdatingGroupId(groupId);
    setAiError(null);
    try {
      const regenerated = await requestWeeklyLessonsAI({
        apiKey: geminiKey,
        group,
        assessments: nextAssessments,
        sessionLogs: hubState.sessionLogs,
        targetDays,
        latestLog,
        latestAssessment: record,
        triggerSource: "PTM-Style Adaptive Check-in",
      });

      const nextFocusDay = targetDays[0];
      mergeWeeklyLessonsIntoState(groupId, regenerated, nextFocusDay);
      setSelectedDay(nextFocusDay);
      if (regenerated[nextFocusDay]) {
        setProjectorTool(regenerated[nextFocusDay]!.recommendedTool);
      }
      return { aiUpdated: true, updatedDays: targetDays };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gemini request could not complete.";
      setAiError(message);
      return { aiUpdated: false, aiError: message };
    } finally {
      setAiUpdatingGroupId(null);
    }
  }

  // Save Formal GL Assessment PTM Baseline per Pupil
  function handleSaveGlPtmBaseline(
    groupId: string,
    pupilId: string,
    baseline: GLPtmBaseline
  ) {
    setHubState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              pupils: g.pupils.map((p) =>
                p.id === pupilId ? { ...p, glPtmBaseline: baseline } : p
              ),
            }
      ),
    }));
    showToast(
      "ok",
      `Saved GL Assessment PTM Baseline (SAS ${baseline.sas}, Stanine ${baseline.stanine}).`
    );
  }

  // Refresh Individual Current Pupil Snapshot with Gemini 3.5 Flash Lite
  async function handleRefreshPupilSnapshot(groupId: string, pupilId: string) {
    const group = hubState.groups.find((g) => g.id === groupId);
    const pupil = group?.pupils.find((p) => p.id === pupilId);
    if (!group || !pupil) return;

    setRefreshingSnapshotPupilId(pupilId);
    setAiError(null);
    try {
      const snapshot = await requestPupilSnapshotAI({
        apiKey: geminiKey,
        pupil,
        group,
        assessments: hubState.assessments,
        sessionLogs: hubState.sessionLogs,
      });

      setHubState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id !== groupId
            ? g
            : {
                ...g,
                pupils: g.pupils.map((p) =>
                  p.id === pupilId ? { ...p, currentSnapshot: snapshot } : p
                ),
              }
        ),
      }));
      showToast("ok", `Refreshed Current Pupil Snapshot for ${pupil.name}.`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not refresh pupil snapshot.";
      setAiError(message);
      showToast("error", message);
    } finally {
      setRefreshingSnapshotPupilId(null);
    }
  }

  function handleUpdateProfileNote(groupId: string, pupilId: string, note: string) {
    setHubState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              pupils: g.pupils.map((p) =>
                p.id === pupilId ? { ...p, profileNote: note } : p
              ),
            }
      ),
    }));
  }

  function handleUpdateReportMeta(
    patch: Partial<
      Pick<HubState, "schoolName" | "termLabel" | "teacherName" | "principalSummary">
    >
  ) {
    setHubState((prev) => ({ ...prev, ...patch }));
  }

  // Compute active profile card analytics if open
  const profileCardAnalytics = useMemo(() => {
    if (!profileCardTarget) return null;
    const grp = hubState.groups.find((g) => g.id === profileCardTarget.groupId);
    const pup = grp?.pupils.find((p) => p.id === profileCardTarget.pupilId);
    if (!grp || !pup) return null;
    return computePupilAnalytics(pup, grp, hubState.assessments, hubState.sessionLogs);
  }, [profileCardTarget, hubState.groups, hubState.assessments, hubState.sessionLogs]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <div className="app-main-shell min-h-screen flex flex-col">
        {/* Top Utility Bar (Hidden when Printing) */}
        <header className="no-print bg-white border-b border-slate-200">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            {/* St Kieran's Primary School Inline SVG Crest + Wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab("planner")}
              className="flex items-center gap-3 text-left shrink-0 group"
            >
              <SchoolBadge className="w-10 h-10 shrink-0" />
              <div className="leading-tight">
                <div className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-950 group-hover:text-teal-800 transition-colors whitespace-nowrap">
                  St Kieran&apos;s Primary School
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] font-semibold text-teal-700 whitespace-nowrap">
                    NI Numeracy Support Hub
                  </span>
                  <span
                    className="inline-flex items-center px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 font-mono text-[10px] font-semibold text-slate-600 tabular-nums whitespace-nowrap"
                    title={`Deployed build: ${__APP_VERSION__} (${__APP_BUILD_DATE__})`}
                  >
                    {__APP_VERSION__} · {__APP_BUILD_DATE__}
                  </span>
                </div>
              </div>
            </button>

            {/* Gemini Key + Local JSON Backup + Demo Data Controls */}
            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={openGeminiKeyModal}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  geminiKey
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                    : "border-teal-700 bg-teal-700 text-white hover:bg-teal-800"
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                {geminiKey ? "Gemini Key Saved" : "Set Gemini Key"}
              </button>

              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-teal-700" />
                Export Backup (JSON)
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-teal-700" />
                Import Backup (JSON)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFileChange}
                className="hidden"
              />

              {hubState.groups.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Demo Data
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRestoreDemoData}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-teal-200 bg-teal-50 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Load Demo Data
                </button>
              )}
            </div>
          </div>

          {/* 6-Tab Workspace Navigation Strip */}
          <nav
            aria-label="Primary workspace tabs"
            className="border-t border-slate-100 bg-white"
          >
            <div className="max-w-[1380px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative inline-flex items-center gap-2 px-4 py-3.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? "text-teal-800"
                        : "text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                    {active && (
                      <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-teal-700 rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        </header>

        {/* Inline Toast Feedback */}
        {toast && (
          <div className="no-print max-w-[1380px] w-full mx-auto px-4 sm:px-6 pt-4">
            <div
              className={`px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
                toast.kind === "ok"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-red-50 border-red-200 text-red-900"
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Active Tab Viewport */}
        <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 print:p-0 print:max-w-none">
          {activeTab === "planner" && (
            <PlannerTab
              groups={hubState.groups}
              assessments={hubState.assessments}
              sessionLogs={hubState.sessionLogs}
              selectedGroupId={selectedGroupId}
              selectedDay={selectedDay}
              onSelectGroup={setSelectedGroupId}
              onSelectDay={setSelectedDay}
              onSaveGroup={handleSaveGroup}
              onDeleteGroup={handleDeleteGroup}
              onLaunchProjector={(groupId, day, tool) => {
                setSelectedGroupId(groupId);
                setSelectedDay(day);
                setProjectorTool(tool);
                setActiveTab("projector");
              }}
              onOpenTeacherLog={(groupId) => {
                setSelectedGroupId(groupId);
                setActiveTab("log");
              }}
              onOpenProfileCard={(groupId, pupilId, autoPrint = false) =>
                setProfileCardTarget({ groupId, pupilId, autoPrint })
              }
              onGenerateWeekWithAI={(groupId) => handleGenerateWeekWithAI(groupId)}
              onRefreshPupilSnapshot={handleRefreshPupilSnapshot}
              aiUpdatingGroupId={aiUpdatingGroupId}
              refreshingSnapshotPupilId={refreshingSnapshotPupilId}
              aiError={aiError}
              onClearAiError={() => setAiError(null)}
              onRestoreDemoData={handleRestoreDemoData}
            />
          )}

          {activeTab === "assessment" && (
            <AssessmentTab
              groups={hubState.groups}
              assessments={hubState.assessments}
              onCompleteAssessment={handleCompleteAssessment}
              onNavigateToPlanner={(groupId, day) => {
                setSelectedGroupId(groupId);
                if (day) setSelectedDay(day);
                setActiveTab("planner");
              }}
            />
          )}

          {activeTab === "progress" && (
            <ProgressTab
              groups={hubState.groups}
              assessments={hubState.assessments}
              sessionLogs={hubState.sessionLogs}
              onOpenProfileCard={(groupId, pupilId, autoPrint = false) =>
                setProfileCardTarget({ groupId, pupilId, autoPrint })
              }
              onSaveGlPtmBaseline={handleSaveGlPtmBaseline}
              onRefreshPupilSnapshot={handleRefreshPupilSnapshot}
              refreshingSnapshotPupilId={refreshingSnapshotPupilId}
            />
          )}

          {activeTab === "projector" && (
            <ProjectorTab
              groups={hubState.groups}
              selectedGroupId={selectedGroupId}
              selectedDay={selectedDay}
              activeTool={projectorTool}
              onSelectGroup={setSelectedGroupId}
              onSelectDay={setSelectedDay}
              onSelectTool={setProjectorTool}
            />
          )}

          {activeTab === "log" && (
            <TeacherLogTab
              groups={hubState.groups}
              sessionLogs={hubState.sessionLogs}
              selectedGroupId={selectedGroupId}
              onSelectGroup={setSelectedGroupId}
              onSubmitSessionLog={handleSubmitSessionLog}
              onNavigateToPlanner={(groupId, day) => {
                setSelectedGroupId(groupId);
                if (day) setSelectedDay(day);
                setActiveTab("planner");
              }}
            />
          )}

          {activeTab === "report" && (
            <PrincipalReportTab
              state={hubState}
              onUpdateReportMeta={handleUpdateReportMeta}
              onOpenProfileCard={(groupId, pupilId, autoPrint = false) =>
                setProfileCardTarget({ groupId, pupilId, autoPrint })
              }
            />
          )}
        </main>

        {/* Quiet Footer (Hidden when Printing) */}
        <footer className="no-print border-t border-slate-200 bg-white mt-auto">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              St Kieran&apos;s Primary School · CCEA Northern Ireland Curriculum (P2–P7 / GL PTM 6–11)
            </span>
            <span>
              Saved locally in browser storage · Active day: {WEEKDAY_FULL_LABELS[selectedDay]} · Use Export Backup (JSON) for USB archiving
            </span>
          </div>
        </footer>
      </div>

      {/* Set Gemini API Key Modal */}
      {showKeyModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Set Gemini API Key ({GEMINI_MODEL})
              </h3>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your key is stored only in this browser&apos;s local storage so St Kieran&apos;s NI Numeracy Hub can generate per-day differentiated weekly lessons and Current Pupil Snapshots directly from static hosting. Leave blank and save to clear.
            </p>
            <form onSubmit={handleSaveGeminiKeySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Gemini API Key
                </label>
                <input
                  type="password"
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  placeholder="AIza..."
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowKeyModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
                >
                  Save Key Locally
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clear Demo Data Confirmation Modal */}
      {showClearConfirm && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Clear All Current Data?</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              This removes the sample groups, check-ins, and teacher logs so you can start fresh with your own school groups. Export a JSON backup first if you want to keep any changes.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearDemoData}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
              >
                Clear Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Single-Page A4 Pupil Profile Card Overlay */}
      {profileCardAnalytics && (
        <PupilProfileCard
          analytics={profileCardAnalytics}
          schoolName={hubState.schoolName}
          termLabel={hubState.termLabel}
          teacherName={hubState.teacherName}
          onUpdateProfileNote={handleUpdateProfileNote}
          onSaveGlPtmBaseline={handleSaveGlPtmBaseline}
          onRefreshPupilSnapshot={handleRefreshPupilSnapshot}
          refreshingSnapshot={
            refreshingSnapshotPupilId === profileCardAnalytics.pupil.id
          }
          onClose={() => setProfileCardTarget(null)}
          autoPrint={profileCardTarget?.autoPrint}
        />
      )}
    </div>
  );
}
