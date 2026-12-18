import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  ClipboardEdit,
  Printer,
  Tablet,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  AssessmentSource,
  GLPtmBaseline,
  NIStrand,
  PTMAssessmentRecord,
  SessionLogEntry,
  SupportGroup,
  YEAR_GROUP_META,
} from "../types";
import {
  LabeledCheckInRecord,
  computePupilAnalytics,
  formatShortDate,
  formatUKDate,
  getAssessmentAccuracyPct,
  getPupilAssessments,
  getRagColour,
  getRagStatus,
  getSasBand,
  labelPupilAssessments,
} from "../utils/analytics";
import { TAB_THEMES } from "../utils/tabThemes";
import CurrentPupilSnapshotCard from "./CurrentPupilSnapshotCard";
import GLPtmBaselineSection from "./GLPtmBaselineSection";

interface ProgressTabProps {
  groups: SupportGroup[];
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
  onOpenProfileCard: (groupId: string, pupilId: string, autoPrint?: boolean) => void;
  onSaveGlPtmBaseline: (groupId: string, pupilId: string, baseline: GLPtmBaseline) => void;
  onRefreshPupilSnapshot: (groupId: string, pupilId: string) => Promise<void>;
  refreshingSnapshotPupilId: string | null;
}

const SOURCE_BADGE_STYLES: Record<AssessmentSource, string> = {
  "iPad Import": "bg-teal-50 text-teal-900 border-teal-200",
  "Teacher Entry": "bg-amber-50 text-amber-900 border-amber-200",
  "Sample Data": "bg-slate-100 text-slate-700 border-slate-200",
};

