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
import { Printer, TrendingUp, Users } from "lucide-react";
import {
  NIStrand,
  PTMAssessmentRecord,
  SessionLogEntry,
  SupportGroup,
  YEAR_GROUP_META,
} from "../types";
import {
  computePupilAnalytics,
  formatShortDate,
  getPupilAssessments,
  getRagColour,
  getRagStatus,
} from "../utils/analytics";

interface ProgressTabProps {
  groups: SupportGroup[];
  assessments: PTMAssessmentRecord[];
  sessionLogs: SessionLogEntry[];
  onOpenProfileCard: (groupId: string, pupilId: string, autoPrint?: boolean) => void;
}

export default function ProgressTab({
  groups,
  assessments,
  sessionLogs,
  onOpenProfileCard,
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

  // Chart 1 Data: PTM-Style Progress Over Time
  const ptmLineData = useMemo(() => {
    if (!activeGroup) return [];
    if (activePupil) {
      return getPupilAssessments(activePupil.id, assessments).map((rec) => ({
        label: `${rec.type} (${formatShortDate(rec.date)})`,
        scaledScore: rec.scaledScore,
      }));
    }
    // Group average by Baseline vs Latest Monthly
    const baselineScores: number[] = [];
    const latestScores: number[] = [];
    for (const a of groupPupilAnalytics) {
      if (a.baseline) baselineScores.push(a.baseline.scaledScore);
      if (a.latest && a.latest.id !== a.baseline?.id) {
        latestScores.push(a.latest.scaledScore);
      } else if (a.latest) {
        latestScores.push(a.latest.scaledScore);
      }
    }
    const pts: Array<{ label: string; scaledScore: number }> = [];
    if (baselineScores.length > 0) {
      pts.push({
        label: "Group Baseline",
        scaledScore: Math.round(
          baselineScores.reduce((s, v) => s + v, 0) / baselineScores.length
        ),
      });
    }
    if (latestScores.length > 0) {
      pts.push({
        label: "Latest Check-In",
        scaledScore: Math.round(
          latestScores.reduce((s, v) => s + v, 0) / latestScores.length
        ),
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

    // Group mean across latest assessments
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
          Add a support group and record PTM-style check-ins or lesson logs to inspect progress charts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & Group Filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-700 mb-1">
            NI Curriculum Strand Mastery · PTM Scaled Trajectory &amp; Classroom Engagement
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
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
              className={`px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors whitespace-nowrap ${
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

      {/* Group Overview vs Individual Pupil Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedPupilId("group")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
              selectedPupilId === "group"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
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
                  ? "bg-teal-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Pupil Profile Card ({activePupil.name})
          </button>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: PTM-Style Progress Over Time */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                1. PTM-Style Progress Over Time
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activePupil
                  ? `${activePupil.name} (${YEAR_GROUP_META[activePupil.yearGroup].ptmLevel})`
                  : `${activeGroup.name} Mean Scaled Score`}{" "}
                · Dashed line = 100 Age-Expected Benchmark
              </p>
            </div>
            <TrendingUp className="w-5 h-5 text-teal-700 shrink-0" />
          </div>

          <div className="h-64 w-full">
            {ptmLineData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ptmLineData} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis domain={[70, 125]} tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip />
                  <ReferenceLine
                    y={100}
                    stroke="#0F766E"
                    strokeDasharray="5 5"
                    label={{ value: "100 Expected", position: "insideTopRight", fontSize: 11, fill: "#0F766E" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="scaledScore"
                    name="PTM Scaled Score"
                    stroke="#0F766E"
                    strokeWidth={3}
                    dot={{ r: 5, fill: "#0F766E" }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No PTM-style assessments recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Chart 3: Classroom Effort & Understanding Trend */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                3. Classroom Effort &amp; Understanding Trend (1–3)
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

      {/* Chart 2: Full-Width NI Curriculum Strand Mastery & Gap Bar Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              2. NI Curriculum Strand Mastery &amp; Process Gap Chart
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest check-in performance across all 4 NI Strands plus Fluency vs. Reasoning
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <span className="text-emerald-800">● Secure (75%+)</span>
            <span className="text-amber-800">● Developing (50–74%)</span>
            <span className="text-red-800">■ Priority Gap (&lt;50%)</span>
          </div>
        </div>

        <div className="h-72 w-full">
          {strandBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={strandBarData} margin={{ top: 10, right: 20, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#334155", fontWeight: 600 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip
                  formatter={(value, _name, item) => [
                    `${value ?? 0}% (${(item?.payload as { rag?: string } | undefined)?.rag ?? ""})`,
                    "Mastery",
                  ]}
                />
                <ReferenceLine y={75} stroke="#059669" strokeDasharray="4 4" />
                <ReferenceLine y={50} stroke="#DC2626" strokeDasharray="4 4" />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={54}>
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

        {/* Explicit Text RAG Status Strip (No Hue-Only Signalling) */}
        {strandBarData.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2">
            {strandBarData.map((item) => {
              const c = getRagColour(item.rag);
              return (
                <div
                  key={item.name}
                  className={`p-3 rounded-lg border ${c.bg} ${c.border}`}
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

      {/* Pupil Comparison Table with Print Pupil Profile Card Buttons */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Pupil Profile Directory — {activeGroup.name}
          </h2>
          <span className="text-xs text-slate-500">
            Click any pupil to inspect or print their single-page A4 Profile Card
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Pupil</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-4 text-right">Baseline PTM</th>
                <th className="py-3 px-4 text-right">Latest PTM</th>
                <th className="py-3 px-4 text-right">Gain</th>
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
                return (
                  <tr key={a.pupil.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => setSelectedPupilId(a.pupil.id)}
                        className="font-bold text-slate-900 hover:text-teal-700 text-left"
                      >
                        {a.pupil.name}
                      </button>
                      <div className="text-xs text-slate-500">
                        {YEAR_GROUP_META[a.pupil.yearGroup].label} ·{" "}
                        {YEAR_GROUP_META[a.pupil.yearGroup].ptmLevel}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                      {a.attendanceRate}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {a.baseline ? a.baseline.scaledScore : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-teal-800">
                      {a.latest ? a.latest.scaledScore : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums">
                      {a.scoreGain !== null ? (
                        <span
                          className={
                            a.scoreGain >= 0 ? "text-emerald-700" : "text-red-700"
                          }
                        >
                          {a.scoreGain >= 0 ? `+${a.scoreGain}` : a.scoreGain}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5 text-teal-700" />
                        Print Pupil Profile Card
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
