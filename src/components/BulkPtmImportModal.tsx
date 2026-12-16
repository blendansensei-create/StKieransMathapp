import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { GLPtmBaseline, SupportGroup } from "../types";
import { GL_PTM_WINDOWS } from "../utils/analytics";

export interface BulkPtmUpdateItem {
  groupId: string;
  pupilId: string;
  pupilName: string;
  baseline: GLPtmBaseline;
}

interface BulkPtmImportModalProps {
  activeGroup: SupportGroup;
  allGroups: SupportGroup[];
  onApplyUpdates: (updates: BulkPtmUpdateItem[]) => void;
  onClose: () => void;
}

interface ParsedRow {
  rowNum: number;
  rawName: string;
  sas: number | null;
  stanine: number | null;
  weakStrands: string[];
  notes: string;
  matchedGroupId: string | null;
  matchedGroupName: string | null;
  matchedPupilId: string | null;
  matchedPupilName: string | null;
  error: string | null;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter === "\t") {
    return line.split("\t").map((cell) => cell.trim());
  }
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normaliseName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export default function BulkPtmImportModal({
  activeGroup,
  allGroups,
  onApplyUpdates,
  onClose,
}: BulkPtmImportModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState("");
  const [assessmentWindow, setAssessmentWindow] = useState<string>(
    GL_PTM_WINDOWS[0] ?? "Autumn 2026"
  );
  const [recordedDate, setRecordedDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [matchAllGroups, setMatchAllGroups] = useState<boolean>(true);
  const [fileError, setFileError] = useState<string | null>(null);

  const sampleText = useMemo(() => {
    const lines = ["Name,SAS,Stanine,Weak Strands,Notes"];
    activeGroup.pupils.slice(0, 4).forEach((p, idx) => {
      const sas = p.glPtmBaseline?.sas ?? 84 + idx * 4;
      const stanine = p.glPtmBaseline?.stanine ?? Math.min(9, Math.max(1, 2 + idx));
      const weak =
        p.glPtmBaseline?.weakStrands.join("; ") ||
        "Number & Place Value; Measures (Metric & Time)";
      lines.push(`${p.name},${sas},${stanine},"${weak}",GL PTM baseline import`);
    });
    return lines.join("\n");
  }, [activeGroup.pupils]);

  const parsedRows: ParsedRow[] = useMemo(() => {
    const cleanedLines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (cleanedLines.length === 0) return [];

    const firstLine = cleanedLines[0];
    const delimiter = firstLine.includes("\t") ? "\t" : ",";
    const firstCells = splitDelimitedLine(firstLine, delimiter).map((c) =>
      c.toLowerCase()
    );
    const hasHeader =
      firstCells.some((c) => c.includes("name") || c.includes("pupil")) &&
      firstCells.some((c) => c.includes("sas") || c.includes("stanine"));

    const dataLines = hasHeader ? cleanedLines.slice(1) : cleanedLines;
    const candidateGroups = matchAllGroups
      ? [activeGroup, ...allGroups.filter((g) => g.id !== activeGroup.id)]
      : [activeGroup];

    return dataLines.map((line, index) => {
      const cells = splitDelimitedLine(line, delimiter);
      const rawName = cells[0] ?? "";
      const sasRaw = cells[1] ?? "";
      const stanineRaw = cells[2] ?? "";
      const weakRaw = cells[3] ?? "";
      const notes = cells.slice(4).join(", ").trim();

      const sasVal = sasRaw !== "" ? Number(sasRaw) : NaN;
      const stanineVal = stanineRaw !== "" ? Number(stanineRaw) : NaN;

      const sas =
        Number.isFinite(sasVal) && sasVal >= 69 && sasVal <= 141
          ? Math.round(sasVal)
          : null;
      const stanine =
        Number.isFinite(stanineVal) && stanineVal >= 1 && stanineVal <= 9
          ? Math.round(stanineVal)
          : null;

      const weakStrands = weakRaw
        ? weakRaw
            .split(/[;|/]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const norm = normaliseName(rawName);
      let matchedGroupId: string | null = null;
      let matchedGroupName: string | null = null;
      let matchedPupilId: string | null = null;
      let matchedPupilName: string | null = null;

      if (norm) {
        outer: for (const grp of candidateGroups) {
          for (const pup of grp.pupils) {
            const pNorm = normaliseName(pup.name);
            if (pNorm === norm || pNorm.startsWith(norm) || norm.startsWith(pNorm)) {
              matchedGroupId = grp.id;
              matchedGroupName = grp.name;
              matchedPupilId = pup.id;
              matchedPupilName = pup.name;
              break outer;
            }
          }
        }
      }

      let error: string | null = null;
      if (!rawName) error = "Missing pupil name";
      else if (sas === null) error = "SAS must be 69–141";
      else if (stanine === null) error = "Stanine must be 1–9";
      else if (!matchedPupilId)
        error = matchAllGroups
          ? "No matching pupil found in any group"
          : `No matching pupil in ${activeGroup.name}`;

      return {
        rowNum: index + (hasHeader ? 2 : 1),
        rawName,
        sas,
        stanine,
        weakStrands,
        notes,
        matchedGroupId,
        matchedGroupName,
        matchedPupilId,
        matchedPupilName,
        error,
      };
    });
  }, [rawText, activeGroup, allGroups, matchAllGroups]);

  const validUpdates: BulkPtmUpdateItem[] = useMemo(
    () =>
      parsedRows
        .filter(
          (r) =>
            !r.error &&
            r.matchedGroupId &&
            r.matchedPupilId &&
            r.matchedPupilName &&
            r.sas !== null &&
            r.stanine !== null
        )
        .map((r) => ({
          groupId: r.matchedGroupId!,
          pupilId: r.matchedPupilId!,
          pupilName: r.matchedPupilName!,
          baseline: {
            assessmentWindow,
            sas: r.sas!,
            stanine: r.stanine!,
            weakStrands: r.weakStrands,
            notes: r.notes,
            recordedDate: recordedDate || new Date().toISOString().slice(0, 10),
          },
        })),
    [parsedRows, assessmentWindow, recordedDate]
  );

  function handleCsvFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      if (!content.trim()) {
        setFileError("The selected CSV file is empty.");
        return;
      }
      setRawText(content);
    };
    reader.onerror = () => {
      setFileError("Could not read that CSV file. Try copying and pasting rows instead.");
    };
    reader.readAsText(file);
  }

  function handleApply() {
    if (validUpdates.length === 0) return;
    onApplyUpdates(validUpdates);
    onClose();
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-ptm-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-950 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-800 text-emerald-100 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 id="bulk-ptm-title" className="font-display text-lg font-extrabold">
                Upload / Paste GL Assessment PTM Data
              </h3>
              <p className="text-xs text-emerald-200">
                Paste rows straight from Excel/Sheets or upload a CSV: Name, SAS, Stanine (1–9), Weak Strands
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-emerald-200 hover:bg-emerald-900 hover:text-white"
            aria-label="Close PTM import modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Metadata Row & Upload Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assessment Window
              </label>
              <select
                value={assessmentWindow}
                onChange={(e) => setAssessmentWindow(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
                Date Recorded
              </label>
              <input
                type="date"
                value={recordedDate}
                onChange={(e) => setRecordedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-950 text-xs font-bold hover:bg-emerald-100 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-700" />
                Upload CSV File
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.tsv,.txt,text/csv"
                onChange={handleCsvFileUpload}
                className="hidden"
              />
            </div>
          </div>

          {fileError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{fileError}</span>
            </div>
          )}

          {/* Paste Box */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <ClipboardPaste className="w-3.5 h-3.5 text-emerald-700" />
                Paste CSV or Excel Rows (columns: Name, SAS, Stanine, Weak Strands, Optional Notes)
              </label>
              <button
                type="button"
                onClick={() => setRawText(sampleText)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline"
              >
                Insert example rows for {activeGroup.name}
              </button>
            </div>
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Name,SAS,Stanine,Weak Strands\nCaoimhe,86,3,"Number & Place Value; UK Money & Change"\nOisín,91,4,"Measures (Metric & Time)"`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Separate multiple weak strands in one cell using semicolons (<code>;</code>) or slashes (<code>/</code>).
              </span>
              <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={matchAllGroups}
                  onChange={(e) => setMatchAllGroups(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                Match pupil names across all support groups
              </label>
            </div>
          </div>

          {/* Live Validation & Matching Preview */}
          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  Import Preview ({validUpdates.length} ready / {parsedRows.length} rows)
                </span>
                {validUpdates.length < parsedRows.length && (
                  <span className="text-amber-800 font-medium">
                    Rows with warnings will be skipped
                  </span>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[540px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2 px-3">Row</th>
                      <th className="py-2 px-3">Pupil Match</th>
                      <th className="py-2 px-3">SAS</th>
                      <th className="py-2 px-3">Stanine</th>
                      <th className="py-2 px-3">Weak Strands</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row) => (
                      <tr
                        key={row.rowNum}
                        className={row.error ? "bg-amber-50/50" : "bg-white"}
                      >
                        <td className="py-2 px-3 font-mono text-slate-400 tabular-nums">
                          {row.rowNum}
                        </td>
                        <td className="py-2 px-3">
                          <div className="font-semibold text-slate-900">
                            {row.matchedPupilName ?? (row.rawName || "—")}
                          </div>
                          {row.matchedGroupName && (
                            <div className="text-[11px] text-slate-500">
                              {row.matchedGroupName}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-3 font-mono font-bold tabular-nums text-slate-900">
                          {row.sas ?? "—"}
                        </td>
                        <td className="py-2 px-3 font-mono font-bold tabular-nums text-slate-900">
                          {row.stanine ?? "—"}
                        </td>
                        <td className="py-2 px-3 text-slate-700 max-w-[200px] truncate">
                          {row.weakStrands.length > 0
                            ? row.weakStrands.join(" · ")
                            : "None listed"}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {row.error ? (
                            <span className="inline-flex items-center gap-1 text-amber-900 font-semibold">
                              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                              {row.error}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Ready
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500">
            Updates feed directly into GL SAS charts, Term Reports, Pupil Snapshots &amp; AI lessons.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={validUpdates.length === 0}
              onClick={handleApply}
              className="px-4 py-2 rounded-lg bg-emerald-800 text-white text-sm font-bold hover:bg-emerald-900 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              Import {validUpdates.length > 0 ? `${validUpdates.length} ` : ""}PTM{" "}
              {validUpdates.length === 1 ? "Baseline" : "Baselines"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
