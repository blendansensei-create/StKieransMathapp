import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Sparkles,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  AttendanceStatus,
  PROCESS_CHIPS,
  PupilSessionLog,
  SCHEDULE_LABELS,
  SessionLogEntry,
  SupportGroup,
  YEAR_GROUP_META,
} from "../types";
import { formatUKDate } from "../utils/analytics";

interface TeacherLogTabProps {
  groups: SupportGroup[];
  sessionLogs: SessionLogEntry[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  onSubmitSessionLog: (entry: SessionLogEntry) => Promise<{ aiUpdated: boolean; aiError?: string }>;
  onNavigateToPlanner: (groupId: string) => void;
}

const RATING_LABELS: Record<1 | 2 | 3, string> = {
  1: "1 · Emerging",
  2: "2 · Steady",
  3: "3 · Strong",
};

function buildInitialRows(group: SupportGroup | null): Record<string, PupilSessionLog> {
  if (!group) return {};
  const map: Record<string, PupilSessionLog> = {};
  for (const pupil of group.pupils) {
    map[pupil.id] = {
      pupilId: pupil.id,
      attendance: "Present",
      effort: 2,
      understanding: 2,
      chips: [],
      note: "",
    };
  }
  return map;
}

export default function TeacherLogTab({
  groups,
  sessionLogs,
  selectedGroupId,
  onSelectGroup,
  onSubmitSessionLog,
  onNavigateToPlanner,
}: TeacherLogTabProps) {
  const activeGroup =
    groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null;

  const [sessionDate, setSessionDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [lessonTitle, setLessonTitle] = useState(activeGroup?.nextLesson.title ?? "");
  const [rows, setRows] = useState<Record<string, PupilSessionLog>>(() =>
    buildInitialRows(activeGroup)
  );
  const [submitting, setSubmitting] = useState(false);
  const [resultBanner, setResultBanner] = useState<{
    type: "success" | "partial";
    message: string;
  } | null>(null);

  useEffect(() => {
    setRows(buildInitialRows(activeGroup));
    setLessonTitle(activeGroup?.nextLesson.title ?? "");
    setResultBanner(null);
  }, [activeGroup?.id]);

  if (!activeGroup) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Groups Available</h2>
        <p className="text-sm text-slate-600">
          Create a numeracy support group in the Planner tab first to log sessions.
        </p>
      </div>
    );
  }

  function updateRow(pupilId: string, patch: Partial<PupilSessionLog>) {
    setRows((prev) => {
      const current = prev[pupilId] ?? {
        pupilId,
        attendance: "Present",
        effort: 2,
        understanding: 2,
        chips: [],
        note: "",
      };
      const updated = { ...current, ...patch };
      if (patch.attendance === "Absent") {
        updated.effort = null;
        updated.understanding = null;
        updated.chips = [];
        updated.note = "";
      } else if (
        (patch.attendance === "Present" || patch.attendance === "Late") &&
        current.attendance === "Absent"
      ) {
        updated.effort = 2;
        updated.understanding = 2;
      }
      return { ...prev, [pupilId]: updated };
    });
  }

  function toggleChip(pupilId: string, chip: string) {
    setRows((prev) => {
      const current = prev[pupilId];
      if (!current || current.attendance === "Absent") return prev;
      const exists = current.chips.includes(chip);
      const nextChips = exists
        ? current.chips.filter((c) => c !== chip)
        : [...current.chips, chip];
      return { ...prev, [pupilId]: { ...current, chips: nextChips } };
    });
  }

  async function handleSaveAndUpdateAI(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGroup || submitting) return;

    setSubmitting(true);
    setResultBanner(null);

    const entry: SessionLogEntry = {
      id: `log-${Date.now()}`,
      groupId: activeGroup.id,
      date: sessionDate,
      lessonTitle: lessonTitle.trim() || activeGroup.nextLesson.title,
      createdAt: new Date().toISOString(),
      pupilLogs: activeGroup.pupils.map((p) => {
        const row = rows[p.id];
        return (
          row ?? {
            pupilId: p.id,
            attendance: "Present",
            effort: 2,
            understanding: 2,
            chips: [],
            note: "",
          }
        );
      }),
    };

