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
  PupilSessionLog,
  SCHEDULE_DAYS,
  SCHEDULE_LABELS,
  SessionLogEntry,
  SupportGroup,
  UNIVERSAL_EVALUATION_CHIPS,
  WEEKDAY_FULL_LABELS,
  Weekday,
  YEAR_GROUP_META,
} from "../types";
import {
  formatUKDate,
  getDefaultScheduledDay,
  getLessonForDay,
  getRemainingScheduledDays,
  getWeekdayFromIsoDate,
} from "../utils/analytics";
import {
  getTeacherNotePlaceholder,
  resolveLessonEvaluationChips,
} from "../utils/evaluationChips";
import { TAB_THEMES } from "../utils/tabThemes";

interface TeacherLogTabProps {
  groups: SupportGroup[];
  sessionLogs: SessionLogEntry[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  onSubmitSessionLog: (
    entry: SessionLogEntry
  ) => Promise<{ aiUpdated: boolean; updatedDays?: Weekday[]; aiError?: string }>;
  onNavigateToPlanner: (groupId: string, day?: Weekday) => void;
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
  const [sessionDay, setSessionDay] = useState<Weekday>(() =>
    activeGroup ? getDefaultScheduledDay(activeGroup.schedule) : "Mon"
  );
  const [lessonTitle, setLessonTitle] = useState(() =>
    activeGroup ? getLessonForDay(activeGroup, getDefaultScheduledDay(activeGroup.schedule)).title : ""
  );
  const [teacherNotes, setTeacherNotes] = useState("");
  const [rows, setRows] = useState<Record<string, PupilSessionLog>>(() =>
    buildInitialRows(activeGroup)
  );
  const [submitting, setSubmitting] = useState(false);
  const [resultBanner, setResultBanner] = useState<{
    type: "success" | "partial";
    message: string;
    nextDay?: Weekday;
  } | null>(null);

  useEffect(() => {
    if (!activeGroup) return;
    const defaultDay = getDefaultScheduledDay(activeGroup.schedule);
    setSessionDay(defaultDay);
    setRows(buildInitialRows(activeGroup));
    setLessonTitle(getLessonForDay(activeGroup, defaultDay).title);
    setTeacherNotes("");
    setResultBanner(null);
  }, [activeGroup?.id]);

  if (!activeGroup) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Groups Available</h2>
        <p className="text-sm text-slate-600">
          Create a numeracy support group in the Planner tab first to record evaluations.
        </p>
      </div>
    );
  }

  const scheduledDays = SCHEDULE_DAYS[activeGroup.schedule];
  const effectiveSessionDay = scheduledDays.includes(sessionDay)
    ? sessionDay
    : scheduledDays[0];
  const activeDayLesson = getLessonForDay(activeGroup, effectiveSessionDay);
  const lessonChipBundle = resolveLessonEvaluationChips(
    activeGroup,
    activeDayLesson,
    lessonTitle
  );
  const upcomingDaysAfterLog = getRemainingScheduledDays(
    activeGroup.schedule,
    effectiveSessionDay,
    sessionDate
  );

  function handleDateChange(newDate: string) {
    setSessionDate(newDate);
    if (!activeGroup) return;
    const wd = getWeekdayFromIsoDate(newDate);
    if (wd && SCHEDULE_DAYS[activeGroup.schedule].includes(wd)) {
      setSessionDay(wd);
      setLessonTitle(getLessonForDay(activeGroup, wd).title);
    }
  }

  function handleDayPick(day: Weekday) {
    setSessionDay(day);
    if (activeGroup) {
      setLessonTitle(getLessonForDay(activeGroup, day).title);
    }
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
      sessionDay: effectiveSessionDay,
      lessonTitle:
        lessonTitle.trim() || getLessonForDay(activeGroup, effectiveSessionDay).title,
      ...(teacherNotes.trim() ? { teacherNotes: teacherNotes.trim() } : {}),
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
    setTeacherNotes("");

    if (result.aiUpdated) {
      const updatedList = (result.updatedDays ?? upcomingDaysAfterLog)
        .map((d) => WEEKDAY_FULL_LABELS[d])
        .join(", ");
      setResultBanner({
        type: "success",
        message: `Evaluation saved for ${activeGroup.name} (${WEEKDAY_FULL_LABELS[effectiveSessionDay]}). Gemini automatically adapted the remaining upcoming lessons (${updatedList}) with individual pupil differentiation.`,
        nextDay: (result.updatedDays ?? upcomingDaysAfterLog)[0],
      });
    } else {
      setResultBanner({
        type: "partial",
        message: `Evaluation saved locally for ${activeGroup.name}, but the Gemini planner progression could not complete: ${result.aiError ?? "Unknown error"}`,
        nextDay: upcomingDaysAfterLog[0],
      });
    }
  }

  const groupHistory = sessionLogs
    .filter((l) => l.groupId === activeGroup.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const theme = TAB_THEMES.log;

  return (
    <div className="space-y-8">
      {/* Warm Terracotta / Coral Workspace Header Banner & Group Selector */}
      <div className={`rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${theme.bannerClasses}`}>
        <div>
          <p className={`text-xs font-semibold mb-1 ${theme.bannerKicker}`}>
            Post-Session Evaluation · Auto-Adapts Remaining Weekly Lessons &amp; Spiral Question Banks
          </p>
          <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${theme.bannerTitle}`}>
            Evaluation
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectGroup(g.id)}
              className={`px-3.5 py-2.5 min-h-[44px] rounded-lg text-sm font-bold border transition-colors whitespace-nowrap ${
                activeGroup.id === g.id
                  ? "bg-white text-[#9A3412] border-white shadow-xs"
                  : "bg-orange-950/35 text-orange-50 border-orange-300/40 hover:bg-orange-900/50"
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
            onClick={() => onNavigateToPlanner(activeGroup.id, resultBanner.nextDay)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            View Adapted Lessons
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSaveAndUpdateAI} className="space-y-6">
        {/* Session Metadata Strip */}
        <div className="bg-white border border-orange-200/80 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Session Date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-orange-600/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Timetable Slot Taught ({SCHEDULE_LABELS[activeGroup.schedule]})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {scheduledDays.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDayPick(day)}
                  className={`px-3 py-2 min-h-[44px] rounded-lg border text-xs font-bold transition-colors ${
                    effectiveSessionDay === day
                      ? "bg-[#C2410C] text-white border-[#C2410C]"
                      : "bg-orange-50/50 text-slate-700 border-orange-200 hover:bg-orange-100"
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Lesson Taught
            </label>
            <input
              type="text"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="e.g., Bridging through 10 on Double Ten-Frames"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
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
                      {pupil.glPtmBaseline
                        ? ` · GL PTM SAS ${pupil.glPtmBaseline.sas} (Stanine ${pupil.glPtmBaseline.stanine})`
                        : ""}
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
                                    ? "bg-[#C2410C] text-white border-[#C2410C]"
                                    : "bg-white text-slate-700 border-slate-300 hover:bg-orange-50"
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

                      {/* Quick-Tap Comment Bank: Universal + Dynamic Lesson-Specific Chips */}
                      <div className="space-y-4">
                        {/* 1. Universal Chips (Always Shown) */}
                        <div className="space-y-3">
                          {(
                            Object.entries(UNIVERSAL_EVALUATION_CHIPS) as Array<
                              [keyof typeof UNIVERSAL_EVALUATION_CHIPS, readonly string[]]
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

                        {/* 2. Dynamic Lesson-Specific Chips (3 Clear Groups) */}
                        <div className="pt-3.5 border-t border-slate-200/80 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800">
                              Lesson-Specific Observations
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {lessonChipBundle.contextLabel}
                            </span>
                          </div>

                          {(
                            [
                              {
                                label: "Can Do / Secure",
                                chips: lessonChipBundle.chips.canDo,
                                headingClass: "text-emerald-800",
                                activeClass:
                                  "bg-emerald-700 text-white border-emerald-700",
                                inactiveClass:
                                  "bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:bg-emerald-100/80",
                              },
                              {
                                label: "Can't Do Yet / Needs Support",
                                chips: lessonChipBundle.chips.needsSupport,
                                headingClass: "text-amber-900",
                                activeClass:
                                  "bg-amber-600 text-white border-amber-600",
                                inactiveClass:
                                  "bg-amber-50/70 text-amber-950 border-amber-200 hover:bg-amber-100/80",
                              },
                              {
                                label: "Common Mistakes (Misconceptions)",
                                chips: lessonChipBundle.chips.commonMistakes,
                                headingClass: "text-rose-800",
                                activeClass:
                                  "bg-rose-700 text-white border-rose-700",
                                inactiveClass:
                                  "bg-rose-50/70 text-rose-950 border-rose-200 hover:bg-rose-100/80",
                              },
                            ] as const
                          ).map((groupSection) => (
                            <div key={groupSection.label}>
                              <div
                                className={`text-xs font-semibold mb-1.5 ${groupSection.headingClass}`}
                              >
                                {groupSection.label}
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {groupSection.chips.map((chip) => {
                                  const selected = row.chips.includes(chip);
                                  return (
                                    <button
                                      key={chip}
                                      type="button"
                                      onClick={() => toggleChip(pupil.id, chip)}
                                      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-medium transition-colors text-left ${
                                        selected
                                          ? groupSection.activeClass
                                          : groupSection.inactiveClass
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
                      </div>

                      {/* Custom Note Box with Age- and Topic-Appropriate Placeholder */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Teacher Note for {pupil.name} (Sent to Gemini to adapt upcoming days)
                        </label>
                        <input
                          type="text"
                          value={row.note}
                          onChange={(e) => updateRow(pupil.id, { note: e.target.value })}
                          placeholder={getTeacherNotePlaceholder(
                            pupil.yearGroup,
                            lessonChipBundle.topicKey,
                            lessonChipBundle.band
                          )}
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

        {/* General Session Comments & Next Steps (Sent to Gemini + Archived in Weekly Evidence) */}
        <div className="bg-white border border-orange-200/80 rounded-xl p-5 space-y-2">
          <label className="block text-xs font-bold text-slate-800">
            General Evaluation Comments &amp; Next Steps (Passed to Gemini &amp; Saved to Weekly Archive)
          </label>
          <textarea
            rows={2}
            value={teacherNotes}
            onChange={(e) => setTeacherNotes(e.target.value)}
            placeholder={getTeacherNotePlaceholder(
              activeGroup.pupils[0]?.yearGroup ??
                (lessonChipBundle.band === "upper" ? "P6" : "P4"),
              lessonChipBundle.topicKey,
              lessonChipBundle.band
            )}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-600"
          />
        </div>

        {/* Prominent Submit CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-orange-50/60 border border-orange-200 rounded-xl p-5">
          <p className="text-xs text-slate-700 max-w-xl leading-relaxed">
            Saving stores attendance, ratings, chips, and notes locally and automatically regenerates{" "}
            <strong className="text-slate-900">
              {upcomingDaysAfterLog.map((d) => WEEKDAY_FULL_LABELS[d]).join(", ")}
            </strong>{" "}
            using <span className="font-mono">gemini-3.5-flash-lite</span> so every child&apos;s prompts &amp; spiral question banks adapt to how {WEEKDAY_FULL_LABELS[effectiveSessionDay]} went.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-lg bg-[#C2410C] text-white font-bold text-sm hover:bg-[#9A3412] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Adapting Remaining Lessons...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Save Evaluation &amp; Adapt Upcoming Lessons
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
              Recent Evaluations — {activeGroup.name} ({groupHistory.length})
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
                      {log.sessionDay ? `${log.sessionDay} · ` : ""}
                      {log.lessonTitle}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatUKDate(log.date)} · {presentCount}/{log.pupilLogs.length} attended
                    </div>
                  </div>
                  {log.teacherNotes && (
                    <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 leading-relaxed">
                      <span className="font-bold text-amber-900">Session Comments &amp; Next Steps: </span>
                      {log.teacherNotes}
                    </div>
                  )}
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
