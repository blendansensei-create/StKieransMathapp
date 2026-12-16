import React from "react";
import { CheckCircle2, Compass, Sparkles, X } from "lucide-react";
import { RELEASE_NOTES } from "../data/releaseNotes";
import SchoolBadge from "./SchoolBadge";

interface WhatsNewModalProps {
  currentVersion: string;
  buildDate: string;
  onClose: () => void;
}

export default function WhatsNewModal({
  currentVersion,
  buildDate,
  onClose,
}: WhatsNewModalProps) {
  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl my-auto">
        {/* Modal Header */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="rounded-full bg-white p-0.5 shrink-0">
              <SchoolBadge className="w-10 h-10" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300 font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>St Kieran&apos;s Primary School · NI Numeracy Support Hub</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {currentVersion} ({buildDate})
                </span>
              </div>
              <h2
                id="whats-new-modal-title"
                className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-0.5"
              >
                Update Guide &amp; Release Notes
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors shrink-0"
            aria-label="Close Update Guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Plain-Language Release History */}
        <div className="p-6 overflow-y-auto space-y-6 bg-[#F8FAFC]">
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Every update below explains <strong>what changed</strong> in plain language and{" "}
            <strong>exact instructions on where to find it</strong>. You can re-open this guide anytime by clicking the{" "}
            <span className="font-mono font-semibold text-slate-800">
              {currentVersion} · What&apos;s New
            </span>{" "}
            button in the top header.
          </p>

          <div className="space-y-5">
            {RELEASE_NOTES.map((release) => {
              const isCurrent = release.version === currentVersion;
              return (
                <section
                  key={release.version}
                  className={`rounded-xl border bg-white overflow-hidden ${
                    isCurrent ? "border-emerald-300" : "border-slate-200"
                  }`}
                >
                  <div
                    className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                      isCurrent
                        ? "bg-emerald-50/80 border-emerald-200"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`font-mono text-sm font-extrabold px-2.5 py-0.5 rounded-md tabular-nums ${
                          isCurrent
                            ? "bg-emerald-800 text-white"
                            : "bg-slate-200 text-slate-800"
                        }`}
                      >
                        {release.version}
                      </span>
                      <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                        {release.headline}
                      </h3>
                    </div>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Installed build
                      </span>
                    )}
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {release.items.map((item, idx) => (
                      <li key={idx} className="px-5 py-3.5 space-y-1.5 text-sm">
                        <p className="text-slate-800 leading-relaxed">
                          <span className="font-bold text-slate-950">What changed: </span>
                          {item.whatChanged}
                        </p>
                        <p className="text-xs sm:text-sm text-teal-900 bg-teal-50/70 border border-teal-200/80 rounded-lg px-3 py-2 flex items-start gap-2 leading-snug">
                          <Compass className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                          <span>
                            <strong className="font-bold text-teal-950">Where to find it: </strong>
                            {item.whereToFind}
                          </span>
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500">
            All saved pupil records in localStorage are preserved automatically across updates.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-emerald-800 text-white text-sm font-bold hover:bg-emerald-900 transition-colors whitespace-nowrap"
          >
            Got it — Back to Hub
          </button>
        </div>
      </div>
    </div>
  );
}
