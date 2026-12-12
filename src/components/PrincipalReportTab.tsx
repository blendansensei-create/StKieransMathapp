import React from "react";
import { FileText, Printer } from "lucide-react";
import {
  HubState,
  NIStrand,
  SCHEDULE_LABELS,
  YEAR_GROUP_META,
} from "../types";
import {
  computePupilAnalytics,
  formatUKDate,
  getRagColour,
  getRagStatus,
} from "../utils/analytics";

interface PrincipalReportTabProps {
  state: HubState;
  onUpdateReportMeta: (
    patch: Partial<Pick<HubState, "schoolName" | "termLabel" | "teacherName" | "principalSummary">>
  ) => void;
  onOpenProfileCard: (groupId: string, pupilId: string, autoPrint?: boolean) => void;
}

export default function PrincipalReportTab({
  state,
  onUpdateReportMeta,
  onOpenProfileCard,
}: PrincipalReportTabProps) {
  function handlePrintTermReport() {
    document.body.classList.remove("printing-pupil-card");
    window.print();
  }

  const totalPupils = state.groups.reduce((s, g) => s + g.pupils.length, 0);
  const totalSessions = state.sessionLogs.length;

  // Overall mean PTM gain across pupils with baseline + latest
  const allAnalytics = state.groups.flatMap((g) =>
    g.pupils.map((p) =>
      computePupilAnalytics(p, g, state.assessments, state.sessionLogs)
    )
  );
  const gains = allAnalytics
    .map((a) => a.scoreGain)
    .filter((v): v is number => v !== null);
  const meanGain =
    gains.length > 0
      ? Number((gains.reduce((s, v) => s + v, 0) / gains.length).toFixed(1))
      : null;

  const meanAttendance =
    allAnalytics.length > 0
      ? Math.round(
          allAnalytics.reduce((s, a) => s + a.attendanceRate, 0) /
            allAnalytics.length
        )
      : 100;

  return (
    <div className="space-y-8">
      {/* Top Action Header (Hidden in Print) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            A4 Print-Optimised Governance &amp; Impact Summary · CCEA NI Curriculum
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Printable End-of-Term Principal Report
          </h1>
        </div>

        <button
          type="button"
          onClick={handlePrintTermReport}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-teal-700 text-white font-bold text-sm hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="w-4 h-4" />
          Print / Save Term Report as PDF
        </button>
      </div>

      {/* Printable A4 Report Sheet */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8 print-flat print:border-0 print:p-0">
        {/* Formal Report Header */}
        <header className="pb-6 border-b-2 border-slate-900 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-teal-800">
                <FileText className="w-4 h-4 no-print" />
                <span>Northern Ireland Primary Numeracy Support — Termly Impact Report</span>
              </div>
              <input
                type="text"
                value={state.schoolName}
                onChange={(e) => onUpdateReportMeta({ schoolName: e.target.value })}
                className="block w-full font-display text-3xl font-extrabold text-slate-950 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-teal-600 focus:outline-none py-0.5 print:border-0"
                aria-label="School Name"
              />
              <div className="flex flex-wrap gap-3 text-sm text-slate-600">
                <label className="inline-flex items-center gap-1.5">
                  <span className="font-semibold text-slate-800">Term:</span>
                  <input
                    type="text"
                    value={state.termLabel}
                    onChange={(e) => onUpdateReportMeta({ termLabel: e.target.value })}
                    className="bg-transparent border-b border-slate-200 focus:border-teal-600 focus:outline-none px-1 print:border-0"
                  />
                </label>
                <span aria-hidden="true">·</span>
                <label className="inline-flex items-center gap-1.5">
                  <span className="font-semibold text-slate-800">Lead Teacher:</span>
                  <input
                    type="text"
                    value={state.teacherName}
                    onChange={(e) => onUpdateReportMeta({ teacherName: e.target.value })}
                    className="bg-transparent border-b border-slate-200 focus:border-teal-600 focus:outline-none px-1 print:border-0"
                  />
                </label>
              </div>
            </div>

            <div className="text-left md:text-right text-xs text-slate-600 shrink-0 tabular-nums">
              <div className="font-bold text-slate-900 text-sm">Report Date</div>
              <div>{formatUKDate(new Date().toISOString().slice(0, 10))}</div>
              <div className="mt-1">Aligned to CCEA NI Curriculum &amp; PTM 6–11</div>
            </div>
          </div>

          {/* Whole-Hub Executive KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500">Support Groups / Pupils</div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {state.groups.length} / {totalPupils}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500">Sessions Logged</div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {totalSessions}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500">Mean Attendance</div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {meanAttendance}%
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold text-slate-500">Mean PTM Score Gain</div>
              <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-0.5">
                {meanGain !== null ? `${meanGain >= 0 ? "+" : ""}${meanGain} pts` : "—"}
              </div>
            </div>
          </div>
        </header>

        {/* Editable End-of-Term Principal Summary Box */}
        <section className="space-y-2 print-break-inside-avoid">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              End-of-Term Principal Summary
            </h2>
            <span className="no-print text-xs text-slate-500">
              Editable — auto-saved to local storage
            </span>
          </div>
          <textarea
            rows={4}
            value={state.principalSummary}
            onChange={(e) => onUpdateReportMeta({ principalSummary: e.target.value })}
            placeholder="Write a concise end-of-term impact summary for the Principal and Board of Governors..."
            className="w-full p-4 rounded-xl border border-slate-300 bg-slate-50/50 text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600 print:bg-white print:border-slate-300"
          />
        </section>

        {/* Group-by-Group Breakdown */}
        {state.groups.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            No support groups recorded yet. Add groups in the Planner tab to generate your Principal Report.
          </p>
        ) : (
          <div className="space-y-10">
            {state.groups.map((group) => {
              const groupSessions = state.sessionLogs.filter(
                (l) => l.groupId === group.id
              ).length;
              const pupilsAnalytics = group.pupils.map((p) =>
                computePupilAnalytics(p, group, state.assessments, state.sessionLogs)
              );
              const groupAttendance =
                pupilsAnalytics.length > 0
                  ? Math.round(
                      pupilsAnalytics.reduce((s, a) => s + a.attendanceRate, 0) /
                        pupilsAnalytics.length
                    )
                  : 100;

              return (
                <section
                  key={group.id}
                  className="space-y-4 pt-6 border-t border-slate-200"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold text-slate-950">{group.name}</h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Schedule: {SCHEDULE_LABELS[group.schedule]} ({group.timeSlot}) ·{" "}
                        {groupSessions} sessions held · Mean attendance {groupAttendance}% · Focus:{" "}
                        {group.currentFocus}
                      </p>
                    </div>
                  </div>

                  {/* Individual Pupil Summary Cards */}
                  <div className="space-y-4">
                    {pupilsAnalytics.map((a) => {
                      const yearMeta = YEAR_GROUP_META[a.pupil.yearGroup];
                      const securedStrands: string[] = [];
                      const gapStrands: string[] = [];

                      if (a.latest) {
                        (
                          Object.entries(a.latest.strandScores) as Array<[NIStrand, number]>
                        ).forEach(([strand, score]) => {
                          const rag = getRagStatus(score);
                          if (rag === "Secure") securedStrands.push(`${strand} (${score}%)`);
                          else if (rag === "Priority Gap" || rag === "Developing") {
                            gapStrands.push(`${strand} (${score}% · ${rag})`);
                          }
                        });
                      }

                      return (
                        <div
                          key={a.pupil.id}
                          className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-white space-y-3 print-break-inside-avoid"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div>
                              <span className="font-display text-lg font-bold text-slate-950">
                                {a.pupil.name}
                              </span>
                              <span className="text-xs text-slate-500 ml-2.5">
                                {yearMeta.label} · {yearMeta.ptmLevel} · Attendance{" "}
                                <strong className="text-slate-800 tabular-nums">
                                  {a.attendanceRate}%
                                </strong>{" "}
                                ({a.sessionsAttended}/{a.sessionsTotal} sessions)
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="text-xs font-mono tabular-nums text-slate-700">
                                Baseline: <strong>{a.baseline?.scaledScore ?? "—"}</strong> → Latest:{" "}
                                <strong className="text-teal-800">
                                  {a.latest?.scaledScore ?? "—"}
                                </strong>
                                {a.scoreGain !== null && (
                                  <span
                                    className={`ml-1.5 font-bold ${
                                      a.scoreGain >= 0
                                        ? "text-emerald-700"
                                        : "text-red-700"
                                    }`}
                                  >
                                    ({a.scoreGain >= 0 ? `+${a.scoreGain}` : a.scoreGain} pts)
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  onOpenProfileCard(group.id, a.pupil.id, false)
                                }
                                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                              >
                                <Printer className="w-3.5 h-3.5 text-teal-700" />
                                Print Pupil Profile Card
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            {/* NI Curriculum Achievements & Gaps */}
                            <div className="space-y-1.5">
                              <div className="font-bold text-slate-700">
                                NI Curriculum Strands
                              </div>
                              <div>
                                <span className="font-semibold text-emerald-800">
                                  Secure:{" "}
                                </span>
                                <span className="text-slate-700">
                                  {securedStrands.length > 0
                                    ? securedStrands.join(", ")
                                    : "Developing across strands"}
                                </span>
                              </div>
                              <div>
                                <span className="font-semibold text-amber-800">
                                  Next Focus:{" "}
                                </span>
                                <span className="text-slate-700">
                                  {gapStrands.length > 0
                                    ? gapStrands.join(", ")
                                    : "All 4 strands secure"}
                                </span>
                              </div>
                            </div>

                            {/* Effort & Understanding Growth + Positive Tags */}
                            <div className="space-y-1.5">
                              <div className="font-bold text-slate-700">
                                Effort, Understanding &amp; Top Strengths
                              </div>
                              <div className="text-slate-700 tabular-nums">
                                Effort: {a.earlyEffort ?? "—"} →{" "}
                                <strong>{a.recentEffort ?? "—"}/3</strong> · Understanding:{" "}
                                {a.earlyUnderstanding ?? "—"} →{" "}
                                <strong>{a.recentUnderstanding ?? "—"}/3</strong>
                              </div>
                              <div className="text-slate-700">
                                <span className="font-semibold text-slate-800">
                                  Top 3 Tags:{" "}
                                </span>
                                {a.topStrengths.length > 0
                                  ? a.topStrengths.join(" · ")
                                  : "No positive tags logged yet"}
                              </div>
                            </div>

                            {/* Saved Teacher Notes */}
                            <div className="space-y-1.5">
                              <div className="font-bold text-slate-700">
                                Saved Teacher Notes
                              </div>
                              {a.savedNotes.length > 0 ? (
                                <ul className="space-y-1 text-slate-700">
                                  {a.savedNotes.slice(-2).map((n, idx) => (
                                    <li key={idx}>
                                      <span className="font-mono text-[11px] text-slate-500 mr-1">
                                        {n.date.slice(5)}:
                                      </span>
                                      {n.note}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-slate-500">
                                  {a.pupil.profileNote || "No session notes recorded."}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Compact RAG Row for Print Clarity */}
                          {a.latest && (
                            <div className="flex flex-wrap gap-2 pt-1 text-[11px] tabular-nums">
                              {(
                                [
                                  ["Number", a.latest.strandScores.Number],
                                  ["Measures", a.latest.strandScores.Measures],
                                  ["Shape & Space", a.latest.strandScores["Shape & Space"]],
                                  ["Handling Data", a.latest.strandScores["Handling Data"]],
                                  ["Fluency", a.latest.processScores.Fluency],
                                  ["Reasoning", a.latest.processScores.Reasoning],
                                ] as Array<[string, number]>
                              ).map(([label, score]) => {
                                const rag = getRagStatus(score);
                                const c = getRagColour(rag);
                                return (
                                  <span
                                    key={label}
                                    className={`px-2 py-0.5 rounded border ${c.bg} ${c.text} ${c.border} font-semibold`}
                                  >
                                    {label}: {score}% ({rag})
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </article>
    </div>
  );
}
