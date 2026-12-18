import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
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
  Settings,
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
import ProjectorTab, { LessonSubView } from "./components/ProjectorTab";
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
  requestWarmUpItemsAI,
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
import { resolveDayQuestionBank } from "./utils/topicQuestionBanks";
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

      if (
        !lesson.updatedByAI &&
        demoDayLesson &&
        lesson.title === demoDayLesson.title
      ) {
        if (
          (!lesson.warmUpItems || lesson.warmUpItems.length === 0) &&
          demoDayLesson.warmUpItems
        ) {
          lesson = {
            ...lesson,
            warmUpItems: demoDayLesson.warmUpItems,
          };
        }
        if (!lesson.structuredShowMe && demoDayLesson.structuredShowMe) {
          lesson = {
            ...lesson,
            structuredShowMe: demoDayLesson.structuredShowMe,
          };
        }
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
  { id: "projector", label: "Lessons", icon: MonitorPlay },
  { id: "log", label: "Evaluation", icon: ClipboardEdit },
  { id: "progress", label: "Progress", icon: BarChart3 },
  { id: "assessment", label: "Assessment", icon: ClipboardCheck },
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
  const [lessonsSubView, setLessonsSubView] = useState<LessonSubView>("visual");

  // Gemini API key modal state
  const [geminiKey, setGeminiKey] = useState<string>(getSavedGeminiKey);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState("");

  // AI loading & error state
  const [aiUpdatingGroupId, setAiUpdatingGroupId] = useState<string | null>(null);
  const [generatingQuestionsKey, setGeneratingQuestionsKey] = useState<string | null>(
    null
  );
  const [generatingWarmUpsKey, setGeneratingWarmUpsKey] = useState<string | null>(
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

  // Toast notifications, confirmations & Settings dropdown
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showLoadSampleConfirm, setShowLoadSampleConfirm] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const settingsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showSettingsMenu) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        settingsMenuRef.current &&
        !settingsMenuRef.current.contains(event.target as Node)
      ) {
        setShowSettingsMenu(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setShowSettingsMenu(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showSettingsMenu]);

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
    const hasSyncedBank = (lesson: LessonPlan): boolean =>
      Boolean(
        lesson.questionBank?.generatedByAI &&
          lesson.questionBank.coreFocus.length +
            lesson.questionBank.stretchReasoning.length >=
            4 &&
          lesson.questionBank.warmupRetrieval.length >= 3
      );

    const bankResults = await Promise.allSettled(
      entries.map(([day, lesson]) => {
        if (hasSyncedBank(lesson) && lesson.questionBank) {
          return Promise.resolve(lesson.questionBank);
        }
        return requestLessonQuestionBankAI({
          apiKey: geminiKey,
          group: groupWithNewLessons,
          day,
          lesson,
          assessments,
          sessionLogs,
          appendMode: false,
          allPupils: allHubPupils,
        });
      })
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
      const dayIdx = Math.max(0, SCHEDULE_DAYS[group.schedule].indexOf(day));
      const existingBank = resolveDayQuestionBank(
        group,
        lesson,
        hubState.sessionLogs.filter((l) => l.groupId === group.id),
        dayIdx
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

  // Generate or append clean pupil-facing Warm-Up items (and clean Show-Me if missing) for a specific day
  async function handleGenerateWarmUps(
    groupId: string,
    day: Weekday,
    mode: "replace" | "append"
  ): Promise<number> {
    const group = hubState.groups.find((g) => g.id === groupId);
    if (!group) return 0;
    const lesson = getLessonForDay(group, day);
    const key = `${groupId}:${day}`;
    setGeneratingWarmUpsKey(key);
    setAiError(null);

    try {
      const existingItems =
        mode === "append" && Array.isArray(lesson.warmUpItems)
          ? lesson.warmUpItems
          : [];
      const includeCleanShowMe = mode === "replace" || !lesson.structuredShowMe;

      const result = await requestWarmUpItemsAI({
        apiKey: geminiKey,
        group,
        day,
        lesson,
        existingItems,
        includeCleanShowMe,
        allPupils: hubState.groups.flatMap((g) => g.pupils),
      });

      const mergedWarmUps =
        mode === "append"
          ? [...existingItems, ...result.warmUpItems]
          : result.warmUpItems;

      mergeWeeklyLessonsIntoState(
        groupId,
        {
          [day]: {
            ...lesson,
            warmUpItems: mergedWarmUps,
            ...(result.structuredShowMe
              ? { structuredShowMe: result.structuredShowMe }
              : {}),
          },
        },
        day
      );

      showToast(
        "ok",
        mode === "append"
          ? `Added ${result.warmUpItems.length} fresh Warm-Up cards for ${WEEKDAY_FULL_LABELS[day]}.`
          : `Generated ${result.warmUpItems.length} clean pupil-facing Warm-Up cards for ${WEEKDAY_FULL_LABELS[day]}.`
      );
      return result.warmUpItems.length;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not generate clean Warm-Up items.";
      setAiError(message);
      showToast("error", message);
      return 0;
    } finally {
      setGeneratingWarmUpsKey(null);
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
      const bank = resolveDayQuestionBank(grp, lesson, groupLogs, dayIdx);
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
    setLessonsSubView("questions");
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

            {/* Compact & Quiet Top Utility Row: Switch to Welcome, Pupil iPad Mode, Backup Status Pill, Settings ▾ */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSwitchToWelcome}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
                title="Switch to Welcome Screen / Lock Teacher Hub before handing this device to a pupil"
              >
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                Switch to Welcome
              </button>

              <button
                type="button"
                onClick={handleEnterIpadMode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50/80 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
                title="Lock this iPad into Pupil iPad Mode (hides all teacher tabs, records, and AI controls behind your 6-digit Teacher PIN)"
              >
                <Tablet className="w-3.5 h-3.5 text-amber-700" />
                Pupil iPad Mode
              </button>

              {/* Compact Clickable Auto-Backup Status Pill */}
              {linkedBackupHandle ? (
                <button
                  type="button"
                  onClick={() => setShowSettingsMenu((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                  title={`Auto-saving directly to ${linkedBackupHandle.name}${
                    lastAutoBackupTime ? ` (last saved ${lastAutoBackupTime})` : ""
                  }. Click to manage Auto-Backup in Settings.`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="tabular-nums">
                    Saved {lastAutoBackupTime ?? "Now"}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLinkAutoBackup}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-950 text-xs font-semibold hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
                  title="Reconnect or link a local .json auto-backup file so changes save automatically"
                >
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span>Reconnect Backup</span>
                </button>
              )}

              {/* Hidden JSON Import File Input (mounted outside dropdown so it stays active) */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFileChange}
                className="hidden"
              />

              {/* Single Settings ▾ Button & Popover Menu */}
              <div className="relative" ref={settingsMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowSettingsMenu((prev) => !prev)}
                  aria-expanded={showSettingsMenu}
                  aria-haspopup="menu"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    showSettingsMenu
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Settings</span>
                  {!linkedBackupHandle && hasUnsavedChanges && (
                    <span
                      className="w-2 h-2 rounded-full bg-amber-500"
                      aria-label="Unsaved local changes"
                    />
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showSettingsMenu ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {showSettingsMenu && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-50 space-y-1.5"
                  >
                    {/* Section 1: Security & AI */}
                    <div className="px-2.5 pt-1.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Security &amp; AI
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowSettingsMenu(false);
                        openPinSettingsModal();
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors text-left"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>Change Teacher PIN</span>
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">6-digit</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowSettingsMenu(false);
                        openGeminiKeyModal();
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors text-left"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <KeyRound className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>{geminiKey ? "Gemini API Key" : "Set Gemini Key"}</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          geminiKey
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {geminiKey ? "Saved" : "Not set"}
                      </span>
                    </button>

                    {/* Section 2: Auto-Backup Controls */}
                    <div className="border-t border-slate-100 pt-2 px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Auto-Backup Controls
                    </div>
                    {linkedBackupHandle ? (
                      <div className="mx-1 p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                        <div className="flex items-start gap-2 text-xs">
                          <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-emerald-950 truncate" title={linkedBackupHandle.name}>
                              {linkedBackupHandle.name}
                            </div>
                            <div className="text-[11px] text-emerald-800 tabular-nums">
                              Auto-saving active{lastAutoBackupTime ? ` · Saved ${lastAutoBackupTime}` : ""}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowSettingsMenu(false);
                              void handleLinkAutoBackup();
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100 transition-colors"
                          >
                            Relink File
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowSettingsMenu(false);
                              handleUnlinkAutoBackup();
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
                          >
                            Unlink
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowSettingsMenu(false);
                          void handleLinkAutoBackup();
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-950 transition-colors text-left"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <HardDrive className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span>Link Auto-Backup File</span>
                        </span>
                        <span className="text-[10px] font-bold text-amber-700">Off</span>
                      </button>
                    )}

                    {/* Section 3: JSON Export & Import */}
                    <div className="border-t border-slate-100 pt-2 px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Backup Files (JSON)
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowSettingsMenu(false);
                        handleExportBackup();
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors text-left"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Download className="w-4 h-4 text-slate-600 shrink-0" />
                        <span>Export Backup (JSON)</span>
                      </span>
                      {!linkedBackupHandle && hasUnsavedChanges && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          Unsaved
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowSettingsMenu(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors text-left"
                    >
                      <Upload className="w-4 h-4 text-slate-600 shrink-0" />
                      <span>Import Backup (JSON)</span>
                    </button>

                    {/* Section 4: Sample & Workspace Data */}
                    <div className="border-t border-slate-100 pt-2 px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Workspace Data
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowSettingsMenu(false);
                        if (hubState.groups.length > 0) {
                          setShowLoadSampleConfirm(true);
                        } else {
                          handleRestoreDemoData();
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-900 hover:bg-emerald-50 transition-colors text-left"
                    >
                      <RotateCcw className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>Load Sample Data (P4–P7)</span>
                    </button>

                    {hubState.groups.length > 0 && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowSettingsMenu(false);
                          setShowClearConfirm(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors text-left"
                      >
                        <Trash2 className="w-4 h-4 text-red-600 shrink-0" />
                        <span>Clear All Workspace Data</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Spacious, Prominent Primary Navigation Row (No Horizontal Scrollbar) */}
          <nav
            aria-label="Primary workspace tabs"
            className="border-t border-slate-200/80 bg-slate-50/90"
          >
            <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {NAV_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  const tabTheme = TAB_THEMES[tab.id];
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex items-center justify-center gap-2.5 px-4 py-3 sm:py-3.5 rounded-xl text-sm sm:text-[15px] font-extrabold tracking-tight transition-all whitespace-nowrap ${
                        active
                          ? tabTheme.navActivePill
                          : `bg-white text-slate-700 border border-slate-200/90 shadow-2xs ${tabTheme.navHover}`
                      }`}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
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
                setLessonsSubView("visual");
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
              activeSubView={lessonsSubView}
              projectedQuestions={projectedQuestions}
              generatingQuestionsKey={generatingQuestionsKey}
              generatingWarmUpsKey={generatingWarmUpsKey}
              onSelectGroup={setSelectedGroupId}
              onSelectDay={setSelectedDay}
              onSelectTool={(tool, cfg) => {
                setProjectorTool(tool);
                setProjectorVisualConfig(cfg);
              }}
              onChangeSubView={setLessonsSubView}
              onUpdateProjectedQuestions={setProjectedQuestions}
              onGenerateMoreQuestions={handleGenerateMoreQuestions}
              onGenerateWarmUps={handleGenerateWarmUps}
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