    const result = await onSubmitSessionLog(entry);
    setSubmitting(false);

    if (result.aiUpdated) {
      setResultBanner({
        type: "success",
        message: `Session log saved for ${activeGroup.name} and Gemini has updated their next scheduled lesson in the Dynamic Planner.`,
      });
    } else {
      setResultBanner({
        type: "partial",
        message: `Session log saved locally for ${activeGroup.name}, but the Gemini planner update could not complete: ${result.aiError ?? "Unknown error"}`,
      });
    }
  }

  const groupHistory = sessionLogs
    .filter((l) => l.groupId === activeGroup.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-8">
      {/* Header & Group Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            Fast Post-Session Capture · Under 2 Minutes on Mobile or Desktop
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Post-Lesson Teacher Log
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectGroup(g.id)}
              className={`px-3.5 py-2.5 min-h-[44px] rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap ${
                activeGroup.id === g.id
                  ? "bg-teal-700 text-white border-teal-700"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Banner */}
      {resultBanner && (
        <div
          className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            resultBanner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-amber-50 border-amber-200 text-amber-950"
          }`}
        >
          <div className="flex items-start gap-3 text-sm">
            {resultBanner.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <p className="font-medium leading-relaxed">{resultBanner.message}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToPlanner(activeGroup.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            View Updated Lesson
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSaveAndUpdateAI} className="space-y-6">
        {/* Session Metadata Strip */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Session Date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Session Focus / Lesson Taught ({SCHEDULE_LABELS[activeGroup.schedule]})
            </label>
            <input
              type="text"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="e.g., Bridging through 10 on Double Ten-Frames"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        {/* Per-Pupil Logging Cards */}
        <div className="space-y-4">
          {activeGroup.pupils.map((pupil) => {
            const row = rows[pupil.id] ?? {
              pupilId: pupil.id,
              attendance: "Present" as AttendanceStatus,
              effort: 2 as const,
              understanding: 2 as const,
              chips: [],
              note: "",
            };
            const isAbsent = row.attendance === "Absent";

            return (
              <div
                key={pupil.id}
                className={`bg-white border rounded-xl p-5 transition-opacity ${
                  isAbsent
                    ? "border-slate-200 bg-slate-50/70 opacity-65"
                    : "border-slate-200"
                }`}
              >
                {/* Top Row: Name + Attendance Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{pupil.name}</h3>
                    <p className="text-xs text-slate-500">
                      {YEAR_GROUP_META[pupil.yearGroup].label} ·{" "}
                      {YEAR_GROUP_META[pupil.yearGroup].ptmLevel}
                    </p>
                  </div>

                  {/* Thumb-Friendly Attendance Toggle */}
                  <div className="grid grid-cols-3 gap-2 sm:w-auto">
                    {(["Present", "Late", "Absent"] as AttendanceStatus[]).map(
                      (status) => {
                        const active = row.attendance === status;
                        const activeClasses =
                          status === "Present"
                            ? "bg-emerald-700 text-white border-emerald-700"
                            : status === "Late"
                            ? "bg-amber-600 text-white border-amber-600"
                            : "bg-slate-700 text-white border-slate-700";

                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() => updateRow(pupil.id, { attendance: status })}
                            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                              active
                                ? activeClasses
                                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            {status === "Present" && <UserCheck className="w-3.5 h-3.5" />}
                            {status === "Late" && <Clock className="w-3.5 h-3.5" />}
                            {status === "Absent" && <UserX className="w-3.5 h-3.5" />}
                            {status}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Disabled Body when Absent */}
                <fieldset disabled={isAbsent} className="pt-4 space-y-5 disabled:pointer-events-none">
                  {isAbsent ? (
                    <p className="text-xs font-medium text-slate-500 italic">
                      Pupil marked absent — ratings, classroom chips, and notes are disabled for this row.
                    </p>
                  ) : (
                    <>
                      {/* Quick Ratings: Effort (1-3) & Understanding (1-3) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs font-semibold text-slate-600 mb-2">
                            Effort Rating (1–3)
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {([1, 2, 3] as const).map((score) => (
                              <button
                                key={score}
                                type="button"
                                onClick={() => updateRow(pupil.id, { effort: score })}
                                className={`py-2.5 px-2 min-h-[44px] rounded-lg border text-xs font-semibold transition-colors ${
                                  row.effort === score
                                    ? "bg-teal-700 text-white border-teal-700"
                                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                }`}
                              >
                                {RATING_LABELS[score]}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-slate-600 mb-2">
                            Understanding Rating (1–3)
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {([1, 2, 3] as const).map((score) => (
                              <button
                                key={score}
                                type="button"
                                onClick={() =>
                                  updateRow(pupil.id, { understanding: score })
                                }
                                className={`py-2.5 px-2 min-h-[44px] rounded-lg border text-xs font-semibold transition-colors ${
                                  row.understanding === score
                                    ? score === 1
                                      ? "bg-red-700 text-white border-red-700"
                                      : score === 2
                                      ? "bg-amber-600 text-white border-amber-600"
                                      : "bg-emerald-700 text-white border-emerald-700"
                                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                }`}
                              >
                                {RATING_LABELS[score]}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Multi-Select Process Chips Grouped by Category */}
                      <div className="space-y-3">
                        {(
                          Object.entries(PROCESS_CHIPS) as Array<
                            [keyof typeof PROCESS_CHIPS, readonly string[]]
                          >
                        ).map(([category, chips]) => (
                          <div key={category}>
                            <div className="text-xs font-semibold text-slate-500 mb-1.5">
                              {category}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {chips.map((chip) => {
                                const selected = row.chips.includes(chip);
                                return (
                                  <button
                                    key={chip}
                                    type="button"
                                    onClick={() => toggleChip(pupil.id, chip)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-medium transition-colors text-left ${
                                      selected
                                        ? "bg-slate-900 text-white border-slate-900"
                                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                                    }`}
                                  >
                                    {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                                    <span>{chip}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Custom Note Box */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Teacher Note for {pupil.name} (Sent to Gemini for Next Session)
                        </label>
                        <input
                          type="text"
                          value={row.note}
                          onChange={(e) => updateRow(pupil.id, { note: e.target.value })}
                          placeholder="e.g., Confident with 10p coins; still reversing 5 on mini whiteboard..."
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                        />
                      </div>
                    </>
                  )}
                </fieldset>
              </div>
            );
          })}
        </div>

        {/* Prominent Submit CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-600 max-w-lg leading-relaxed">
            Saving stores all attendance, ratings, chips, and notes locally and sends the group&apos;s latest NI strand gaps to Gemini to update their next scheduled lesson.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-lg bg-teal-700 text-white font-bold text-sm hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Updating Next Lesson with Gemini...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Save Log &amp; Update Next Lesson with AI
              </>
            )}
          </button>
        </div>
      </form>

      {/* Recent Session History */}
      {groupHistory.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              Recent Logged Sessions — {activeGroup.name} ({groupHistory.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-200">
            {groupHistory.slice(0, 6).map((log) => {
              const presentCount = log.pupilLogs.filter(
                (p) => p.attendance !== "Absent"
              ).length;
              return (
                <div key={log.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-slate-900">
                      {log.lessonTitle}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatUKDate(log.date)} · {presentCount}/{log.pupilLogs.length} attended
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    {log.pupilLogs.map((pl) => {
                      const pupil = activeGroup.pupils.find((p) => p.id === pl.pupilId);
                      if (!pupil) return null;
                      return (
                        <div
                          key={pl.pupilId}
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-100"
                        >
                          <div className="flex items-center justify-between font-semibold text-slate-800">
                            <span>{pupil.name}</span>
                            <span className="tabular-nums text-slate-500">
                              {pl.attendance === "Absent"
                                ? "Absent"
                                : `${pl.attendance} · Effort ${pl.effort}/3 · Und. ${pl.understanding}/3`}
                            </span>
                          </div>
                          {pl.note && (
                            <p className="text-slate-600 mt-1">{pl.note}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
