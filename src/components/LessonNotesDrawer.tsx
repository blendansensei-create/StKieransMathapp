import React, { useEffect, useState } from "react";
import {
  BookOpen,
  ClipboardList,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Play,
  ShieldCheck,
  Target,
  Users,
  X,
} from "lucide-react";
import { LessonPlan, WEEKDAY_FULL_LABELS, Weekday } from "../types";
import { formatMathUnits } from "../utils/questionEnhancer";

interface LessonNotesDrawerProps {
  open: boolean;
  onClose: () => void;
  groupName: string;
  day: Weekday;
  sessionNumber: number;
  totalSessions: number;
  lesson: LessonPlan;
  onLaunchWarmUp?: () => void;
  onLaunchHandsOn?: () => void;
  onLaunchShowMe?: () => void;
}

export default function LessonNotesDrawer({
  open,
  onClose,
  groupName,
  day,
  sessionNumber,
  totalSessions,
  lesson,
  onLaunchWarmUp,
  onLaunchHandsOn,
  onLaunchShowMe,
}: LessonNotesDrawerProps) {
  // Teacher-only sensitive notes (Focus Reminder & Pupil Differentiation) can be toggled off-screen quickly
  const [showTeacherNotes, setShowTeacherNotes] = useState<boolean>(true);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Lesson Notes and Planner Details"
    >
      {/* Subtle Backdrop */}
      <button
        type="button"
        aria-label="Close Lesson Notes"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] transition-opacity"
      />

      {/* Slide-Over Drawer Panel */}
      <aside className="relative z-10 w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden text-[#1E293B]">
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-[#FFFBEB] border-b border-amber-200/90 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#0F766E]">
              <span>
                {day} · Session {sessionNumber} of {totalSessions}
              </span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span>{groupName}</span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span>{lesson.targetStrand}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1E293B] leading-snug">
              {formatMathUnits(lesson.title)}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl bg-white border border-amber-200 text-slate-600 hover:text-[#1E293B] hover:bg-amber-50 transition-colors shrink-0"
            aria-label="Close Lesson Notes drawer"
            title="Close Lesson Notes"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Hide / Show Teacher Notes Privacy Bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              {showTeacherNotes
                ? "Teacher focus & pupil notes are visible"
                : "Sensitive pupil notes are hidden for projection"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowTeacherNotes((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 ${
              showTeacherNotes
                ? "bg-white border-slate-300 text-[#1E293B] hover:bg-slate-100"
                : "bg-[#1E293B] border-[#1E293B] text-white hover:bg-slate-800"
            }`}
          >
            {showTeacherNotes ? (
              <>
                <EyeOff className="w-4 h-4 text-amber-600" />
                Hide Teacher Notes
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 text-teal-300" />
                Show Teacher Notes
              </>
            )}
          </button>
        </div>

        {/* Scrollable Lesson Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* CCEA NI Curriculum Objective */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#0F766E]">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" />
                CCEA NI Curriculum Objective
              </span>
              <span className="text-slate-500 font-semibold">
                {WEEKDAY_FULL_LABELS[day]} · {lesson.status}
              </span>
            </div>
            <p className="text-sm text-[#1E293B] leading-relaxed bg-[#FEF9E7] border border-amber-200/80 rounded-2xl p-4">
              {formatMathUnits(lesson.niObjective)}
            </p>
          </section>

          {/* 3-Part Practical Session Structure (with Direct Launch Buttons) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-700 inline-flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-teal-700" />
                3-Part Practical Session Structure
              </h3>
              <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                25 mins total
              </span>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden bg-white">
              {/* 01. Warm-Up Retrieval */}
              <div className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#B45309]">
                      01. Warm-Up Retrieval
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                      5 mins
                    </span>
                  </div>
                  {onLaunchWarmUp && (
                    <button
                      type="button"
                      onClick={onLaunchWarmUp}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F59E0B] text-white text-xs font-extrabold hover:bg-[#D97706] shadow-xs transition-colors whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Launch Warm-Up
                    </button>
                  )}
                </div>
                <p className="text-sm text-[#1E293B] leading-relaxed">
                  {formatMathUnits(lesson.warmUp)}
                </p>
              </div>

              {/* 02. Hands-On Concrete Activity */}
              <div className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#0F766E]">
                      02. Hands-On Concrete Activity
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                      15 mins
                    </span>
                  </div>
                  {onLaunchHandsOn && (
                    <button
                      type="button"
                      onClick={onLaunchHandsOn}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#14B8A6] text-white text-xs font-extrabold hover:bg-[#0D9488] shadow-xs transition-colors whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Pre-Load Visual
                    </button>
                  )}
                </div>
                <p className="text-sm text-[#1E293B] leading-relaxed">
                  {formatMathUnits(lesson.handsOnActivity)}
                </p>
              </div>

              {/* 03. Whiteboard Show-Me Check */}
              <div className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#C2410C]">
                      03. Whiteboard Show-Me Check
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                      5 mins
                    </span>
                  </div>
                  {onLaunchShowMe && (
                    <button
                      type="button"
                      onClick={onLaunchShowMe}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F97316] text-white text-xs font-extrabold hover:bg-[#EA580C] shadow-xs transition-colors whitespace-nowrap"
                    >
                      <Target className="w-3.5 h-3.5" />
                      Launch Check
                    </button>
                  )}
                </div>
                <p className="text-sm text-[#1E293B] leading-relaxed">
                  {formatMathUnits(lesson.showMeCheck)}
                </p>
              </div>
            </div>
          </section>

          {/* Teacher-Only Section: Focus Reminder & Pupil Differentiation Notes */}
          {showTeacherNotes ? (
            <div className="space-y-5 pt-1 border-t border-slate-200">
              {/* Focus Reminder */}
              <section className="space-y-2 pt-3">
                <h3 className="text-xs font-extrabold text-[#B45309]">
                  Focus Reminder &amp; Adaptation Note
                </h3>
                <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2 text-sm text-[#1E293B]">
                  <p className="leading-relaxed">{lesson.focusReminder}</p>
                  {lesson.statusReason && (
                    <p className="text-xs text-slate-600 pt-1.5 border-t border-amber-200/80 leading-relaxed">
                      <span className="font-bold text-slate-800">Pacing note: </span>
                      {lesson.statusReason}
                    </p>
                  )}
                </div>
              </section>

              {/* Individual Pupil Differentiation Notes */}
              {lesson.pupilDifferentiation &&
                lesson.pupilDifferentiation.length > 0 && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-teal-700" />
                        Individual Pupil Differentiation
                      </h3>
                      <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                        {lesson.pupilDifferentiation.length} pupils
                      </span>
                    </div>

                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50">
                      {lesson.pupilDifferentiation.map((diff) => (
                        <div key={diff.pupilName} className="p-3.5 space-y-1 bg-white">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-display text-sm font-extrabold text-[#1E293B]">
                              {diff.pupilName}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#0F766E]">
                              {diff.targetNumbers}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {diff.scaffold}
                          </p>
                          <div className="text-xs text-slate-500">
                            <span className="font-semibold text-slate-700">
                              Desk tool:{" "}
                            </span>
                            {diff.manipulative}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
            </div>
          ) : (
            <section className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2.5">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-200/80 text-slate-700">
                <Lock className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-[#1E293B]">
                Teacher &amp; Pupil Notes Hidden
              </div>
              <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                Focus reminders and individual pupil differentiation scaffolds are safely tucked away while projecting to the class.
              </p>
              <button
                type="button"
                onClick={() => setShowTeacherNotes(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-[#1E293B] hover:bg-slate-100 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                Show Teacher Notes
              </button>
            </section>
          )}

          {/* Desk Resources */}
          {lesson.resourcesNeeded && lesson.resourcesNeeded.length > 0 && (
            <section className="pt-3 border-t border-slate-200 text-xs text-slate-600 leading-relaxed">
              <span className="font-extrabold text-[#1E293B]">Desk resources: </span>
              {lesson.resourcesNeeded.join(" · ")}
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
