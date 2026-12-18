import React from "react";
import { CalendarClock, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { YEAR_GROUP_META } from "../types";
import {
  PupilAnalytics,
  buildFallbackPupilSnapshot,
  formatUKDate,
} from "../utils/analytics";

interface CurrentPupilSnapshotCardProps {
  analytics: PupilAnalytics;
  onRefreshSnapshot: (groupId: string, pupilId: string) => Promise<void>;
  refreshing: boolean;
  compact?: boolean;
  latestCheckInLabel?: string;
}

export default function CurrentPupilSnapshotCard({
  analytics,
  onRefreshSnapshot,
  refreshing,
  compact = false,
  latestCheckInLabel,
}: CurrentPupilSnapshotCardProps) {
  const { pupil, group, latest } = analytics;
  const snapshot = pupil.currentSnapshot ?? buildFallbackPupilSnapshot(analytics);
  const yearMeta = YEAR_GROUP_META[pupil.yearGroup];

  const reflectedDate =
    snapshot.syncedCheckInDate ??
    latest?.date ??
    (snapshot.updatedAt ? snapshot.updatedAt.slice(0, 10) : undefined);

  const reflectedLabel =
    snapshot.syncedCheckInLabel ??
    latestCheckInLabel ??
    (reflectedDate ? formatUKDate(reflectedDate) : "Baseline profile");

  const isOutOfDate = Boolean(
    latest &&
      snapshot.syncedCheckInDate &&
      latest.date > snapshot.syncedCheckInDate
  );

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-teal-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Current Pupil Summary · {pupil.name} ({yearMeta.label} / {yearMeta.ptmLevel})
              </span>
            </div>

            {/* Timestamp Pill showing which check-in date this narrative reflects */}
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                isOutOfDate
                  ? "bg-amber-50 text-amber-900 border-amber-300"
                  : "bg-teal-50 text-teal-900 border-teal-200"
              }`}
            >
              <CalendarClock className="w-3 h-3 shrink-0" />
              <span>
                {reflectedDate
                  ? `Reflects check-in: ${reflectedLabel} (${formatUKDate(reflectedDate)})`
                  : "Reflects current baseline"}
              </span>
            </span>
          </div>

          <p className="text-[11px] text-slate-500">
            Synthesises formal GL PTM baseline, 12-question adaptive check-ins &amp; daily session logs ·{" "}
            {snapshot.generatedByAI ? "Refreshed by Gemini" : "Synced auto-summary"}
            {isOutOfDate && (
              <span className="text-amber-700 font-semibold">
                {" "}
                · Newer check-in recorded — click Refresh Summary
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => onRefreshSnapshot(group.id, pupil.id)}
          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
        >
          {refreshing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-700" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5 text-teal-700" />
          )}
          {refreshing ? "Refreshing..." : "Refresh Summary"}
        </button>
      </div>

      <p className="text-sm text-slate-800 leading-relaxed">{snapshot.narrative}</p>

      <div
        className={`grid grid-cols-1 ${
          compact ? "md:grid-cols-3" : "sm:grid-cols-3"
        } gap-3 text-xs`}
      >
        <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200">
          <div className="font-bold text-emerald-900 mb-1">Current Strength</div>
          <p className="text-emerald-950 leading-relaxed">{snapshot.currentStrength}</p>
        </div>
        <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200">
          <div className="font-bold text-amber-900 mb-1">Key Sticking Point</div>
          <p className="text-amber-950 leading-relaxed">{snapshot.keyStickingPoint}</p>
        </div>
        <div className="p-3 rounded-lg bg-teal-50/70 border border-teal-200">
          <div className="font-bold text-teal-900 mb-1">Next Session Focus</div>
          <p className="text-teal-950 leading-relaxed">{snapshot.nextSessionFocus}</p>
        </div>
      </div>
    </section>
  );
}
