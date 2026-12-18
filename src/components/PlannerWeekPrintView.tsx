import React, { useEffect } from "react";
import { Archive, Printer, X } from "lucide-react";
import {
  LessonPlan,
  LessonStatus,
  SCHEDULE_DAYS,
  SCHEDULE_LABELS,
  SessionLogEntry,
  WEEKDAY_FULL_LABELS,
  Weekday,
  WeeklySchedule,
  YearGroup,
} from "../types";
import { formatUKDate, matchSessionLogForDay } from "../utils/analytics";
import SchoolBadge from "./SchoolBadge";

export interface PrintableWeekData {
  id: string;
  weekCommencing: string; // YYYY-MM-DD
  weekLabel: string; // e.g., "14 Dec 2026"
  isArchived: boolean;
  archivedAt?: string;
  currentFocus: string;
  schedule: WeeklySchedule;
  timeSlot: string;
  pupils: Array<{ id: string; name: string; yearGroup: YearGroup }>;
  weeklyLessons: Partial<Record<Weekday, LessonPlan>>;
  sessionLogs: SessionLogEntry[];
}

interface PlannerWeekPrintViewProps {
  schoolName: string;
  teacherName: string;
  groupName: string;
  mode: "single" | "all-archived";
  weeks: PrintableWeekData[];
  autoPrint?: boolean;
  onClose: () => void;
}

function statusBadgeStyle(status: LessonStatus): string {
  if (status === "Advance") {
    return "bg-emerald-50 text-emerald-900 border-emerald-300";
  }
  if (status === "Repeat with Scaffolding") {
    return "bg-red-50 text-red-900 border-red-300";
  }
  return "bg-amber-50 text-amber-900 border-amber-300";
}

function ratingLabel(val: 1 | 2 | 3 | null): string {
  if (val === null) return "—";
  if (val === 3) return "3/3 Strong";
  if (val === 2) return "2/3 Steady";
  return "1/3 Emerging";
}

function computeLogAverages(log: SessionLogEntry) {
  const present = log.pupilLogs.filter((p) => p.attendance === "Present").length;
  const late = log.pupilLogs.filter((p) => p.attendance === "Late").length;
  const absent = log.pupilLogs.filter((p) => p.attendance === "Absent").length;
  const efforts = log.pupilLogs
    .map((p) => p.effort)
    .filter((v): v is 1 | 2 | 3 => v !== null);
  const understandings = log.pupilLogs
    .map((p) => p.understanding)
    .filter((v): v is 1 | 2 | 3 => v !== null);
  const avg = (arr: number[]) =>
    arr.length > 0 ? (arr.reduce((s, n) => s + n, 0) / arr.length).toFixed(1) : "—";
  return {
    present,
    late,
    absent,
    total: log.pupilLogs.length,
    avgEffort: avg(efforts),
    avgUnderstanding: avg(understandings),
  };
}

