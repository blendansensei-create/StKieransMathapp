import React, { useEffect } from "react";
import { Printer, X } from "lucide-react";
import { GLPtmBaseline, NIStrand, SCHEDULE_LABELS, YEAR_GROUP_META } from "../types";
import {
  PupilAnalytics,
  buildFallbackPupilSnapshot,
  formatUKDate,
  getAssessmentAccuracyPct,
  getRagColour,
  getRagStatus,
  getStanineBand,
} from "../utils/analytics";
import CurrentPupilSnapshotCard from "./CurrentPupilSnapshotCard";
import GLPtmBaselineSection from "./GLPtmBaselineSection";
import SchoolBadge from "./SchoolBadge";

interface PupilProfileCardProps {
  analytics: PupilAnalytics;
  schoolName: string;
  termLabel: string;
  teacherName: string;
  onUpdateProfileNote: (groupId: string, pupilId: string, note: string) => void;
  onSaveGlPtmBaseline: (groupId: string, pupilId: string, baseline: GLPtmBaseline) => void;
  onRefreshPupilSnapshot: (groupId: string, pupilId: string) => Promise<void>;
  refreshingSnapshot: boolean;
  onClose: () => void;
  autoPrint?: boolean;
}

export default function PupilProfileCard({
  analytics,
  schoolName,
  termLabel,
  teacherName,
  onUpdateProfileNote,
  onSaveGlPtmBaseline,
  onRefreshPupilSnapshot,
  refreshingSnapshot,
  onClose,
  autoPrint = false,
}: PupilProfileCardProps) {
  const { pupil, group, baseline, latest } = analytics;
  const yearMeta = YEAR_GROUP_META[pupil.yearGroup];
  const snapshot = pupil.currentSnapshot ?? buildFallbackPupilSnapshot(analytics);

  function triggerSinglePagePrint() {
    document.body.classList.add("printing-pupil-card");
    const cleanup = () => {
      document.body.classList.remove("printing-pupil-card");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.body.classList.remove("printing-pupil-card");
      }, 1500);
    }, 60);
  }

  useEffect(() => {
    if (autoPrint) {
      triggerSinglePagePrint();
    }
  }, [autoPrint]);

  return (
    <div className="pupil-card-print-overlay fixed inset-0 z-50 bg-slate-900/55 overflow-y-auto p-4 sm:p-8 flex justify-center items-start">
      <div className="bg-white border border-slate-300 rounded-xl w-full max-w-[860px] shadow-xl print-flat print:border-0 print:rounded-none">
        {/* Non-printable Action Bar */}
        <div className="no-print px-6 py-3.5 bg-slate-50 border-b border-slate-200 rounded-t-xl flex items-center justify-between gap-3">
          <div>
            <span className="text-sm font-bold text-slate-900">
              Pupil Numeracy Profile &amp; GL PTM Record — {pupil.name}
            </span>
            <span className="text-xs text-slate-500 ml-2 hidden sm:inline">
              Formatted for single-page A4 print or Save as PDF
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerSinglePagePrint}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Print / Save A4 Card
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-200"
              aria-label="Close profile card"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Single-Page A4 Body */}
        <div className="p-7 sm:p-9 space-y-6 text-slate-900">
          {/* Header with St Kieran's Inline SVG Badge */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-slate-900">
            <div className="flex items-start gap-3.5">
              <SchoolBadge className="w-14 h-14 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-teal-800">
                  {schoolName} · {termLabel}
                </div>
                <h2 className="font-display text-3xl font-extrabold text-slate-950 mt-0.5">
                  {pupil.name}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {yearMeta.label} ({yearMeta.ptmLevel} · {yearMeta.keyStage}) · Group:{" "}
                  <span className="font-semibold text-slate-800">{group.name}</span> (
                  {SCHEDULE_LABELS[group.schedule]})
                </p>
              </div>
            </div>
            <div className="text-right text-xs text-slate-600 space-y-0.5">
              <div className="font-bold text-slate-900 text-sm">
                Numeracy Support Profile
              </div>
              <div>Support Teacher: {teacherName}</div>
              <div>Printed: {formatUKDate(new Date().toISOString().slice(0, 10))}</div>
            </div>
          </div>

          {/* Key Summary Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-[11px] font-semibold text-slate-500">
                GL PTM Baseline SAS
              </div>
              <div className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-0.5">
                {pupil.glPtmBaseline ? pupil.glPtmBaseline.sas : "—"}
              </div>
              <div className="text-[11px] text-slate-500">
                {pupil.glPtmBaseline
                  ? `Stanine ${pupil.glPtmBaseline.stanine}/9 · ${pupil.glPtmBaseline.assessmentWindow}`
                  : "Not logged"}
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-[11px] font-semibold text-slate-500">
                12-Q Check-In Accuracy
              </div>
              <div className="font-mono text-2xl font-bold text-teal-800 tabular-nums mt-0.5">
                {latest ? `${getAssessmentAccuracyPct(latest)}%` : "—"}
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {baseline && latest && baseline.id !== latest.id
                  ? `From ${getAssessmentAccuracyPct(baseline)}% baseline`
                  : latest
                  ? `${latest.correctCount}/${latest.totalQuestions} correct`
                  : "Not recorded"}
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-[11px] font-semibold text-slate-500">
                Attendance Rate
              </div>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {analytics.attendanceRate}%
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {analytics.sessionsAttended}/{analytics.sessionsTotal} sessions
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="text-[11px] font-semibold text-slate-500">
                Classroom Ratings
              </div>
              <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-1">
                {analytics.avgEffort ?? "—"} / {analytics.avgUnderstanding ?? "—"}
              </div>
              <div className="text-[11px] text-slate-500">
                Mean Effort / Understanding (1–3)
              </div>
            </div>
          </div>

          {/* Interactive Current Pupil Snapshot (Screen) + Print-clean Snapshot */}
          <div className="no-print">
            <CurrentPupilSnapshotCard
              analytics={analytics}
              onRefreshSnapshot={onRefreshPupilSnapshot}
              refreshing={refreshingSnapshot}
            />
          </div>

          <div className="hidden print:block p-4 rounded-lg border border-slate-300 space-y-2">
            <div className="text-xs font-bold text-teal-900">
              Current Pupil Snapshot
            </div>
            <p className="text-xs text-slate-800 leading-relaxed">{snapshot.narrative}</p>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
              <div>
                <strong>Strength:</strong> {snapshot.currentStrength}
              </div>
              <div>
                <strong>Sticking Point:</strong> {snapshot.keyStickingPoint}
              </div>
              <div>
                <strong>Next Focus:</strong> {snapshot.nextSessionFocus}
              </div>
            </div>
          </div>

          {/* Interactive GL Assessment PTM Baseline Section (Screen) + Print Summary */}
          <div className="no-print">
            <GLPtmBaselineSection
              pupil={pupil}
              groupId={group.id}
              onSaveBaseline={onSaveGlPtmBaseline}
              compact
            />
          </div>

          {pupil.glPtmBaseline && (
            <div className="hidden print:block p-3.5 rounded-lg border border-slate-300 text-xs space-y-1">
              <div className="font-bold text-slate-900">
                Formal GL Assessment PTM Baseline ({pupil.glPtmBaseline.assessmentWindow})
              </div>
              <div>
                SAS: <strong>{pupil.glPtmBaseline.sas}</strong> (100 = national average) · Stanine:{" "}
                <strong>{pupil.glPtmBaseline.stanine}/9</strong> (
                {getStanineBand(pupil.glPtmBaseline.stanine)})
              </div>
              <div>
                <strong>Priority Weak CCEA Strands:</strong>{" "}
                {pupil.glPtmBaseline.weakStrands.join(", ") || "None recorded"}
              </div>
              {pupil.glPtmBaseline.notes && (
                <div>
                  <strong>Diagnostic Notes:</strong> {pupil.glPtmBaseline.notes}
                </div>
              )}
            </div>
          )}

          {/* Red / Amber / Green NI Curriculum Strand Status */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">
              CCEA Northern Ireland Curriculum Strand &amp; Process Status
            </h3>
            {latest ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    ["Number", latest.strandScores.Number],
                    ["Measures", latest.strandScores.Measures],
                    ["Shape & Space", latest.strandScores["Shape & Space"]],
                    ["Handling Data", latest.strandScores["Handling Data"]],
                    ["Fluency", latest.processScores.Fluency],
                    ["Reasoning", latest.processScores.Reasoning],
                  ] as Array<[NIStrand | "Fluency" | "Reasoning", number]>
                ).map(([label, pct]) => {
                  const rag = getRagStatus(pct);
                  const c = getRagColour(rag);
                  return (
                    <div
                      key={label}
                      className={`p-3 rounded-lg border ${c.bg} ${c.border} flex items-center justify-between gap-2`}
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">{label}</div>
                        <div className={`text-[11px] font-semibold ${c.text}`}>
                          {rag}
                        </div>
                      </div>
                      <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        {pct}%
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                Complete a Baseline PTM Check-in to display strand mastery status.
              </p>
            )}
          </div>

          {/* Editable Notes Box for Class Teachers or Parents */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Notes for Class Teacher / Parents &amp; Guardians (Editable before printing)
            </label>
            <textarea
              rows={3}
              value={pupil.profileNote}
              onChange={(e) =>
                onUpdateProfileNote(group.id, pupil.id, e.target.value)
              }
              placeholder="Add practical suggestions for home numeracy practice or class teacher handover notes..."
              className="w-full p-3 rounded-lg border border-slate-300 text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600 print:border-slate-300"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
