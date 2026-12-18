import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardEdit,
  Download,
  FileCheck2,
  FileText,
  HardDrive,
  Info,
  KeyRound,
  Lock,
  MonitorPlay,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tablet,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AssessmentTab from "./components/AssessmentTab";
import { BulkPtmUpdateItem } from "./components/BulkPtmImportModal";
import PlannerTab from "./components/PlannerTab";
import PrincipalReportTab from "./components/PrincipalReportTab";
import ProgressTab from "./components/ProgressTab";
import ProjectorTab from "./components/ProjectorTab";
import PupilIpadMode from "./components/PupilIpadMode";
import PupilProfileCard from "./components/PupilProfileCard";
import SchoolBadge from "./components/SchoolBadge";
import TeacherLogTab from "./components/TeacherLogTab";
import WelcomeGate from "./components/WelcomeGate";
import WhatsNewModal from "./components/WhatsNewModal";
import { EMPTY_HUB_STATE, createDemoHubState } from "./data/demoData";
import {
  GLPtmBaseline,
  HubState,
  LessonPlan,
  LessonVisualConfig,
  ManipulativeTool,
  PTMAssessmentRecord,
  ProjectedQuestionSet,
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
  requestLessonQuestionBankAI,
  requestPupilSnapshotAI,
  requestWeeklyLessonsAI,
  saveGeminiKey,
} from "./utils/aiPlanner";
import {
  buildFallbackPupilSnapshot,
  buildStarterQuestionBank,
  buildStarterWeeklyLessons,
  computePupilAnalytics,
  createWeeklyArchiveSnapshot,
  getDefaultScheduledDay,
  getLessonForDay,
  getMondayOfWeekIso,
  getPupilAssessments,
  getRemainingScheduledDays,
  labelPupilAssessments,
  upsertWeeklyArchive,
} from "./utils/analytics";
import {
  AutoBackupFileHandle,
  pickAutoBackupFile,
  writeAutoBackupFile,
} from "./utils/fileBackup";
import {
  DEFAULT_TEACHER_PIN,
  getTeacherPin,
  loadFrozenIpadResult,
  loadIpadModeActive,
  saveIpadModeActive,
  saveTeacherPin,
  verifyTeacherPin,
} from "./utils/ipadCheckIn";
import { TAB_THEMES } from "./utils/tabThemes";

const STORAGE_KEY = "ni_numeracy_hub_v1";
const LAST_SEEN_VERSION_KEY = "stkierans_last_seen_version";

