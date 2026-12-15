import React, { useMemo, useState } from "react";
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
import { Award, Printer, TrendingUp, Users } from "lucide-react";
import {
  GLPtmBaseline,
  NIStrand,
  PTMAssessmentRecord,
  SessionLogEntry,
  SupportGroup,
  YEAR_GROUP_META,
} from "../types";
import {
  computePupilAnalytics,
  formatShortDate,
  getAssessmentAccuracyPct,
  getPupilAssessments,
  getRagColour,
  getRagStatus,
  getSasBand,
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

  // Chart 1A: Dedicated GL Assessment PTM SAS Benchmark Comparison Bar Chart (Ref line at SAS 100)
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

  // Chart 1B: Dedicated 0–100% 12-Question Adaptive Check-In Accuracy Trend Line (Separate from SAS)
  const checkInPctTrendData = useMemo(() => {
    if (!activeGroup) return [];
    if (activePupil) {
      return getPupilAssessments(activePupil.id, assessments).map((rec) => ({
        label: `${rec.type} (${formatShortDate(rec.date)})`,
        accuracyPct: getAssessmentAccuracyPct(rec),
        detail: `${rec.correctCount}/${rec.totalQuestions}`,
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
  }, [activeGroup, activePupil, assessments, groupPupilAnalytics]);

  // Chart 2 Data: NI Curriculum Strands + Fluency vs Reasoning
  const strandBarData = useMemo(() => {
    const keys: Array<{ key: NIStrand | "Fluency" | "Reasoning"; short: string }> = [
      { key: "Number", short: "Number" },
      { key: "Measures", short: "Measures" },
      { key: "Shape & Space", short: "Shape & Space" },
      { key: "Handling Data", short: "Handling Data" },
      { key: "Fluency", short: "Fluency" },
      { key: "Reasoning", short: "Reasoning" },
    ];

    if (activePupilAnalytics?.latest) {
      const l = activePupilAnalytics.latest;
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
  }, [activePupilAnalytics, groupPupilAnalytics]);

  // Chart 3 Data: Effort & Understanding Trend (1-3)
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

  return (
    <div className="space-y-8">
      {/* Royal Indigo / Blue Workspace Header Banner & Group Filter */}
      <div className={`rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${theme.bannerClasses}`}>
        <div>
          <p className={`text-xs font-semibold mb-1 ${theme.bannerKicker}`}>
            GL Assessment PTM SAS Benchmark · 12-Question Check-In Trends &amp; CCEA Strand Gaps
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

      {/* Individual Pupil Snapshot + GL Assessment PTM Baseline Editor (when a child is selected) */}
      {activePupil && activePupilAnalytics && (
        <div className="space-y-5">
          <CurrentPupilSnapshotCard
            analytics={activePupilAnalytics}
            onRefreshSnapshot={onRefreshPupilSnapshot}
            refreshing={refreshingSnapshotPupilId === activePupil.id}
          />
          <GLPtmBaselineSection
            pupil={activePupil}
            groupId={activeGroup.id}
            onSaveBaseline={onSaveGlPtmBaseline}
          />
        </div>
      )}

      {/* Charts Grid Row 1: Dedicated GL PTM SAS Benchmark Chart (separate from) 0-100% Check-In Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1A: Formal GL Assessment PTM SAS Benchmark Comparison */}
        <div className="bg-white border border-indigo-200/80 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                1. GL Assessment PTM Baseline (SAS Benchmark)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Formal standardised Standard Age Score (SAS) · Dashed line = 100 National Average
              </p>
            </div>
            <Award className="w-5 h-5 text-indigo-700 shrink-0" />
          </div>

          <div className="h-64 w-full">
            {glSasBarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={glSasBarData} margin={{ top: 14, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#334155", fontWeight: 600 }} />
                  <YAxis domain={[65, 135]} tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip
                    formatter={(value, _name, item) => {
                      const payload = item?.payload as
                        | { stanine?: number; window?: string; bandLabel?: string }
                        | undefined;
                      return [
                        `SAS ${value ?? 0} · Stanine ${payload?.stanine ?? "—"} (${payload?.window ?? ""})`,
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

        {/* Chart 1B: 12-Question Adaptive Check-In Accuracy Trend (0-100%) */}
        <div className="bg-white border border-indigo-200/80 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                2. 12-Question Adaptive Check-In Trend (0–100%)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activePupil
                  ? `${activePupil.name} (${YEAR_GROUP_META[activePupil.yearGroup].ptmLevel})`
                  : `${activeGroup.name} Mean Accuracy %`}{" "}
                · Separate from formal GL SAS scale
              </p>
            </div>
            <TrendingUp className="w-5 h-5 text-indigo-700 shrink-0" />
          </div>

          <div className="h-64 w-full">
            {checkInPctTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={checkInPctTrendData} margin={{ top: 14, right: 16, left: -12, bottom: 4 }}>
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
                    stroke="#4338CA"
                    strokeWidth={3}
                    dot={{ r: 5, fill: "#4338CA" }}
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

      {/* Charts Row 2: CCEA Strand Mastery Bar Chart + Classroom Effort/Understanding Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                3. CCEA NI Curriculum Strand Mastery &amp; Process Gaps
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest check-in performance across all 4 NI Strands plus Fluency vs. Reasoning
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="text-emerald-800">● Secure (75%+)</span>
              <span className="text-amber-800">● Developing (50–74%)</span>
              <span className="text-red-800">■ Gap (&lt;50%)</span>
            </div>
          </div>

          <div className="h-64 w-full">
            {strandBarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={strandBarData} margin={{ top: 10, right: 16, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#334155", fontWeight: 600 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip
                    formatter={(value, _name, item) => [
                      `${value ?? 0}% (${(item?.payload as { rag?: string } | undefined)?.rag ?? ""})`,
                      "Mastery",
                    ]}
                  />
                  <ReferenceLine y={75} stroke="#059669" strokeDasharray="4 4" />
                  <ReferenceLine y={50} stroke="#DC2626" strokeDasharray="4 4" />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {strandBarData.map((entry) => (
                      <Cell key={entry.name} fill={entry.colour} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                Complete a PTM-style check-in to populate strand gap data.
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

        {/* Chart 4: Classroom Effort & Understanding Trend */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                4. Effort &amp; Understanding Trend (1–3)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Logged post-lesson teacher ratings alongside attendance
              </p>
            </div>
            <div className="text-right tabular-nums">
              <div className="font-mono text-lg font-bold text-slate-900">
                {displayAttendance}%
              </div>
              <div className="text-[11px] text-slate-500">Attendance</div>
            </div>
          </div>

          <div className="h-64 w-full">
            {effortTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={effortTrendData} margin={{ top: 12, right: 16, left: -16, bottom: 4 }}>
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
      </div>

      {/* Pupil Comparison Table with Print Pupil Profile Card Buttons */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Pupil Profile Directory — {activeGroup.name}
          </h2>
          <span className="text-xs text-slate-500">
            Click any pupil name to edit GL PTM Baseline &amp; view Snapshot, or open their A4 Profile Card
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