export default function PlannerWeekPrintView({
  schoolName,
  teacherName,
  groupName,
  mode,
  weeks,
  autoPrint = false,
  onClose,
}: PlannerWeekPrintViewProps) {
  useEffect(() => {
    document.body.classList.add("printing-planner-pack");
    let timer: number | undefined;
    if (autoPrint) {
      timer = window.setTimeout(() => {
        window.print();
      }, 240);
    }
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.body.classList.remove("printing-planner-pack");
    };
  }, [autoPrint]);

  return (
    <div className="planner-pack-print-overlay fixed inset-0 z-50 bg-slate-900/60 overflow-y-auto p-4 sm:p-8 print:p-0 print:bg-white">
      {/* On-screen Print Preview Toolbar (hidden when printing) */}
      <div className="no-print max-w-[1040px] mx-auto mb-4 bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-800 text-white flex items-center justify-center shrink-0">
            {mode === "all-archived" ? (
              <Archive className="w-4 h-4" />
            ) : (
              <Printer className="w-4 h-4" />
            )}
          </div>
          <div>
            <div className="text-sm font-bold text-slate-950">
              {mode === "all-archived"
                ? `Management Termly Archive Log — ${groupName} (${weeks.length} ${
                    weeks.length === 1 ? "week" : "weeks"
                  })`
                : `A4 Management Week Pack — ${groupName} (W/C ${weeks[0]?.weekLabel ?? ""})`}
            </div>
            <p className="text-xs text-slate-500">
              Clean A4 print layout with school header, 3-part session plans, pupil differentiation, and side-by-side Post-Lesson Teacher Logs.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF (A4)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <X className="w-3.5 h-3.5" />
            Close
          </button>
        </div>
      </div>

      {/* Printable A4 Sheets */}
      <div className="planner-pack-sheet max-w-[1040px] mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-10 shadow-lg">
        {weeks.map((week, weekIdx) => {
          const schedDays = SCHEDULE_DAYS[week.schedule];
          const matchedLogIds = new Set<string>();
          const dayPairs = schedDays.map((day, idx) => {
            const lesson = week.weeklyLessons[day];
            const matchedLog = lesson
              ? matchSessionLogForDay(day, lesson.title, week.sessionLogs)
              : null;
            if (matchedLog) matchedLogIds.add(matchedLog.id);
            return { day, idx, lesson, matchedLog };
          });
          const extraLogs = week.sessionLogs.filter((l) => !matchedLogIds.has(l.id));
          const isLastWeek = weekIdx === weeks.length - 1;

          return (
            <article
              key={week.id}
              className={`space-y-5 ${!isLastWeek ? "print-break-after pb-8 border-b-2 border-dashed border-slate-300 print:border-b-0 print:pb-0" : ""}`}
            >
              {/* Management Document Header */}
              <header className="border-b-2 border-emerald-800 pb-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <SchoolBadge className="w-11 h-11 shrink-0" />
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                        {schoolName || "St Kieran's Primary School"} — Numeracy Support Plan
                      </div>
                      <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
                        {groupName}
                      </h1>
                      <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        {SCHEDULE_LABELS[week.schedule]} · {week.timeSlot}
                        {teacherName ? ` · Lead: ${teacherName}` : ""}
                      </div>
                    </div>
                  </div>

                  <div className="text-right space-y-1">
                    <div className="inline-block px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-300 text-xs font-extrabold text-emerald-950 tabular-nums">
                      Week Commencing: {week.weekLabel}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {week.isArchived
                        ? `Archived Evidence Record · ${week.sessionLogs.length} Teacher ${
                            week.sessionLogs.length === 1 ? "Log" : "Logs"
                          }`
                        : `Active Weekly Plan · ${week.sessionLogs.length} Teacher ${
                            week.sessionLogs.length === 1 ? "Log" : "Logs"
                          } Recorded`}
                    </div>
                  </div>
                </div>

                {/* Current Focus + Group Roster Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  <div className="sm:col-span-7 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-bold text-slate-600 uppercase tracking-wide text-[10px] block mb-0.5">
                      Current Numeracy Focus
                    </span>
                    <span className="font-semibold text-slate-900 leading-snug">
                      {week.currentFocus}
                    </span>
                  </div>
                  <div className="sm:col-span-5 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-bold text-slate-600 uppercase tracking-wide text-[10px] block mb-1">
                      Support Group Pupils ({week.pupils.length})
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {week.pupils.map((p) => (
                        <span
                          key={p.id}
                          className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-semibold text-slate-800"
                        >
                          {p.name} ({p.yearGroup})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </header>

              {/* Session Cards with Side-by-Side Post-Lesson Teacher Logs */}
              <div className="space-y-4">
                {dayPairs.map(({ day, idx, lesson, matchedLog }) => {
                  if (!lesson) return null;
                  const logStats = matchedLog ? computeLogAverages(matchedLog) : null;

                  return (
                    <section
                      key={day}
                      className="print-break-inside-avoid border border-slate-300 rounded-xl overflow-hidden bg-white"
                    >
                      {/* Session Banner */}
                      <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-800 text-white font-mono text-[11px] font-bold">
                            S{idx + 1} · {WEEKDAY_FULL_LABELS[day]}
                          </span>
                          <h2 className="text-sm font-extrabold text-slate-950">
                            {lesson.title}
                          </h2>
                        </div>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-semibold text-slate-600">
                            {lesson.targetStrand}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border font-bold ${statusBadgeStyle(
                              lesson.status
                            )}`}
                          >
                            {lesson.status}
                          </span>
                        </div>
                      </div>

                      {/* Side-by-Side Body: Lesson Plan (Left 7 cols) + Post-Lesson Teacher Log (Right 5 cols) */}
                      <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 divide-y md:divide-y-0 md:divide-x print:divide-y-0 print:divide-x divide-slate-200">
                        {/* Left 7 Cols: CCEA Objective, 3-Part Structure, Pupil Differentiation */}
                        <div className="md:col-span-7 print:col-span-7 p-3.5 space-y-3 text-xs">
                          {/* CCEA NI Objective */}
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wide text-emerald-800 mb-0.5">
                              CCEA NI Curriculum Objective
                            </div>
                            <p className="text-slate-800 leading-snug">
                              {lesson.niObjective}
                            </p>
                          </div>

                          {/* Focus Reminder */}
                          <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200">
                            <div className="text-[10px] font-bold uppercase tracking-wide text-amber-900 mb-0.5">
                              Focus Reminder &amp; Adaptation Note
                            </div>
                            <p className="text-amber-950 leading-snug">
                              {lesson.focusReminder}
                            </p>
                          </div>

                          {/* 3-Part Session Structure */}
                          <div className="space-y-1.5">
                            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-600">
                              3-Part Session Structure (25 mins)
                            </div>
                            <div className="space-y-1.5 pl-2 border-l-2 border-emerald-600">
                              <div>
                                <span className="font-bold text-slate-900">
                                  01. Warm-Up (5m):{" "}
                                </span>
                                <span className="text-slate-700">{lesson.warmUp}</span>
                              </div>
                              <div>
                                <span className="font-bold text-slate-900">
                                  02. Hands-On Activity (15m):{" "}
                                </span>
                                <span className="text-slate-700">
                                  {lesson.handsOnActivity}
                                </span>
                              </div>
                              <div>
                                <span className="font-bold text-slate-900">
                                  03. Show-Me Check (5m):{" "}
                                </span>
                                <span className="text-slate-700">
                                  {lesson.showMeCheck}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Individual Pupil Differentiation */}
                          {lesson.pupilDifferentiation &&
                            lesson.pupilDifferentiation.length > 0 && (
                              <div className="space-y-1.5 pt-1 border-t border-slate-100">
                                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-600">
                                  Individual Pupil Differentiation
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-1.5">
                                  {lesson.pupilDifferentiation.map((diff) => (
                                    <div
                                      key={diff.pupilName}
                                      className="p-2 rounded bg-slate-50 border border-slate-200 text-[11px] leading-snug"
                                    >
                                      <div className="flex items-center justify-between gap-1 font-bold text-slate-900">
                                        <span>{diff.pupilName}</span>
                                        <span className="font-mono text-[10px] text-teal-800">
                                          {diff.targetNumbers}
                                        </span>
                                      </div>
                                      <p className="text-slate-700 mt-0.5">{diff.scaffold}</p>
                                      <div className="text-[10px] text-slate-500 mt-0.5">
                                        Tool: {diff.manipulative}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                        </div>

                        {/* Right 5 Cols: Post-Lesson Teacher Log */}
                        <div className="md:col-span-5 print:col-span-5 p-3.5 bg-slate-50/40 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wide text-orange-900">
                              Post-Lesson Teacher Log
                            </span>
                            {matchedLog && (
                              <span className="text-[10px] font-mono text-slate-600 tabular-nums">
                                {formatUKDate(matchedLog.date)}
                              </span>
                            )}
                          </div>

                          {matchedLog && logStats ? (
                            <div className="space-y-2.5">
                              {/* Summary Ratings & Attendance */}
                              <div className="grid grid-cols-3 gap-1.5 text-center tabular-nums">
                                <div className="p-1.5 rounded bg-white border border-slate-200">
                                  <div className="text-[9px] font-bold uppercase text-slate-500">
                                    Attendance
                                  </div>
                                  <div className="text-xs font-extrabold text-slate-900">
                                    {logStats.present + logStats.late}/{logStats.total}
                                  </div>
                                  <div className="text-[9px] text-slate-500">
                                    {logStats.absent > 0
                                      ? `${logStats.absent} absent`
                                      : logStats.late > 0
                                      ? `${logStats.late} late`
                                      : "All present"}
                                  </div>
                                </div>
                                <div className="p-1.5 rounded bg-white border border-slate-200">
                                  <div className="text-[9px] font-bold uppercase text-slate-500">
                                    Mean Effort
                                  </div>
                                  <div className="text-xs font-extrabold text-orange-900">
                                    {logStats.avgEffort}/3
                                  </div>
                                </div>
                                <div className="p-1.5 rounded bg-white border border-slate-200">
                                  <div className="text-[9px] font-bold uppercase text-slate-500">
                                    Understanding
                                  </div>
                                  <div className="text-xs font-extrabold text-emerald-900">
                                    {logStats.avgUnderstanding}/3
                                  </div>
                                </div>
                              </div>

                              {/* General Session Teacher Feedback & Next Steps */}
                              {matchedLog.teacherNotes && (
                                <div className="p-2 rounded-lg bg-orange-50/70 border border-orange-200 text-[11px] text-slate-900 leading-snug">
                                  <span className="font-bold text-orange-950 block mb-0.5">
                                    Teacher Feedback &amp; Next Steps:
                                  </span>
                                  {matchedLog.teacherNotes}
                                </div>
                              )}

                              {/* Per-Pupil Log Entries (Full notes, never cut off) */}
                              <div className="space-y-1.5">
                                {matchedLog.pupilLogs.map((pl) => {
                                  const pup = week.pupils.find((p) => p.id === pl.pupilId);
                                  const pupName = pup?.name ?? "Pupil";
                                  return (
                                    <div
                                      key={pl.pupilId}
                                      className="p-2 rounded bg-white border border-slate-200 text-[11px] leading-snug space-y-0.5"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-1">
                                        <span className="font-bold text-slate-900">
                                          {pupName}
                                        </span>
                                        <span className="font-mono text-[10px] text-slate-600 tabular-nums">
                                          {pl.attendance === "Absent"
                                            ? "Absent"
                                            : `${pl.attendance} · E:${ratingLabel(
                                                pl.effort
                                              )} · U:${ratingLabel(pl.understanding)}`}
                                        </span>
                                      </div>
                                      {pl.chips.length > 0 && (
                                        <div className="text-[10px] text-slate-500">
                                          {pl.chips.join(" · ")}
                                        </div>
                                      )}
                                      {pl.note && (
                                        <p className="text-slate-800">{pl.note}</p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2 text-[11px] text-slate-500">
                              <p className="italic">
                                No digital Post-Lesson Teacher Log recorded for this session yet. Use the space below for handwritten classroom notes:
                              </p>
                              <div className="space-y-1.5 pt-1">
                                {week.pupils.map((p) => (
                                  <div
                                    key={p.id}
                                    className="flex items-center justify-between border-b border-dotted border-slate-300 pb-1 text-[10px] text-slate-700"
                                  >
                                    <span className="font-semibold">{p.name}</span>
                                    <span className="font-mono text-slate-400">
                                      Att: P/L/A · E: _/3 · U: _/3
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <div className="pt-2 space-y-3">
                                <div className="text-[10px] font-bold text-slate-600">
                                  Teacher Feedback &amp; Next Steps:
                                </div>
                                <div className="border-b border-slate-300 h-4" />
                                <div className="border-b border-slate-300 h-4" />
                                <div className="border-b border-slate-300 h-4" />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </section>
                  );
                })}
              </div>

              {/* Any additional unmapped Teacher Logs recorded during this week */}
              {extraLogs.length > 0 && (
                <section className="print-break-inside-avoid border border-orange-200 rounded-xl p-4 bg-orange-50/30 space-y-2.5 text-xs">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-orange-900">
                    Additional Post-Lesson Teacher Logs — W/C {week.weekLabel}
                  </h3>
                  {extraLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>{log.lessonTitle}</span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {formatUKDate(log.date)}
                        </span>
                      </div>
                      {log.teacherNotes && (
                        <p className="text-slate-800">{log.teacherNotes}</p>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {log.pupilLogs.map((pl) => {
                          const pup = week.pupils.find((p) => p.id === pl.pupilId);
                          return (
                            <div
                              key={pl.pupilId}
                              className="p-2 rounded bg-slate-50 border border-slate-100 text-[11px]"
                            >
                              <div className="font-bold text-slate-900">
                                {pup?.name ?? "Pupil"} · {pl.attendance}
                                {pl.attendance !== "Absent"
                                  ? ` · E:${pl.effort ?? "—"}/3 · U:${pl.understanding ?? "—"}/3`
                                  : ""}
                              </div>
                              {pl.note && <p className="text-slate-700 mt-0.5">{pl.note}</p>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </section>
              )}

              {/* Quiet A4 Footer */}
              <footer className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                <span>
                  {schoolName || "St Kieran's Primary School"} · CCEA Northern Ireland Curriculum Numeracy Support
                </span>
                <span className="tabular-nums">
                  W/C {week.weekLabel} · Generated {formatUKDate(new Date().toISOString().slice(0, 10))}
                </span>
              </footer>
            </article>
          );
        })}
      </div>
    </div>
  );
}