export default function ProgressTab({
  groups,
  assessments,
  sessionLogs,
  onOpenProfileCard,
  onSaveGlPtmBaseline,
  onRefreshPupilSnapshot,
  refreshingSnapshotPupilId,
}: ProgressTabProps) {
  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id ?? "");
  const activeGroup =
    groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null;

  const [selectedPupilId, setSelectedPupilId] = useState<string>("group");

  const activePupil = useMemo(() => {
    if (!activeGroup || selectedPupilId === "group") return null;
    return activeGroup.pupils.find((p) => p.id === selectedPupilId) ?? null;
  }, [activeGroup, selectedPupilId]);

  const groupPupilAnalytics = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.pupils.map((p) =>
      computePupilAnalytics(p, activeGroup, assessments, sessionLogs)
    );
  }, [activeGroup, assessments, sessionLogs]);

  const activePupilAnalytics = useMemo(() => {
    if (!activePupil || !activeGroup) return null;
    return computePupilAnalytics(activePupil, activeGroup, assessments, sessionLogs);
  }, [activePupil, activeGroup, assessments, sessionLogs]);

  // Numbered, source-tagged chronological check-ins for the selected pupil
  const labeledPupilCheckIns: LabeledCheckInRecord[] = useMemo(() => {
    if (!activePupil) return [];
    return labelPupilAssessments(getPupilAssessments(activePupil.id, assessments));
  }, [activePupil, assessments]);

  // Strand Mastery Chart Switcher state (defaults to the most recent check-in)
  const [selectedCheckInId, setSelectedCheckInId] = useState<string | null>(null);

  useEffect(() => {
    if (labeledPupilCheckIns.length === 0) {
      setSelectedCheckInId(null);
      return;
    }
    const latestId = labeledPupilCheckIns[labeledPupilCheckIns.length - 1].record.id;
    setSelectedCheckInId(latestId);
  }, [activePupil?.id, labeledPupilCheckIns.length]);

  const activeCheckInItem: LabeledCheckInRecord | null = useMemo(() => {
    if (labeledPupilCheckIns.length === 0) return null;
    return (
      labeledPupilCheckIns.find((item) => item.record.id === selectedCheckInId) ??
      labeledPupilCheckIns[labeledPupilCheckIns.length - 1]
    );
  }, [labeledPupilCheckIns, selectedCheckInId]);

  // Section A Chart: Dedicated GL Assessment PTM SAS Benchmark Comparison Bar Chart (Ref line at SAS 100)
  const glSasBarData = useMemo(() => {
    if (!activeGroup) return [];
    const targetPupils = activePupil ? [activePupil] : activeGroup.pupils;
    return targetPupils
      .filter((p) => Boolean(p.glPtmBaseline))
      .map((p) => {
        const b = p.glPtmBaseline!;
        const band = getSasBand(b.sas);
        return {
          name: p.name,
          sas: b.sas,
          stanine: b.stanine,
          window: b.assessmentWindow,
          bandLabel: band.label,
          colour: band.bar,
        };
      });
  }, [activeGroup, activePupil]);

  // Section B Chart 1: Dedicated 0–100% 12-Question Adaptive Check-In Accuracy Trend Line
  const checkInPctTrendData = useMemo(() => {
    if (!activeGroup) return [];
    if (activePupil) {
      return labeledPupilCheckIns.map((item) => ({
        label: item.periodLabel,
        accuracyPct: item.accuracyPct,
        detail: `${item.record.correctCount}/${item.record.totalQuestions} · ${item.source}`,
      }));
    }
    const baselinePcts: number[] = [];
    const latestPcts: number[] = [];
    for (const a of groupPupilAnalytics) {
      if (a.baseline) baselinePcts.push(getAssessmentAccuracyPct(a.baseline));
      if (a.latest) latestPcts.push(getAssessmentAccuracyPct(a.latest));
    }
    const pts: Array<{ label: string; accuracyPct: number; detail: string }> = [];
    if (baselinePcts.length > 0) {
      pts.push({
        label: "Group Baseline",
        accuracyPct: Math.round(
          baselinePcts.reduce((s, v) => s + v, 0) / baselinePcts.length
        ),
        detail: `${baselinePcts.length} pupils`,
      });
    }
    if (latestPcts.length > 0) {
      pts.push({
        label: "Latest Check-In",
        accuracyPct: Math.round(
          latestPcts.reduce((s, v) => s + v, 0) / latestPcts.length
        ),
        detail: `${latestPcts.length} pupils`,
      });
    }
    return pts;
  }, [activeGroup, activePupil, labeledPupilCheckIns, groupPupilAnalytics]);

  // Section B Chart 2: CCEA NI Curriculum Strand Mastery (Driven by the Switcher for pupils!)
  const strandBarData = useMemo(() => {
    const keys: Array<{ key: NIStrand | "Fluency" | "Reasoning"; short: string }> = [
      { key: "Number", short: "Number" },
      { key: "Measures", short: "Measures" },
      { key: "Shape & Space", short: "Shape & Space" },
      { key: "Handling Data", short: "Handling Data" },
      { key: "Fluency", short: "Fluency" },
      { key: "Reasoning", short: "Reasoning" },
    ];

    if (activePupil && activeCheckInItem) {
      const l = activeCheckInItem.record;
      return keys.map(({ key, short }) => {
        const value =
          key === "Fluency"
            ? l.processScores.Fluency
            : key === "Reasoning"
            ? l.processScores.Reasoning
            : l.strandScores[key];
        const rag = getRagStatus(value);
        return {
          name: short,
          score: value,
          rag,
          colour: getRagColour(rag).bar,
        };
      });
    }

    if (activePupil) return [];

    const withLatest = groupPupilAnalytics.filter((a) => a.latest !== null);
    if (withLatest.length === 0) return [];
    return keys.map(({ key, short }) => {
      const sum = withLatest.reduce((acc, item) => {
        const l = item.latest!;
        const v =
          key === "Fluency"
            ? l.processScores.Fluency
            : key === "Reasoning"
            ? l.processScores.Reasoning
            : l.strandScores[key];
        return acc + v;
      }, 0);
      const avgVal = Math.round(sum / withLatest.length);
      const rag = getRagStatus(avgVal);
      return {
        name: short,
        score: avgVal,
        rag,
        colour: getRagColour(rag).bar,
      };
    });
  }, [activePupil, activeCheckInItem, groupPupilAnalytics]);

  // Section C: Daily Session Logs (Effort & Understanding Trend + Recent Log Entries)
  const effortTrendData = useMemo(() => {
    if (!activeGroup) return [];
    if (activePupilAnalytics) {
      return activePupilAnalytics.trendPoints
        .filter((pt) => pt.effort !== null && pt.understanding !== null)
        .map((pt) => ({
          date: formatShortDate(pt.date),
          Effort: pt.effort,
          Understanding: pt.understanding,
        }));
    }
    const groupLogs = sessionLogs
      .filter((l) => l.groupId === activeGroup.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    return groupLogs.map((log) => {
      const present = log.pupilLogs.filter(
        (p) => p.attendance !== "Absent" && p.effort !== null && p.understanding !== null
      );
      const avgE =
        present.length > 0
          ? Number(
              (present.reduce((s, p) => s + (p.effort ?? 0), 0) / present.length).toFixed(2)
            )
          : null;
      const avgU =
        present.length > 0
          ? Number(
              (
                present.reduce((s, p) => s + (p.understanding ?? 0), 0) / present.length
              ).toFixed(2)
            )
          : null;
      return {
        date: formatShortDate(log.date),
        Effort: avgE,
        Understanding: avgU,
      };
    });
  }, [activeGroup, activePupilAnalytics, sessionLogs]);

  const pupilSessionLogRows = useMemo(() => {
    if (!activeGroup || !activePupil) return [];
    return sessionLogs
      .filter((l) => l.groupId === activeGroup.id)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((log) => {
        const entry = log.pupilLogs.find((p) => p.pupilId === activePupil.id);
        if (!entry) return null;
        return {
          id: log.id,
          date: log.date,
          lessonTitle: log.lessonTitle,
          attendance: entry.attendance,
          effort: entry.effort,
          understanding: entry.understanding,
          note: entry.note,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);
  }, [activeGroup, activePupil, sessionLogs]);

  const displayAttendance = useMemo(() => {
    if (activePupilAnalytics) return activePupilAnalytics.attendanceRate;
    if (groupPupilAnalytics.length === 0) return 100;
    return Math.round(
      groupPupilAnalytics.reduce((s, a) => s + a.attendanceRate, 0) /
        groupPupilAnalytics.length
    );
  }, [activePupilAnalytics, groupPupilAnalytics]);

  if (!activeGroup) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Progress Data Yet</h2>
        <p className="text-sm text-slate-600">
          Add a support group and record GL PTM baselines, check-ins, or lesson logs to inspect progress charts.
        </p>
      </div>
    );
  }

  const theme = TAB_THEMES.progress;
  const latestLabeledCheckIn =
    labeledPupilCheckIns.length > 0
      ? labeledPupilCheckIns[labeledPupilCheckIns.length - 1]
      : null;

  return (
    <div className="space-y-8">
      {/* Royal Indigo / Blue Workspace Header Banner & Group Filter */}
      <div
        className={`rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${theme.bannerClasses}`}
      >
        <div>
          <p className={`text-xs font-semibold mb-1 ${theme.bannerKicker}`}>
            Annual Formal GL PTM · Classroom 12-Question Adaptive Check-Ins &amp; Daily Session Logs
          </p>
          <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight ${theme.bannerTitle}`}>
            Pupil Progress &amp; Numeracy Gap Charts
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelectedGroupId(g.id);
                setSelectedPupilId("group");
              }}
              className={`px-3.5 py-2 rounded-lg border text-sm font-bold transition-colors whitespace-nowrap ${
                activeGroup.id === g.id
                  ? "bg-white text-indigo-950 border-white shadow-xs"
                  : "bg-indigo-950/35 text-indigo-100 border-indigo-400/40 hover:bg-indigo-900/60"
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {/* Group Overview vs Individual Pupil Selector */}
      <div className="bg-white border border-indigo-200/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedPupilId("group")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              selectedPupilId === "group"
                ? "bg-indigo-900 text-white"
                : "bg-indigo-50/70 text-indigo-900 hover:bg-indigo-100"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Whole Group Average
          </button>
          {activeGroup.pupils.map((pupil) => (
            <button
              key={pupil.id}
              type="button"
              onClick={() => setSelectedPupilId(pupil.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                selectedPupilId === pupil.id
                  ? "bg-indigo-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
              }`}
            >
              {pupil.name} ({pupil.yearGroup})
            </button>
          ))}
        </div>

        {activePupil && (
          <button
            type="button"
            onClick={() => onOpenProfileCard(activeGroup.id, activePupil.id, false)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Pupil Profile Card ({activePupil.name})
          </button>
        )}
      </div>

      {/* ================================================================= */}
      {/* SYNCED TOP NARRATIVE SUMMARY (when a pupil is selected)           */}
      {/* ================================================================= */}
      {activePupil && activePupilAnalytics && (
        <CurrentPupilSnapshotCard
          analytics={activePupilAnalytics}
          onRefreshSnapshot={onRefreshPupilSnapshot}
          refreshing={refreshingSnapshotPupilId === activePupil.id}
          latestCheckInLabel={latestLabeledCheckIn?.periodLabel}
        />
      )}

      {/* ================================================================= */}
      {/* SECTION A — FORMAL STANDARDISED BASELINE (GL ASSESSMENT PTM)      */}
      {/* ================================================================= */}
      <div className="space-y-4">
        {activePupil ? (
          <GLPtmBaselineSection
            pupil={activePupil}
            groupId={activeGroup.id}
            onSaveBaseline={onSaveGlPtmBaseline}
          />
        ) : null}

        <section className="bg-white border border-indigo-200 rounded-xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 bg-gradient-to-r from-slate-800 to-indigo-900 text-white flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-indigo-200 shrink-0" />
              <div>
                <div className="text-[11px] font-extrabold tracking-wider text-indigo-200">
                  ANNUAL FORMAL TEST — GL Assessment PTM
                </div>
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {activePupil
                    ? `${activePupil.name} — Standard Age Score (SAS) vs. 100 Benchmark`
                    : `${activeGroup.name} — Formal GL PTM SAS Benchmark Comparison`}
                </h2>
              </div>
            </div>
            <span className="text-xs text-indigo-200 font-medium">
              Dashed line = 100 National Average
            </span>
          </div>

          <div className="p-6">
            <div className="h-60 w-full">
              {glSasBarData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={glSasBarData}
                    margin={{ top: 14, right: 16, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#334155", fontWeight: 600 }}
                    />
                    <YAxis domain={[65, 135]} tick={{ fontSize: 11, fill: "#475569" }} />
                    <Tooltip
                      formatter={(value, _name, item) => {
                        const payload = item?.payload as
                          | { stanine?: number; window?: string; bandLabel?: string }
                          | undefined;
                        return [
                          `SAS ${value ?? 0} · Stanine ${payload?.stanine ?? "—"} (${
                            payload?.window ?? ""
                          })`,
                          payload?.bandLabel ?? "GL PTM",
                        ];
                      }}
                    />
                    <ReferenceLine
                      y={100}
                      stroke="#4338CA"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      label={{
                        value: "SAS 100 Average",
                        position: "insideTopRight",
                        fontSize: 11,
                        fill: "#4338CA",
                        fontWeight: 700,
                      }}
                    />
                    <Bar dataKey="sas" name="GL PTM SAS" radius={[6, 6, 0, 0]} maxBarSize={52}>
                      {glSasBarData.map((entry) => (
                        <Cell key={entry.name} fill={entry.colour} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-500 text-center px-4">
                  No formal GL Assessment PTM baseline logged yet. Select a pupil above to enter their SAS &amp; Stanine.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* SECTION B — ADAPTIVE CHECK-IN HISTORY (12-QUESTION IPAD TESTS)    */}
      {/* ================================================================= */}
      <section className="bg-white border border-teal-200 rounded-xl overflow-hidden shadow-xs">
        {/* Distinct Teal / Amber Accent Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-teal-800 via-teal-700 to-amber-600 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Tablet className="w-5 h-5 text-amber-100 shrink-0" />
            <div>
              <div className="text-[11px] font-extrabold tracking-wider text-amber-100">
                CLASSROOM CHECK-INS (12-Question Adaptive)
              </div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                {activePupil
                  ? `${activePupil.name} — Adaptive iPad & Classroom Check-In History`
                  : `${activeGroup.name} — Adaptive Check-In Overview & CCEA Strand Mastery`}
              </h2>
            </div>
          </div>
          {activePupil && (
            <span className="text-xs font-semibold text-teal-50 tabular-nums">
              {labeledPupilCheckIns.length}{" "}
              {labeledPupilCheckIns.length === 1 ? "check-in" : "check-ins"} logged
            </span>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Chronological Adaptive Check-In History Table (Individual Pupil View) */}
          {activePupil && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Chronological Check-In Record
                </h3>
                <span className="text-xs text-slate-500">
                  Click any row to inspect its 4-strand breakdown on the chart below
                </span>
              </div>

              {labeledPupilCheckIns.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-teal-200 bg-teal-50/30 text-center text-sm text-slate-500">
                  No 12-question adaptive check-ins recorded yet for {activePupil.name}. Run an iPad session or import a short Result Code in PTM Check-in.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[660px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                        <th className="py-2.5 px-4">Period</th>
                        <th className="py-2.5 px-4">Source</th>
                        <th className="py-2.5 px-4">Score</th>
                        <th className="py-2.5 px-4">Strand Breakdown (N · M · S · D)</th>
                        <th className="py-2.5 px-4 text-right">Date Logged</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {labeledPupilCheckIns.map((item) => {
                        const isSelected = activeCheckInItem?.record.id === item.record.id;
                        return (
                          <tr
                            key={item.record.id}
                            onClick={() => setSelectedCheckInId(item.record.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? "bg-teal-50/80"
                                : "bg-white hover:bg-slate-50"
                            }`}
                          >
                            <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                              {item.periodLabel}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  SOURCE_BADGE_STYLES[item.source]
                                }`}
                              >
                                {item.source}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                              {item.record.correctCount}/{item.record.totalQuestions} ·{" "}
                              {item.accuracyPct}%
                            </td>
                            <td className="py-3 px-4 font-mono text-xs font-semibold tabular-nums text-teal-900 whitespace-nowrap">
                              N{item.strandCounts.N} · M{item.strandCounts.M} · S
                              {item.strandCounts.S} · D{item.strandCounts.D}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                              {formatUKDate(item.record.date)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Section B Charts: 0–100% Accuracy Trend + CCEA Strand Mastery with Switcher */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* CCEA NI Curriculum Strand Mastery & Process Gaps (with Pill Switcher) */}
            <div className="lg:col-span-7 border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      CCEA NI Curriculum Strand Mastery &amp; Process Gaps
                    </h3>
                    {activePupil && activeCheckInItem ? (
                      <p className="text-xs sm:text-sm font-bold text-teal-800 mt-1">
                        Showing: {activeCheckInItem.periodLabel} · {activeCheckInItem.source} ·{" "}
                        {activeCheckInItem.record.correctCount}/
                        {activeCheckInItem.record.totalQuestions} ({activeCheckInItem.accuracyPct}%)
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Latest check-in group average across all 4 NI Strands plus Fluency vs. Reasoning
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold">
                    <span className="text-emerald-800">Secure (75%+)</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-amber-800">Developing (50–74%)</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-red-800">Gap (&lt;50%)</span>
                  </div>
                </div>

                {/* Interactive Check-In Pill Switcher */}
                {activePupil && labeledPupilCheckIns.length > 0 && (
                  <div
                    role="tablist"
                    aria-label="Select check-in for Strand Mastery chart"
                    className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 border border-slate-200"
                  >
                    {labeledPupilCheckIns.map((item) => {
                      const active = activeCheckInItem?.record.id === item.record.id;
                      return (
                        <button
                          key={item.record.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSelectedCheckInId(item.record.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                            active
                              ? "bg-teal-700 text-white shadow-xs"
                              : "text-slate-700 hover:bg-white hover:text-slate-950"
                          }`}
                        >
                          {item.periodLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="h-60 w-full">
                {strandBarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={strandBarData}
                      margin={{ top: 10, right: 16, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "#334155", fontWeight: 600 }}
                      />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                      <Tooltip
                        formatter={(value, _name, item) => [
                          `${value ?? 0}% (${
                            (item?.payload as { rag?: string } | undefined)?.rag ?? ""
                          })`,
                          "Mastery",
                        ]}
                      />
                      <ReferenceLine y={75} stroke="#059669" strokeDasharray="4 4" />
                      <ReferenceLine y={50} stroke="#DC2626" strokeDasharray="4 4" />
                      <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={46}>
                        {strandBarData.map((entry) => (
                          <Cell key={entry.name} fill={entry.colour} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    Complete or import a 12-question check-in to populate strand mastery bars.
                  </div>
                )}
              </div>

              {strandBarData.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                  {strandBarData.map((item) => {
                    const c = getRagColour(item.rag);
                    return (
                      <div
                        key={item.name}
                        className={`p-2.5 rounded-lg border ${c.bg} ${c.border}`}
                      >
                        <div className="text-xs font-bold text-slate-900">{item.name}</div>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className={`text-[11px] font-semibold ${c.text}`}>
                            {item.rag}
                          </span>
                          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {item.score}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 12-Question Adaptive Check-In Trend (0-100%) */}
            <div className="lg:col-span-5 border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Adaptive Check-In Trend (0–100%)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activePupil
                      ? `${activePupil.name} (${YEAR_GROUP_META[activePupil.yearGroup].ptmLevel})`
                      : `${activeGroup.name} Mean Accuracy %`}{" "}
                    · Separate from formal GL SAS scale
                  </p>
                </div>
                <TrendingUp className="w-5 h-5 text-teal-700 shrink-0" />
              </div>

              <div className="h-64 w-full">
                {checkInPctTrendData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={checkInPctTrendData}
                      margin={{ top: 14, right: 16, left: -12, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                      <Tooltip
                        formatter={(value, _name, item) => {
                          const d = (item?.payload as { detail?: string } | undefined)?.detail;
                          return [`${value ?? 0}%${d ? ` (${d})` : ""}`, "Check-In Accuracy"];
                        }}
                      />
                      <ReferenceLine
                        y={75}
                        stroke="#059669"
                        strokeDasharray="4 4"
                        label={{
                          value: "75% Secure",
                          position: "insideTopRight",
                          fontSize: 11,
                          fill: "#059669",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="accuracyPct"
                        name="Check-In Accuracy %"
                        stroke="#0F766E"
                        strokeWidth={3}
                        dot={{ r: 5, fill: "#0F766E" }}
                        activeDot={{ r: 7 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    No 12-question adaptive check-ins recorded yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION C — TEACHER SESSION LOGS (EFFORT & UNDERSTANDING)         */}
      {/* ================================================================= */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-gradient-to-r from-stone-800 to-amber-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ClipboardEdit className="w-5 h-5 text-amber-200 shrink-0" />
            <div>
              <div className="text-[11px] font-extrabold tracking-wider text-amber-200">
                DAILY SESSION LOGS — Effort &amp; Understanding
              </div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                {activePupil
                  ? `${activePupil.name} — Classroom Ratings & Teacher Observations`
                  : `${activeGroup.name} — Group Effort & Understanding Trend (1–3)`}
              </h2>
            </div>
          </div>
          <div className="text-right tabular-nums">
            <span className="font-mono text-base font-extrabold text-white">
              {displayAttendance}%
            </span>
            <span className="text-xs text-amber-100 ml-1.5">Attendance</span>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Effort & Understanding Line Chart */}
          <div className={activePupil ? "lg:col-span-5 space-y-3" : "lg:col-span-12 space-y-3"}>
            <div className="text-xs text-slate-500">
              Post-lesson teacher ratings on a 1–3 scale (1 = Support Needed, 2 = Developing, 3 = Secure)
            </div>
            <div className="h-60 w-full">
              {effortTrendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={effortTrendData}
                    margin={{ top: 12, right: 16, left: -16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#475569" }} />
                    <YAxis domain={[1, 3]} ticks={[1, 2, 3]} tick={{ fontSize: 11, fill: "#475569" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line
                      type="monotone"
                      dataKey="Effort"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Understanding"
                      stroke="#059669"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-500">
                  No post-lesson teacher logs recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Individual Pupil Recent Daily/Weekly Session Log Table */}
          {activePupil && (
            <div className="lg:col-span-7 space-y-2.5">
              <div className="text-xs font-bold text-slate-700">
                Recent Session Log Entries ({pupilSessionLogRows.length})
              </div>
              {pupilSessionLogRows.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  No daily session logs recorded yet for {activePupil.name}.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Lesson &amp; Note</th>
                        <th className="py-2 px-3 text-center">Effort</th>
                        <th className="py-2 px-3 text-center">Understanding</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pupilSessionLogRows.slice(0, 8).map((row) => (
                        <tr key={row.id} className="bg-white">
                          <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                            {formatShortDate(row.date)}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">{row.lessonTitle}</div>
                            {row.attendance === "Absent" ? (
                              <div className="text-[11px] text-rose-600 font-semibold">Absent</div>
                            ) : row.note ? (
                              <div className="text-[11px] text-slate-600 mt-0.5">{row.note}</div>
                            ) : null}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                            {row.effort !== null ? `${row.effort}/3` : "—"}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                            {row.understanding !== null ? `${row.understanding}/3` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Pupil Comparison Directory Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Pupil Profile Directory — {activeGroup.name}
          </h2>
          <span className="text-xs text-slate-500">
            Click any pupil name to inspect Sections A, B &amp; C above, or print their A4 Profile Card
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Pupil</th>
                <th className="py-3 px-4 text-right">GL PTM SAS</th>
                <th className="py-3 px-4 text-right">Stanine</th>
                <th className="py-3 px-4 text-right">Check-In %</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-4">Priority Focus Strand</th>
                <th className="py-3 px-5 text-right">A4 Profile Card</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {groupPupilAnalytics.map((a) => {
                const gapRag = a.priorityGapStrand
                  ? getRagStatus(a.priorityGapStrand.score)
                  : null;
                const gapCol = gapRag ? getRagColour(gapRag) : null;
                const latestPct = a.latest ? getAssessmentAccuracyPct(a.latest) : null;
                return (
                  <tr key={a.pupil.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => setSelectedPupilId(a.pupil.id)}
                        className="font-bold text-slate-900 hover:text-indigo-700 text-left"
                      >
                        {a.pupil.name}
                      </button>
                      <div className="text-xs text-slate-500">
                        {YEAR_GROUP_META[a.pupil.yearGroup].label} ·{" "}
                        {YEAR_GROUP_META[a.pupil.yearGroup].ptmLevel}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-slate-900">
                      {a.pupil.glPtmBaseline ? a.pupil.glPtmBaseline.sas : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {a.pupil.glPtmBaseline ? `${a.pupil.glPtmBaseline.stanine}/9` : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {latestPct !== null ? (
                        <span className="font-bold text-indigo-800">
                          {latestPct}%
                          {a.accuracyGain !== null && (
                            <span
                              className={`ml-1 text-xs ${
                                a.accuracyGain >= 0 ? "text-emerald-700" : "text-red-700"
                              }`}
                            >
                              ({a.accuracyGain >= 0 ? `+${a.accuracyGain}%` : `${a.accuracyGain}%`})
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                      {a.attendanceRate}%
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {a.priorityGapStrand && gapCol && gapRag ? (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold ${gapCol.bg} ${gapCol.text} ${gapCol.border}`}
                        >
                          {a.priorityGapStrand.strand} ({a.priorityGapStrand.score}% · {gapRag})
                        </span>
                      ) : (
                        <span className="text-slate-400">No check-in</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenProfileCard(activeGroup.id, a.pupil.id, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/60 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5 text-indigo-700" />
                        Profile &amp; Print
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
