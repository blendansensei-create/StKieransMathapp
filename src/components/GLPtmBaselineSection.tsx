import React, { useEffect, useState } from "react";
import { Award, Check, Edit3, Save, X } from "lucide-react";
import { GLPtmBaseline, Pupil, YEAR_GROUP_META } from "../types";
import {
  CCEA_PRIORITY_STRANDS,
  GL_PTM_WINDOWS,
  formatUKDate,
  getSasBand,
  getStanineBand,
} from "../utils/analytics";

interface GLPtmBaselineSectionProps {
  pupil: Pupil;
  groupId: string;
  onSaveBaseline: (groupId: string, pupilId: string, baseline: GLPtmBaseline) => void;
  compact?: boolean;
  initialEditing?: boolean;
  onDone?: () => void;
}

export default function GLPtmBaselineSection({
  pupil,
  groupId,
  onSaveBaseline,
  compact = false,
  initialEditing = false,
  onDone,
}: GLPtmBaselineSectionProps) {
  const existing = pupil.glPtmBaseline;
  const [editing, setEditing] = useState(initialEditing || !existing);
  const [assessmentWindow, setAssessmentWindow] = useState(
    existing?.assessmentWindow ?? "Autumn 2026"
  );
  const [sas, setSas] = useState(String(existing?.sas ?? 88));
  const [stanine, setStanine] = useState(String(existing?.stanine ?? 3));
  const [weakStrands, setWeakStrands] = useState<string[]>(existing?.weakStrands ?? []);
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [recordedDate, setRecordedDate] = useState(
    existing?.recordedDate ?? new Date().toISOString().slice(0, 10)
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const b = pupil.glPtmBaseline;
    setEditing(initialEditing || !b);
    setAssessmentWindow(b?.assessmentWindow ?? "Autumn 2026");
    setSas(String(b?.sas ?? 88));
    setStanine(String(b?.stanine ?? 3));
    setWeakStrands(b?.weakStrands ?? []);
    setNotes(b?.notes ?? "");
    setRecordedDate(b?.recordedDate ?? new Date().toISOString().slice(0, 10));
    setError(null);
  }, [pupil.id, pupil.glPtmBaseline, initialEditing]);

  function toggleStrand(strand: string) {
    setWeakStrands((prev) =>
      prev.includes(strand) ? prev.filter((s) => s !== strand) : [...prev, strand]
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const sasNum = Number(sas);
    const stanineNum = Number(stanine);
    if (!Number.isFinite(sasNum) || sasNum < 69 || sasNum > 141) {
      setError("Standard Age Score (SAS) must be between 69 and 141.");
      return;
    }
    if (!Number.isFinite(stanineNum) || stanineNum < 1 || stanineNum > 9) {
      setError("Stanine must be a whole number from 1 to 9.");
      return;
    }

    onSaveBaseline(groupId, pupil.id, {
      assessmentWindow: assessmentWindow.trim() || "Autumn 2026",
      sas: Math.round(sasNum),
      stanine: Math.round(stanineNum),
      weakStrands,
      notes: notes.trim(),
      recordedDate: recordedDate || new Date().toISOString().slice(0, 10),
    });
    setEditing(false);
    setError(null);
    onDone?.();
  }

  const band = existing ? getSasBand(existing.sas) : null;
  const yearMeta = YEAR_GROUP_META[pupil.yearGroup];

  return (
    <section className="bg-white border border-indigo-200 rounded-xl overflow-hidden shadow-xs">
      {/* Cool Slate / Indigo Accent Header */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-slate-800 to-indigo-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Award className="w-5 h-5 text-indigo-200 shrink-0" />
          <div>
            <div className="text-[11px] font-extrabold tracking-wider text-indigo-200">
              ANNUAL FORMAL TEST — GL Assessment PTM
            </div>
            <h3 className="text-sm font-bold text-white">
              {pupil.name} · {yearMeta.ptmLevel} Standardised Baseline (SAS 100 = National Average)
            </h3>
          </div>
        </div>

        {existing && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-400/50 bg-white/10 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit PTM Baseline
          </button>
        )}
      </div>

      <div className="p-5 space-y-4">
        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assessment Window
                </label>
                <select
                  value={assessmentWindow}
                  onChange={(e) => setAssessmentWindow(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  {GL_PTM_WINDOWS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Standard Age Score (SAS)
                </label>
                <input
                  type="number"
                  min={69}
                  max={141}
                  value={sas}
                  onChange={(e) => setSas(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Stanine (1–9)
                </label>
                <select
                  value={stanine}
                  onChange={(e) => setStanine(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((st) => (
                    <option key={st} value={st}>
                      Stanine {st} ({getStanineBand(st).split(" ")[0]})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Date Recorded
                </label>
                <input
                  type="date"
                  value={recordedDate}
                  onChange={(e) => setRecordedDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Priority Weak CCEA Strands (Select all identified on GL PTM report)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CCEA_PRIORITY_STRANDS.map((strand) => {
                  const selected = weakStrands.includes(strand);
                  return (
                    <button
                      key={strand}
                      type="button"
                      onClick={() => toggleStrand(strand)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        selected
                          ? "bg-indigo-900 text-white border-indigo-900"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {selected && <Check className="w-3 h-3 shrink-0" />}
                      {strand}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Diagnostic Notes from GL PTM Report
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Confident on fluency items; missed unmarked metric jug divisions and bridging through 10..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              {(existing || onDone) && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    onDone?.();
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-800 text-white text-xs font-semibold hover:bg-indigo-900"
              >
                <Save className="w-3.5 h-3.5" />
                Save GL PTM Baseline
              </button>
            </div>
          </form>
        ) : existing && band ? (
          <div className="space-y-3">
            <div className={`grid grid-cols-2 ${compact ? "sm:grid-cols-3" : "sm:grid-cols-4"} gap-3`}>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-semibold text-slate-500">Window</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {existing.assessmentWindow}
                </div>
                <div className="text-[11px] text-slate-500">
                  {formatUKDate(existing.recordedDate)}
                </div>
              </div>

              <div className={`p-3 rounded-lg border ${band.bg} ${band.border}`}>
                <div className="text-[11px] font-semibold text-slate-600">
                  Standard Age Score
                </div>
                <div className="font-mono text-2xl font-extrabold text-slate-950 tabular-nums mt-0.5">
                  {existing.sas}
                </div>
                <div className={`text-[11px] font-semibold ${band.text}`}>
                  {band.label}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-semibold text-slate-500">Stanine</div>
                <div className="font-mono text-2xl font-extrabold text-slate-950 tabular-nums mt-0.5">
                  {existing.stanine} <span className="text-xs font-normal text-slate-500">/ 9</span>
                </div>
                <div className="text-[11px] text-slate-600">
                  {getStanineBand(existing.stanine)}
                </div>
              </div>

              {!compact && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-500">
                    vs. 100 Benchmark
                  </div>
                  <div
                    className={`font-mono text-2xl font-extrabold tabular-nums mt-0.5 ${
                      existing.sas >= 100 ? "text-emerald-700" : "text-amber-800"
                    }`}
                  >
                    {existing.sas >= 100 ? `+${existing.sas - 100}` : existing.sas - 100}
                  </div>
                  <div className="text-[11px] text-slate-500">SAS points from 100</div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-indigo-50/40 border border-indigo-100">
                <div className="font-bold text-slate-800 mb-1">
                  Priority Weak CCEA Strands
                </div>
                <p className="text-slate-800 leading-relaxed">
                  {existing.weakStrands.length > 0
                    ? existing.weakStrands.join(" · ")
                    : "None tagged yet"}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-indigo-50/40 border border-indigo-100">
                <div className="font-bold text-slate-800 mb-1">
                  GL Assessment Diagnostic Notes
                </div>
                <p className="text-slate-800 leading-relaxed">
                  {existing.notes || "No diagnostic notes recorded."}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
