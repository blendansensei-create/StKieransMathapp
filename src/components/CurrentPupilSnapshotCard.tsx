import React from "react";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { YEAR_GROUP_META } from "../types";
import { PupilAnalytics, buildFallbackPupilSnapshot } from "../utils/analytics";

interface CurrentPupilSnapshotCardProps {
  analytics: PupilAnalytics;
  onRefreshSnapshot: (groupId: string, pupilId: string) => Promise<void>;
  refreshing: boolean;
  compact?: boolean;
}

export default function CurrentPupilSnapshotCard({
  analytics,
  onRefreshSnapshot,
  refreshing,
  compact = false,
}: CurrentPupilSnapshotCardProps) {
  const { pupil, group } = analytics;
  const snapshot = pupil.currentSnapshot ?? buildFallbackPupilSnapshot(analytics);
  const yearMeta = YEAR_GROUP_META[pupil.yearGroup];

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-800">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Current Pupil Snapshot · {pupil.name} ({yearMeta.label} / {yearMeta.ptmLevel})
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Synthesises GL PTM baseline, 12-question check-ins &amp; teacher logs ·{" "}
            {snapshot.generatedByAI ? "Refreshed by Gemini" : "Auto-summary"}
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
          {refreshing ? "Refreshing..." : "Refresh Snapshot"}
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
