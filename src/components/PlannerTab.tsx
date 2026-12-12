import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardEdit,
  Edit3,
  Layers,
  Loader2,
  MonitorPlay,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  LessonPlan,
  LessonStatus,
  ManipulativeTool,
  PTMAssessmentRecord,
  Pupil,
  SCHEDULE_DAYS,
  SCHEDULE_LABELS,
  SessionLogEntry,
  SupportGroup,
  TOOL_LABELS,
  WeeklySchedule,
  YEAR_GROUP_META,
  YearGroup,
} from "../types";
import { formatShortDate, getPupilAssessments } from "../utils/analytics";

interface PlannerTabProps {
  groups: SupportGroup[];
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  onSaveGroup: (group: SupportGroup, isNew: boolean) => void;
  onDeleteGroup: (groupId: string) => void;
  onLaunchProjector: (groupId: string, tool: ManipulativeTool) => void;
  onOpenTeacherLog: (groupId: string) => void;
  onRefreshPlanWithAI: (groupId: string) => Promise<void>;
  aiUpdatingGroupId: string | null;
  aiError: string | null;
  onClearAiError: () => void;
  onRestoreDemoData: () => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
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

function createBlankLessonPlan(focus: string): LessonPlan {
  return {
    title: focus ? `${focus.slice(0, 42)}` : "Core Number & Place Value Foundations",
    status: "Consolidate",
    statusReason:
      "Initial baseline session — submit a Post-Lesson Log or PTM Check-in for Gemini to tailor the next lesson.",
    niObjective:
      "CCEA NI Curriculum Mathematics & Numeracy: Develop secure understanding of number, place value, and mental strategies.",
    targetStrand: "Number",
    recommendedTool: "ten-frames",
    focusReminder:
      "Observe concrete manipulative accuracy and mini whiteboard recording during this opening session.",
    warmUp:
      "5-min Rapid Recall: Flash numbers on fingers or projector manipulatives; pupils respond on mini whiteboards.",
    handsOnActivity:
      "15-min Concrete Exploration: Pupils build target numbers with physical counters or Base-10 blocks and explain their strategy to a partner.",
    showMeCheck:
      "5-min Whiteboard Show-Me: Present one consolidation prompt and ask every pupil to hold up their working on 3-2-1.",
    resourcesNeeded: ["Mini whiteboards & pens", "Double-sided counters", "Base-10 blocks"],
    updatedAt: new Date().toISOString(),
    updatedByAI: false,
  };
}

export default function PlannerTab({
  groups,
  assessments,
  sessionLogs,
  selectedGroupId,
  onSelectGroup,
  onSaveGroup,
  onDeleteGroup,
  onLaunchProjector,
  onOpenTeacherLog,
  onRefreshPlanWithAI,
  aiUpdatingGroupId,
  aiError,
  onClearAiError,
  onRestoreDemoData,
}: PlannerTabProps) {
  const [editingGroup, setEditingGroup] = useState<SupportGroup | null>(null);
  const [isNewGroup, setIsNewGroup] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

    const groupObj: SupportGroup = editingGroup
      ? {
          ...editingGroup,
          name: formName.trim(),
          schedule: formSchedule,
          timeSlot: formTimeSlot.trim() || "09:30 – 10:00",
          currentFocus: formFocus.trim() || "Core Number & Place Value",
          pupils: formPupils,
        }
      : {
          id: `grp-${Date.now()}`,
          name: formName.trim(),
          schedule: formSchedule,
          timeSlot: formTimeSlot.trim() || "09:30 – 10:00",
          currentFocus: formFocus.trim() || "Core Number & Place Value",
          pupils: formPupils,
          nextLesson: createBlankLessonPlan(formFocus.trim()),
        };

    onSaveGroup(groupObj, isNewGroup);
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
          Create your first small maths intervention group (3–6 pupils across Primary 2 to Primary 7) or reload the Northern Ireland sample groups to explore every view.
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

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            CCEA Northern Ireland Curriculum · Small-Group Numeracy Intervention
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Group Setup &amp; AI Dynamic Planner
          </h1>
        </div>
        <button
          type="button"
          onClick={openNewGroupModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Support Group
        </button>
      </div>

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
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-teal-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Weekly Numeracy Timetable (20–30 min sessions)
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Select any group below to inspect its Gemini-tailored 3-part lesson plan
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5 w-60">Support Group</th>
                {WEEKDAYS.map((day) => (
                  <th key={day} className="py-3 px-3 text-center">
                    {day}
                  </th>
                ))}
                <th className="py-3 px-4 text-right w-44">Next Lesson Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {groups.map((group) => {
                const days = SCHEDULE_DAYS[group.schedule];
                const isSelected = activeGroup?.id === group.id;
                const sm = statusMeta(group.nextLesson.status);
                const years = Array.from(new Set(group.pupils.map((p) => p.yearGroup))).join(
                  ", "
                );
                return (
                  <tr
                    key={group.id}
                    onClick={() => onSelectGroup(group.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-teal-50/50" : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="py-4 px-5 align-top">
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
                      return (
                        <td key={day} className="py-4 px-2 text-center align-middle">
                          {scheduled ? (
                            <div
                              className={`mx-auto max-w-[110px] py-2 px-2.5 rounded-lg border text-xs font-medium ${
                                isSelected
                                  ? "bg-white border-teal-300 text-teal-900"
                                  : "bg-slate-50 border-slate-200 text-slate-700"
                              }`}
                            >
                              <div className="font-semibold tabular-nums">
                                {group.timeSlot.split("–")[0].trim()}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                {group.nextLesson.targetStrand}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-4 px-4 text-right align-middle">
                      <div
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border ${sm.bg} ${sm.text} ${sm.border}`}
                      >
                        <span aria-hidden="true">{sm.symbol}</span>
                        <span>{group.nextLesson.status}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Group Detail + Dynamic Lesson Plan */}
      {activeGroup && (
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

            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">
                  Group Roster ({activeGroup.pupils.length} pupils)
                </span>
                <span className="text-xs text-slate-400">PTM Equivalent</span>
              </div>
              <div className="divide-y divide-slate-100">
                {activeGroup.pupils.map((pupil) => {
                  const history = getPupilAssessments(pupil.id, assessments);
                  const latest = history[history.length - 1];
                  return (
                    <div
                      key={pupil.id}
                      className="py-2.5 flex items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{pupil.name}</div>
                        <div className="text-xs text-slate-500">
                          {YEAR_GROUP_META[pupil.yearGroup].label} ·{" "}
                          {YEAR_GROUP_META[pupil.yearGroup].ptmLevel}
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        {latest ? (
                          <>
                            <div className="text-sm font-semibold text-slate-800">
                              {latest.scaledScore}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {latest.type} · {formatShortDate(latest.date)}
                            </div>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">No check-in</span>
                        )}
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
                    activeGroup.nextLesson.recommendedTool
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 transition-colors"
              >
                <MonitorPlay className="w-4 h-4" />
                Open Lesson on Projector
              </button>
              <button
                type="button"
                onClick={() => onOpenTeacherLog(activeGroup.id)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 font-semibold text-sm hover:bg-slate-50 transition-colors"
              >
                <ClipboardEdit className="w-4 h-4" />
                Complete Post-Lesson Log
              </button>
            </div>
          </aside>

          {/* Right Column: Gemini Dynamic Next Session Plan (8 cols) */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 mb-1.5">
                  <span>Next Scheduled Session</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeGroup.nextLesson.targetStrand}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeGroup.nextLesson.updatedByAI
                      ? "Updated by Gemini"
                      : "Baseline Plan"}
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                  {activeGroup.nextLesson.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {(() => {
                  const sm = statusMeta(activeGroup.nextLesson.status);
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${sm.bg} ${sm.text} ${sm.border}`}
                    >
                      <span aria-hidden="true">{sm.symbol}</span>
                      {activeGroup.nextLesson.status}
                    </span>
                  );
                })()}
                <button
                  type="button"
                  disabled={aiUpdatingGroupId === activeGroup.id}
                  onClick={() => onRefreshPlanWithAI(activeGroup.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {aiUpdatingGroupId === activeGroup.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  {aiUpdatingGroupId === activeGroup.id
                    ? "Updating with Gemini..."
                    : "Refresh with Gemini"}
                </button>
              </div>
            </div>

            {/* Next Session Focus Reminder Banner */}
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
              <div className="text-xs font-bold text-amber-900">
                Next Session Focus Reminder
              </div>
              <p className="text-sm text-amber-950 leading-relaxed">
                {activeGroup.nextLesson.focusReminder}
              </p>
              <p className="text-xs text-amber-800 pt-1">
                Scheduling note: {activeGroup.nextLesson.statusReason}
              </p>
            </div>

            {/* NI Objective & Pre-loaded Manipulative */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-500 mb-1">
                  CCEA NI Curriculum Objective
                </div>
                <p className="text-slate-800 leading-relaxed">
                  {activeGroup.nextLesson.niObjective}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    Pre-Loaded Projector Manipulative
                  </div>
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <Layers className="w-4 h-4 text-teal-700" />
                    <span>{TOOL_LABELS[activeGroup.nextLesson.recommendedTool]}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onLaunchProjector(
                      activeGroup.id,
                      activeGroup.nextLesson.recommendedTool
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900 self-start"
                >
                  Open directly in Projector Workspace
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 3-Part Practical Lesson Structure */}
            <div className="space-y-4">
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
                    {activeGroup.nextLesson.warmUp}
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
                    {activeGroup.nextLesson.handsOnActivity}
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
                    {activeGroup.nextLesson.showMeCheck}
                  </p>
                </div>
              </div>
            </div>

            {/* Physical Resources Checklist & Session Count */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
              <div>
                <span className="font-semibold text-slate-800">Desk resources: </span>
                {activeGroup.nextLesson.resourcesNeeded.join(" · ")}
              </div>
              <div className="text-slate-500 tabular-nums">
                {sessionLogs.filter((l) => l.groupId === activeGroup.id).length} sessions logged this term
              </div>
            </div>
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
                  Weekly Schedule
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
                  {isNewGroup ? "Create Group" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
    </div>
  );
}