function migrateHubState(parsed: HubState): HubState {
  const demo = createDemoHubState();
  const demoGroupMap = new Map(demo.groups.map((g) => [g.id, g]));
  const logs = Array.isArray(parsed.sessionLogs) ? parsed.sessionLogs : [];

  const schoolName =
    !parsed.schoolName ||
    parsed.schoolName.includes("Ballymena") ||
    parsed.schoolName.includes("Sample")
      ? "St Kieran's Primary School"
      : parsed.schoolName;

  const migratedGroups: SupportGroup[] = parsed.groups.map((group) => {
    const demoGroup = demoGroupMap.get(group.id);
    const schedDays = SCHEDULE_DAYS[group.schedule] ?? SCHEDULE_DAYS["4x"];
    const groupLogs = logs.filter((l) => l.groupId === group.id);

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

    let weeklyLessons: Partial<Record<Weekday, LessonPlan>> = existingWeekly;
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

    // Gently hydrate missing spiral question banks & v1.5 demo visual configs without overwriting AI/user edits
    const hydratedWeekly: Partial<Record<Weekday, LessonPlan>> = { ...weeklyLessons };
    schedDays.forEach((day, idx) => {
      let lesson = hydratedWeekly[day];
      if (!lesson) return;

      const demoDayLesson = demoGroup?.weeklyLessons?.[day];
      if (!lesson.updatedByAI && !lesson.visualConfig && demoDayLesson?.visualConfig) {
        lesson = {
          ...lesson,
          recommendedTool: demoDayLesson.recommendedTool,
          visualSummary: demoDayLesson.visualSummary,
          visualConfig: demoDayLesson.visualConfig,
        };
      }

      if (!lesson.questionBank) {
        lesson = {
          ...lesson,
          questionBank: buildStarterQuestionBank(
            {
              name: group.name,
              currentFocus: group.currentFocus,
              pupils: migratedPupils,
            },
            lesson,
            groupLogs,
            idx
          ),
        };
      }

      hydratedWeekly[day] = lesson;
    });

    const firstLesson = hydratedWeekly[schedDays[0]] ?? group.nextLesson;

    return {
      ...group,
      pupils: migratedPupils,
      weeklyLessons: hydratedWeekly,
      nextLesson: firstLesson,
      activeWeekCommencing: group.activeWeekCommencing ?? getMondayOfWeekIso(),
      weeklyArchives: Array.isArray(group.weeklyArchives)
        ? group.weeklyArchives
        : demoGroup?.weeklyArchives ?? [],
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
  return migrateHubState(createDemoHubState());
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
  const [projectorVisualConfig, setProjectorVisualConfig] = useState<
    LessonVisualConfig | undefined
  >(() => {
    const firstGroup = loadInitialState().groups[0];
    if (!firstGroup) return undefined;
    const day = getDefaultScheduledDay(firstGroup.schedule);
    return getLessonForDay(firstGroup, day).visualConfig;
  });
  const [projectedQuestions, setProjectedQuestions] =
    useState<ProjectedQuestionSet | null>(null);

  // Gemini API key modal state
  const [geminiKey, setGeminiKey] = useState<string>(getSavedGeminiKey);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState("");

  // AI loading & error state
  const [aiUpdatingGroupId, setAiUpdatingGroupId] = useState<string | null>(null);
  const [generatingQuestionsKey, setGeneratingQuestionsKey] = useState<string | null>(
    null
  );
  const [refreshingSnapshotPupilId, setRefreshingSnapshotPupilId] = useState<string | null>(
    null
  );
  const [aiError, setAiError] = useState<string | null>(null);

  // Auto-Backup Linked File + Unsaved Warning state
  const [linkedBackupHandle, setLinkedBackupHandle] =
    useState<AutoBackupFileHandle | null>(null);
  const [lastAutoBackupTime, setLastAutoBackupTime] = useState<string | null>(null);
  const [backupFallbackNotice, setBackupFallbackNotice] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Toast notifications & confirmations
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showLoadSampleConfirm, setShowLoadSampleConfirm] = useState(false);

  // Entry Gate View: Welcome Screen (Pupil vs Teacher), Locked Pupil iPad Mode, or Unlocked Teacher Hub
  const [entryView, setEntryView] = useState<"welcome" | "pupil" | "teacher">(() =>
    loadIpadModeActive() || Boolean(loadFrozenIpadResult()) ? "pupil" : "welcome"
  );

  // Change Teacher PIN modal state (6-digit PIN stored in localStorage, default 112233)
  const [showPinSettingsModal, setShowPinSettingsModal] = useState(false);
  const [currentPinDraft, setCurrentPinDraft] = useState("");
  const [newPinDraft, setNewPinDraft] = useState("");
  const [confirmPinDraft, setConfirmPinDraft] = useState("");
  const [pinSettingsError, setPinSettingsError] = useState<string | null>(null);

  function openPinSettingsModal() {
    setCurrentPinDraft("");
    setNewPinDraft("");
    setConfirmPinDraft("");
    setPinSettingsError(null);
    setShowPinSettingsModal(true);
  }

  function handleSaveNewTeacherPin(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyTeacherPin(currentPinDraft)) {
      setPinSettingsError("Current 6-digit Teacher PIN is incorrect.");
      return;
    }
    if (!/^\d{6}$/.test(newPinDraft)) {
      setPinSettingsError("New Teacher PIN must be exactly 6 digits (0–9).");
      return;
    }
    if (newPinDraft !== confirmPinDraft) {
      setPinSettingsError("New PIN and confirmation PIN do not match.");
      return;
    }
    if (!saveTeacherPin(newPinDraft)) {
      setPinSettingsError("Could not save PIN. Please enter 6 digits.");
      return;
    }
    setShowPinSettingsModal(false);
    showToast("ok", "Updated 6-digit Teacher PIN locally on this device.");
  }

  function handleEnterIpadMode() {
    saveIpadModeActive(true);
    setEntryView("pupil");
  }

  function handleSwitchToWelcome() {
    saveIpadModeActive(false);
    setEntryView("welcome");
  }

  function handleExitIpadToTeacherHub() {
    saveIpadModeActive(false);
    setEntryView("teacher");
  }

  function handleImportIpadAssessments(records: PTMAssessmentRecord[]) {
    if (records.length === 0) return;

    const affectedPupilIds = new Set(records.map((r) => r.pupilId));
    const nextAssessments = [...hubState.assessments, ...records];
    const currentLogs = hubState.sessionLogs;

    // Synchronously update assessments + refresh each affected pupil's Top Narrative Summary
    setHubState((prev) => {
      const mergedAssessments = [...prev.assessments, ...records];
      const updatedGroups = prev.groups.map((group) => ({
        ...group,
        pupils: group.pupils.map((pupil) => {
          if (!affectedPupilIds.has(pupil.id)) return pupil;
          const analytics = computePupilAnalytics(
            pupil,
            group,
            mergedAssessments,
            prev.sessionLogs
          );
          const refreshed = buildFallbackPupilSnapshot(analytics);
          return {
            ...pupil,
            currentSnapshot: refreshed,
          };
        }),
      }));
      return {
        ...prev,
        assessments: mergedAssessments,
        groups: updatedGroups,
      };
    });

    showToast(
      "ok",
      `Imported ${records.length} iPad check-in ${
        records.length === 1 ? "result" : "results"
      } and synced pupil summaries.`
    );

    // If Gemini API key is configured, also refresh each imported pupil's AI narrative in the background
    if (geminiKey.trim()) {
      const allPupils = hubState.groups.flatMap((g) => g.pupils);
      const targets: Array<{ group: SupportGroup; pupil: SupportGroup["pupils"][number] }> = [];
      hubState.groups.forEach((group) => {
        group.pupils.forEach((pupil) => {
          if (affectedPupilIds.has(pupil.id)) {
            targets.push({ group, pupil });
          }
        });
      });

      targets.forEach(({ group, pupil }) => {
        const pupilAssessments = getPupilAssessments(pupil.id, nextAssessments);
        const labeled = labelPupilAssessments(pupilAssessments);
        const latestLabeled = labeled[labeled.length - 1] ?? null;

        void requestPupilSnapshotAI({
          apiKey: geminiKey,
          pupil,
          group,
          assessments: nextAssessments,
          sessionLogs: currentLogs,
          allPupils,
        })
          .then((aiSnapshot) => {
            const stampedSnapshot = {
              ...aiSnapshot,
              syncedCheckInDate: latestLabeled?.record.date,
              syncedCheckInLabel: latestLabeled?.periodLabel,
            };
            setHubState((prev) => ({
              ...prev,
              groups: prev.groups.map((g) =>
                g.id !== group.id
                  ? g
                  : {
                      ...g,
                      pupils: g.pupils.map((p) =>
                        p.id === pupil.id ? { ...p, currentSnapshot: stampedSnapshot } : p
                      ),
                    }
              ),
            }));
          })
          .catch(() => {
            // Fallback synced snapshot is already in place
          });
      });
    }
  }

  // What's New & Release Notes modal (auto-opens once in Teacher Hub when a new version deploys)
  const [showWhatsNew, setShowWhatsNew] = useState<boolean>(false);

  useEffect(() => {
    if (entryView !== "teacher") return;
    try {
      if (window.localStorage.getItem(LAST_SEEN_VERSION_KEY) !== __APP_VERSION__) {
        setShowWhatsNew(true);
        window.localStorage.setItem(LAST_SEEN_VERSION_KEY, __APP_VERSION__);
      }
    } catch {
      // Ignore storage errors
    }
  }, [entryView]);

  function handleCloseWhatsNew() {
    try {
      window.localStorage.setItem(LAST_SEEN_VERSION_KEY, __APP_VERSION__);
    } catch {
      // Ignore storage errors
    }
    setShowWhatsNew(false);
  }

  // Single-page A4 Pupil Profile Card overlay state
  const [profileCardTarget, setProfileCardTarget] = useState<{
    groupId: string;
    pupilId: string;
    autoPrint: boolean;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isInitialMountRef = useRef(true);
  const skipDirtyOnceRef = useRef(false);

  // Auto-save every change to localStorage + track unsaved state + auto-write linked backup file
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hubState));
    } catch {
      // Ignore storage quota errors cleanly
    }

    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    if (skipDirtyOnceRef.current) {
      skipDirtyOnceRef.current = false;
      return;
    }

    if (linkedBackupHandle) {
      const handle = linkedBackupHandle;
      const timer = window.setTimeout(async () => {
        try {
          await writeAutoBackupFile(handle, hubState);
          setLastAutoBackupTime(
            new Date().toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })
          );
          setHasUnsavedChanges(false);
        } catch {
          setLinkedBackupHandle(null);
          setHasUnsavedChanges(true);
          setBackupFallbackNotice(
            "Could not auto-write to the linked backup file (drive disconnected or permission expired). Re-link or use Export Backup (JSON)."
          );
        }
      }, 350);
      return () => window.clearTimeout(timer);
    } else {
      setHasUnsavedChanges(true);
    }
  }, [hubState, linkedBackupHandle]);

  // Trigger standard beforeunload warning when unlinked and unsaved changes exist
  useEffect(() => {
    if (linkedBackupHandle || !hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [linkedBackupHandle, hasUnsavedChanges]);

  function showToast(kind: "ok" | "error", text: string) {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5500);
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

  // Link Auto-Backup File via File System Access API
  async function handleLinkAutoBackup() {
    setBackupFallbackNotice(null);
    const result = await pickAutoBackupFile();
    if (result.status === "cancelled") return;
    if (result.status === "blocked") {
      setBackupFallbackNotice(result.reason);
      return;
    }

    try {
      await writeAutoBackupFile(result.handle, hubState);
      setLinkedBackupHandle(result.handle);
      setHasUnsavedChanges(false);
      setLastAutoBackupTime(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
      showToast(
        "ok",
        `Auto-Backup Linked to ${result.handle.name}. All future changes will save directly to this file.`
      );
    } catch {
      setBackupFallbackNotice(
        "Browser blocked writing to the chosen file. Manual Export / Import Backup (JSON) remains available."
      );
    }
  }

  function handleUnlinkAutoBackup() {
    setLinkedBackupHandle(null);
    setLastAutoBackupTime(null);
    showToast("ok", "Auto-backup file unlinked. Use Export Backup (JSON) to save manually.");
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
    setHasUnsavedChanges(false);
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
        skipDirtyOnceRef.current = true;
        setHubState(migrated);
        setHasUnsavedChanges(false);
        const firstGroup = migrated.groups[0] ?? null;
        setSelectedGroupId(firstGroup?.id ?? null);
        if (firstGroup) {
          const day = getDefaultScheduledDay(firstGroup.schedule);
          const l = getLessonForDay(firstGroup, day);
          setSelectedDay(day);
          setProjectorTool(l.recommendedTool);
          setProjectorVisualConfig(l.visualConfig);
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
    setProjectedQuestions(null);
    setProjectorVisualConfig(undefined);
    setShowClearConfirm(false);
    showToast("ok", "Demo data cleared. You now have a clean workspace.");
  }

  function handleRestoreDemoData() {
    const demo = migrateHubState(createDemoHubState());
    setHubState(demo);
    setProjectedQuestions(null);
    setShowLoadSampleConfirm(false);
    const first = demo.groups[0];
    setSelectedGroupId(first?.id ?? null);
    if (first) {
      const day = getDefaultScheduledDay(first.schedule);
      const l = getLessonForDay(first, day);
      setSelectedDay(day);
      setProjectorTool(l.recommendedTool);
      setProjectorVisualConfig(l.visualConfig);
    }
    showToast(
      "ok",
      "Loaded 4 sample St Kieran's groups (P4 Triangles, P5 Pentagons, P6 Hexagons & P7 Octagons — 20 pupils)."
    );
  }

  // Helper to attach fresh 20–25 spiral question banks to every newly generated session
  async function attachSpiralBanksToLessons(
    group: SupportGroup,
    generatedLessons: Partial<Record<Weekday, LessonPlan>>,
    assessments: PTMAssessmentRecord[],
    sessionLogs: SessionLogEntry[]
  ): Promise<Partial<Record<Weekday, LessonPlan>>> {
    const entries = Object.entries(generatedLessons) as Array<[Weekday, LessonPlan]>;
    if (entries.length === 0) return generatedLessons;

    const groupWithNewLessons: SupportGroup = {
      ...group,
      weeklyLessons: {
        ...group.weeklyLessons,
        ...generatedLessons,
      },
    };
    const groupLogs = sessionLogs.filter((l) => l.groupId === group.id);

    const allHubPupils = hubState.groups.flatMap((g) => g.pupils);
    const bankResults = await Promise.allSettled(
      entries.map(([day, lesson]) =>
        requestLessonQuestionBankAI({
          apiKey: geminiKey,
          group: groupWithNewLessons,
          day,
          lesson,
          assessments,
          sessionLogs,
          appendMode: false,
          allPupils: allHubPupils,
        })
      )
    );

    const enriched: Partial<Record<Weekday, LessonPlan>> = {};
    entries.forEach(([day, lesson], idx) => {
      const outcome = bankResults[idx];
      if (outcome.status === "fulfilled") {
        enriched[day] = {
          ...lesson,
          questionBank: outcome.value,
        };
      } else {
        enriched[day] = {
          ...lesson,
          questionBank: buildStarterQuestionBank(group, lesson, groupLogs, idx),
        };
      }
    });

    return enriched;
  }

  // Helper to merge regenerated weekly lessons into a group cleanly
  function mergeWeeklyLessonsIntoState(
    groupId: string,
    newLessons: Partial<Record<Weekday, LessonPlan>>,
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

  // Manual snapshot: Save Current Week to History (weeklyArchives)
  function handleSaveCurrentWeekToHistory(groupId: string) {
    const group = hubState.groups.find((g) => g.id === groupId);
    if (!group) return;
    const snapshot = createWeeklyArchiveSnapshot(
      group,
      hubState.sessionLogs,
      "manual"
    );
    setHubState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id !== groupId
          ? g
          : {
              ...g,
              weeklyArchives: upsertWeeklyArchive(g.weeklyArchives, snapshot),
            }
      ),
    }));
    showToast(
      "ok",
      `Saved W/C ${snapshot.weekLabel} (${SCHEDULE_DAYS[group.schedule].length} sessions & ${snapshot.sessionLogs.length} ${
        snapshot.sessionLogs.length === 1 ? "log" : "logs"
      }) to ${group.name}'s Week History.`
    );
  }

  // Generate / Refresh full week's progressive lessons + 20–25 spiral question banks
  // Automatically archives the current week into weeklyArchives before replacing it!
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
          .sort(
            (a, b) =>
              b.date.localeCompare(a.date) ||
              (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
          )[0] ?? null;

      const generated = await requestWeeklyLessonsAI({
        apiKey: geminiKey,
        group,
        assessments: hubState.assessments,
        sessionLogs: hubState.sessionLogs,
        targetDays,
        latestLog,
        allPupils: hubState.groups.flatMap((g) => g.pupils),
        triggerSource,
      });

      const withSpiralBanks = await attachSpiralBanksToLessons(
        group,
        generated,
        hubState.assessments,
        hubState.sessionLogs
      );

      // Automatically archive the completed/previous week right before replacing the active week
      let archivedWeekLabel: string | null = null;
      if (triggerSource === "Generate / Refresh Week's Lessons") {
        const archiveEntry = createWeeklyArchiveSnapshot(
          group,
          hubState.sessionLogs,
          "auto"
        );
        archivedWeekLabel = archiveEntry.weekLabel;
        const currentMonday = getMondayOfWeekIso();
        setHubState((prev) => ({
          ...prev,
          groups: prev.groups.map((g) =>
            g.id !== group.id
              ? g
              : {
                  ...g,
                  activeWeekCommencing: currentMonday,
                  weeklyArchives: upsertWeeklyArchive(g.weeklyArchives, archiveEntry),
                }
          ),
        }));
      }

      const firstDay = targetDays[0];
      mergeWeeklyLessonsIntoState(group.id, withSpiralBanks, firstDay);
      setSelectedDay(firstDay);
      if (withSpiralBanks[firstDay]) {
        setProjectorTool(withSpiralBanks[firstDay]!.recommendedTool);
        setProjectorVisualConfig(withSpiralBanks[firstDay]!.visualConfig);
      }
      showToast(
        "ok",
        archivedWeekLabel
          ? `Archived W/C ${archivedWeekLabel} to Week History & generated ${targetDays.length} Teacher-Log-adapted lessons for ${group.name}.`
          : `Generated ${targetDays.length} progressive lessons & spiral question banks for ${group.name} (${targetDays.join(", ")}).`
      );
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Failed to generate weekly lessons with Gemini."
      );
    } finally {
      setAiUpdatingGroupId(null);
    }
  }

  // Append more fresh spiral questions to a specific day's lesson bank
  async function handleGenerateMoreQuestions(groupId: string, day: Weekday) {
    const group = hubState.groups.find((g) => g.id === groupId);
    if (!group) return;
    const lesson = getLessonForDay(group, day);
    const key = `${groupId}:${day}`;
    setGeneratingQuestionsKey(key);
    setAiError(null);

    try {
      const existingBank =
        lesson.questionBank ??
        buildStarterQuestionBank(
          group,
          lesson,
          hubState.sessionLogs.filter((l) => l.groupId === group.id),
          SCHEDULE_DAYS[group.schedule].indexOf(day)
        );

      const updatedBank = await requestLessonQuestionBankAI({
        apiKey: geminiKey,
        group,
        day,
        lesson,
        assessments: hubState.assessments,
        sessionLogs: hubState.sessionLogs,
        existingBank,
        appendMode: true,
        allPupils: hubState.groups.flatMap((g) => g.pupils),
      });

      mergeWeeklyLessonsIntoState(
        groupId,
        {
          [day]: {
            ...lesson,
            questionBank: updatedBank,
          },
        },
        day
      );

      const total =
        updatedBank.warmupRetrieval.length +
        updatedBank.coreFocus.length +
        updatedBank.stretchReasoning.length;
      showToast(
        "ok",
        `Added fresh questions to ${WEEKDAY_FULL_LABELS[day]}'s Spiral Question Bank (${total} total).`
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not generate additional questions.";
      setAiError(message);
      showToast("error", message);
    } finally {
      setGeneratingQuestionsKey(null);
    }
  }

  // Group CRUD (auto-generates full week's lessons + spiral banks on new group creation if Gemini key is configured)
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
    const firstLesson = getLessonForDay(group, firstDay);
    setProjectorTool(firstLesson.recommendedTool);
    setProjectorVisualConfig(firstLesson.visualConfig);

    if (isNew) {
      if (geminiKey.trim()) {
        showToast(
          "ok",
          `Created "${group.name}". Generating ${SCHEDULE_DAYS[group.schedule].length} lessons & spiral question banks with Gemini...`
        );
        void handleGenerateWeekWithAI(group.id, group, "New Group Creation");
      } else {
        showToast(
          "ok",
          `Created "${group.name}" with starter weekly lessons & spiral banks. Add your Gemini API key to personalise them with AI.`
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

  // Post-Lesson Teacher Log Submission -> Auto-Regenerate Remaining Upcoming Weekly Lessons + Spiral Banks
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
        allPupils: hubState.groups.flatMap((g) => g.pupils),
        triggerSource: "Post-Lesson Teacher Log",
      });

      const withSpiralBanks = await attachSpiralBanksToLessons(
        group,
        regenerated,
        hubState.assessments,
        nextLogs
      );

      const nextFocusDay = targetDays[0];
      mergeWeeklyLessonsIntoState(group.id, withSpiralBanks, nextFocusDay);
      setSelectedDay(nextFocusDay);
      if (withSpiralBanks[nextFocusDay]) {
        setProjectorTool(withSpiralBanks[nextFocusDay]!.recommendedTool);
        setProjectorVisualConfig(withSpiralBanks[nextFocusDay]!.visualConfig);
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

  // PTM-Style Adaptive Assessment Completion -> Auto-Regenerate Remaining Upcoming Weekly Lessons + Spiral Banks
  async function handleCompleteAssessment(
    record: PTMAssessmentRecord,
    groupId: string
  ): Promise<{ aiUpdated: boolean; updatedDays?: Weekday[]; aiError?: string }> {
    const nextAssessments = [...hubState.assessments, record];
    setHubState((prev) => {
      const mergedAssessments = [...prev.assessments, record];
      return {
        ...prev,
        assessments: mergedAssessments,
        groups: prev.groups.map((g) =>
          g.id !== groupId
            ? g
            : {
                ...g,
                pupils: g.pupils.map((p) => {
                  if (p.id !== record.pupilId) return p;
                  const analytics = computePupilAnalytics(
                    p,
                    g,
                    mergedAssessments,
                    prev.sessionLogs
                  );
                  return {
                    ...p,
                    currentSnapshot: buildFallbackPupilSnapshot(analytics),
                  };
                }),
              }
        ),
      };
    });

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
        allPupils: hubState.groups.flatMap((g) => g.pupils),
        triggerSource: "PTM-Style Adaptive Check-in",
      });

      const withSpiralBanks = await attachSpiralBanksToLessons(
        group,
        regenerated,
        nextAssessments,
        hubState.sessionLogs
      );

      const nextFocusDay = targetDays[0];
      mergeWeeklyLessonsIntoState(groupId, withSpiralBanks, nextFocusDay);
      setSelectedDay(nextFocusDay);
      if (withSpiralBanks[nextFocusDay]) {
        setProjectorTool(withSpiralBanks[nextFocusDay]!.recommendedTool);
        setProjectorVisualConfig(withSpiralBanks[nextFocusDay]!.visualConfig);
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

  // Bulk Save GL Assessment PTM Baselines from CSV / Excel Paste
  function handleBulkSaveGlPtmBaselines(updates: BulkPtmUpdateItem[]) {
    if (updates.length === 0) return;
    const byKey = new Map(
      updates.map((u) => [`${u.groupId}:${u.pupilId}`, u.baseline])
    );
    setHubState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => ({
        ...g,
        pupils: g.pupils.map((p) => {
          const nextBaseline = byKey.get(`${g.id}:${p.id}`);
          return nextBaseline ? { ...p, glPtmBaseline: nextBaseline } : p;
        }),
      })),
    }));
    showToast(
      "ok",
      `Updated GL Assessment PTM Baselines for ${updates.length} ${
        updates.length === 1 ? "pupil" : "pupils"
      }.`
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
        allPupils: hubState.groups.flatMap((g) => g.pupils),
      });

      const pupilAssessments = getPupilAssessments(pupilId, hubState.assessments);
      const labeled = labelPupilAssessments(pupilAssessments);
      const latestLabeled = labeled[labeled.length - 1] ?? null;

      const stampedSnapshot = {
        ...snapshot,
        syncedCheckInDate: latestLabeled?.record.date,
        syncedCheckInLabel: latestLabeled?.periodLabel,
      };

      setHubState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id !== groupId
            ? g
            : {
                ...g,
                pupils: g.pupils.map((p) =>
                  p.id === pupilId ? { ...p, currentSnapshot: stampedSnapshot } : p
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

  function handleOpenQuestionBankInProjector(groupId: string, day: Weekday) {
    const grp = hubState.groups.find((g) => g.id === groupId);
    setSelectedGroupId(groupId);
    setSelectedDay(day);
    if (grp) {
      const lesson = getLessonForDay(grp, day);
      setProjectorTool(lesson.recommendedTool);
      setProjectorVisualConfig(lesson.visualConfig);
      const dayIdx = Math.max(0, SCHEDULE_DAYS[grp.schedule].indexOf(day));
      const groupLogs = hubState.sessionLogs.filter((l) => l.groupId === grp.id);
      const bank =
        lesson.questionBank ?? buildStarterQuestionBank(grp, lesson, groupLogs, dayIdx);
      const allQs = [
        ...bank.warmupRetrieval,
        ...bank.coreFocus,
        ...bank.stretchReasoning,
      ];
      if (allQs.length > 0) {
        setProjectedQuestions({
          groupId: grp.id,
          day,
          title: lesson.title,
          sectionLabel: `Spiral Question Bank (${WEEKDAY_FULL_LABELS[day]})`,
          questions: allQs,
          activeIndex: 0,
        });
      }
    }
    setActiveTab("projector");
  }

  // Compute active profile card analytics if open
  const profileCardAnalytics = useMemo(() => {
    if (!profileCardTarget) return null;
    const grp = hubState.groups.find((g) => g.id === profileCardTarget.groupId);
    const pup = grp?.pupils.find((p) => p.id === profileCardTarget.pupilId);
    if (!grp || !pup) return null;
    return computePupilAnalytics(pup, grp, hubState.assessments, hubState.sessionLogs);
  }, [profileCardTarget, hubState.groups, hubState.assessments, hubState.sessionLogs]);

  const activeTheme = TAB_THEMES[activeTab];

  // Welcome Entry Landing Gate (Pupil Check-In vs Teacher Hub 6-digit PIN)
  if (entryView === "welcome") {
    return (
      <WelcomeGate
        version={__APP_VERSION__}
        buildDate={__APP_BUILD_DATE__}
        onSelectPupilCheckIn={handleEnterIpadMode}
        onUnlockTeacherHub={() => setEntryView("teacher")}
      />
    );
  }

  // When Pupil iPad Mode is active, hide all 6 tabs, teacher records, and Gemini buttons completely
  // (Zero class roster or group data is passed to the public pupil screen)
  if (entryView === "pupil") {
    return (
      <PupilIpadMode
        onExitToWelcome={handleSwitchToWelcome}
        onExitToTeacherHub={handleExitIpadToTeacherHub}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <div className="app-main-shell min-h-screen flex flex-col">
        {/* Top Utility Bar (Hidden when Printing) */}
        <header className="no-print bg-white border-b border-slate-200">
          {/* Thin Tab-Specific Top Accent Bar */}
          <div className={`h-1 w-full transition-colors ${activeTheme.topStripeBg}`} />

          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
            {/* St Kieran's Primary School Crest + Wordmark + Clickable v1.5 What's New Button */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("planner")}
                className="flex items-center gap-3 text-left shrink-0 group"
              >
                <SchoolBadge className="w-10 h-10 shrink-0" />
                <div className="leading-tight">
                  <div className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-950 group-hover:text-emerald-800 transition-colors whitespace-nowrap">
                    St Kieran&apos;s Primary School
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-800 whitespace-nowrap mt-0.5">
                    NI Numeracy Support Hub
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowWhatsNew(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                title={`View Update Guide & Release Notes (${__APP_VERSION__} · ${__APP_BUILD_DATE__})`}
              >
                <span className="font-mono text-[11px] font-bold text-slate-800 tabular-nums">
                  {__APP_VERSION__} · {__APP_BUILD_DATE__}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-800 text-white text-[10px] font-bold">
                  <Sparkles className="w-2.5 h-2.5" />
                  What&apos;s New
                </span>
              </button>
            </div>

            {/* Welcome Lock + Pupil iPad Mode + Teacher PIN + Gemini Key + Auto-Backup + JSON Export/Import + Sample Data */}
            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={handleSwitchToWelcome}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-100 text-xs font-bold text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                title="Switch to Welcome Screen / Lock Teacher Hub before handing this device to a pupil"
              >
                <Lock className="w-3.5 h-3.5 text-slate-700" />
                Switch to Welcome
              </button>

              <button
                type="button"
                onClick={handleEnterIpadMode}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-xs font-bold text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
                title="Lock this iPad into Pupil iPad Mode (hides all 6 tabs, teacher records, and Gemini API buttons behind your 6-digit Teacher PIN)"
              >
                <Tablet className="w-3.5 h-3.5 text-amber-700" />
                Pupil iPad Mode
              </button>

              <button
                type="button"
                onClick={openPinSettingsModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0"
                title="Change your 6-digit Teacher PIN (default: 112233)"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-700" />
                Change PIN
              </button>

              <button
                type="button"
                onClick={openGeminiKeyModal}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  geminiKey
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                    : "border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800"
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                {geminiKey ? "Gemini Key Saved" : "Set Gemini Key"}
              </button>

              {/* Link Auto-Backup File OR Green Auto-Backup Linked Badge */}
              {linkedBackupHandle ? (
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 text-xs font-bold whitespace-nowrap shrink-0"
                  title={`Auto-saving directly to ${linkedBackupHandle.name}${
                    lastAutoBackupTime ? ` (last saved ${lastAutoBackupTime})` : ""
                  }`}
                >
                  <FileCheck2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Auto-Backup Linked</span>
                  {lastAutoBackupTime && (
                    <span className="font-mono text-[10px] font-semibold text-emerald-700 tabular-nums">
                      {lastAutoBackupTime}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleUnlinkAutoBackup}
                    className="ml-0.5 p-0.5 rounded hover:bg-emerald-200/70 text-emerald-800"
                    aria-label="Unlink auto-backup file"
                    title="Unlink auto-backup file"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleLinkAutoBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50/70 text-xs font-semibold text-emerald-950 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                  title="Pick a .json file on your computer or USB drive to automatically overwrite whenever data changes"
                >
                  <HardDrive className="w-3.5 h-3.5 text-emerald-700" />
                  Link Auto-Backup File
                </button>
              )}

              {/* Export Backup (JSON) with Amber Unsaved Dot when Unlinked & Dirty */}
              <button
                type="button"
                onClick={handleExportBackup}
                title={
                  !linkedBackupHandle && hasUnsavedChanges
                    ? "Unsaved changes since your last manual JSON export"
                    : "Download a full JSON backup file"
                }
                className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-slate-700" />
                Export Backup (JSON)
                {!linkedBackupHandle && hasUnsavedChanges && (
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-amber-200 ml-0.5"
                    aria-label="Unsaved changes"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-slate-700" />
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
                <>
                  <button
                    type="button"
                    onClick={() => setShowLoadSampleConfirm(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                    title="Load the 4 P4–P7 St Kieran's sample groups (prompts to back up your data first)"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Load Sample Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Data
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleRestoreDemoData}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Load Sample Data
                </button>
              )}
            </div>
          </div>

          {/* 6-Tab Workspace Navigation Strip with Distinct Colour Pills */}
          <nav
            aria-label="Primary workspace tabs"
            className="border-t border-slate-100 bg-slate-50/70"
          >
            <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                const tabTheme = TAB_THEMES[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? tabTheme.navActivePill
                        : `text-slate-600 ${tabTheme.navHover}`
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </header>

        {/* Graceful Auto-Backup Fallback Tooltip Banner (only shown if browser blocks File Picker) */}
        {backupFallbackNotice && (
          <div className="no-print max-w-[1380px] w-full mx-auto px-4 sm:px-6 pt-3">
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-medium flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-700 shrink-0" />
                <span>{backupFallbackNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setBackupFallbackNotice(null)}
                className="p-0.5 text-amber-800 hover:text-amber-950"
                aria-label="Dismiss notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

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
              schoolName={hubState.schoolName}
              teacherName={hubState.teacherName}
              groups={hubState.groups}
              assessments={hubState.assessments}
              sessionLogs={hubState.sessionLogs}
              selectedGroupId={selectedGroupId}
              selectedDay={selectedDay}
              onSelectGroup={setSelectedGroupId}
              onSelectDay={setSelectedDay}
              onSaveGroup={handleSaveGroup}
              onDeleteGroup={handleDeleteGroup}
              onLaunchProjector={(groupId, day, tool, visualConfig) => {
                setSelectedGroupId(groupId);
                setSelectedDay(day);
                setProjectorTool(tool);
                setProjectorVisualConfig(visualConfig);
                setActiveTab("projector");
              }}
              onOpenQuestionBankInProjector={handleOpenQuestionBankInProjector}
              onSaveGlPtmBaseline={handleSaveGlPtmBaseline}
              onBulkSaveGlPtmBaselines={handleBulkSaveGlPtmBaselines}
              onOpenTeacherLog={(groupId) => {
                setSelectedGroupId(groupId);
                setActiveTab("log");
              }}
              onOpenProfileCard={(groupId, pupilId, autoPrint = false) =>
                setProfileCardTarget({ groupId, pupilId, autoPrint })
              }
              onGenerateWeekWithAI={(groupId) => handleGenerateWeekWithAI(groupId)}
              onSaveWeekToHistory={handleSaveCurrentWeekToHistory}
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
              onImportIpadAssessments={handleImportIpadAssessments}
              onEnterIpadMode={handleEnterIpadMode}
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
              sessionLogs={hubState.sessionLogs}
              selectedGroupId={selectedGroupId}
              selectedDay={selectedDay}
              activeTool={projectorTool}
              activeVisualConfig={projectorVisualConfig}
              projectedQuestions={projectedQuestions}
              generatingQuestionsKey={generatingQuestionsKey}
              onSelectGroup={setSelectedGroupId}
              onSelectDay={setSelectedDay}
              onSelectTool={(tool, cfg) => {
                setProjectorTool(tool);
                setProjectorVisualConfig(cfg);
              }}
              onUpdateProjectedQuestions={setProjectedQuestions}
              onGenerateMoreQuestions={handleGenerateMoreQuestions}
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
              {linkedBackupHandle
                ? `Auto-Backup Linked (${linkedBackupHandle.name})`
                : hasUnsavedChanges
                ? "Local changes pending export — use Link Auto-Backup File or Export Backup (JSON)"
                : `Saved locally · Active day: ${WEEKDAY_FULL_LABELS[selectedDay]}`}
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
              Your key is stored only in this browser&apos;s local storage so St Kieran&apos;s NI Numeracy Hub can generate per-day differentiated weekly lessons, 20–25 question spiral banks, and Current Pupil Snapshots directly from static hosting. Leave blank and save to clear.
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
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
                >
                  Save Key Locally
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change 6-Digit Teacher PIN Settings Modal */}
      {showPinSettingsModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-700" />
                Change 6-Digit Teacher PIN
              </h3>
              <button
                type="button"
                onClick={() => setShowPinSettingsModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This 6-digit PIN unlocks the <strong>Teacher Hub</strong> from the Welcome screen and unlocks frozen <strong>Pupil iPad Mode</strong> result screens on this device. Stored locally in this browser.
              {getTeacherPin() === DEFAULT_TEACHER_PIN && (
                <>
                  {" "}
                  Current default PIN: <span className="font-mono font-bold text-slate-800">{DEFAULT_TEACHER_PIN}</span>.
                </>
              )}
            </p>
            <form onSubmit={handleSaveNewTeacherPin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current 6-Digit PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={currentPinDraft}
                  onChange={(e) => {
                    setPinSettingsError(null);
                    setCurrentPinDraft(e.target.value.replace(/\D/g, "").slice(0, 6));
                  }}
                  placeholder="••••••"
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-base tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New 6-Digit PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={newPinDraft}
                  onChange={(e) => {
                    setPinSettingsError(null);
                    setNewPinDraft(e.target.value.replace(/\D/g, "").slice(0, 6));
                  }}
                  placeholder="6 digits (e.g. 246810)"
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-base tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm New 6-Digit PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPinDraft}
                  onChange={(e) => {
                    setPinSettingsError(null);
                    setConfirmPinDraft(e.target.value.replace(/\D/g, "").slice(0, 6));
                  }}
                  placeholder="Re-enter 6 digits"
                  autoComplete="off"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-base tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              {pinSettingsError && (
                <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {pinSettingsError}
                </div>
              )}
              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowPinSettingsModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-700 text-white text-sm font-semibold hover:bg-indigo-800"
                >
                  Save New PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Load Sample P4-P7 Data Confirmation Modal */}
      {showLoadSampleConfirm && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Load St Kieran&apos;s P4–P7 Sample Groups?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              This loads <strong>4 complete sample groups (20 pupils)</strong> across P4–P7 — <em>P4 Triangles (Target Support)</em>, <em>P5 Pentagons (Below Potential)</em>, <em>P6 Hexagons (Targeted Concepts)</em>, and <em>P7 Octagons (Post-Primary Bridging)</em> — with realistic GL Assessment PTM scores, check-ins, logs, and pre-loaded 4-strand Projector visuals.
            </p>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed">
              <strong>Protect your real pupil data:</strong> Loading sample data replaces the current workspace cleanly so demo pupils are never mixed with your school groups. Export a JSON backup first if you want to return to your current groups later.
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                Export Current Backup (JSON) First
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLoadSampleConfirm(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRestoreDemoData}
                  className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
                >
                  Load P4–P7 Sample Data
                </button>
              </div>
            </div>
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

      {/* In-App Update Guide & Release Notes Modal */}
      {showWhatsNew && (
        <WhatsNewModal
          currentVersion={__APP_VERSION__}
          buildDate={__APP_BUILD_DATE__}
          onClose={handleCloseWhatsNew}
        />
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
