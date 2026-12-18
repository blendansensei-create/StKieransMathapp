import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Delete,
  GraduationCap,
  Lock,
  ShieldCheck,
  Tablet,
  X,
} from "lucide-react";
import { DEFAULT_TEACHER_PIN, getTeacherPin, verifyTeacherPin } from "../utils/ipadCheckIn";
import SchoolBadge from "./SchoolBadge";

interface WelcomeGateProps {
  version: string;
  buildDate: string;
  onSelectPupilCheckIn: () => void;
  onUnlockTeacherHub: () => void;
}

export default function WelcomeGate({
  version,
  buildDate,
  onSelectPupilCheckIn,
  onUnlockTeacherHub,
}: WelcomeGateProps) {
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinDraft, setPinDraft] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  const isDefaultPin = getTeacherPin() === DEFAULT_TEACHER_PIN;

  function openTeacherPin() {
    setPinDraft("");
    setPinError(null);
    setShowPinModal(true);
  }

  function handlePinDigit(digit: string) {
    setPinError(null);
    setPinDraft((prev) => (prev.length < 6 ? prev + digit : prev));
  }

  function handlePinBackspace() {
    setPinError(null);
    setPinDraft((prev) => prev.slice(0, -1));
  }

  function handlePinSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!verifyTeacherPin(pinDraft)) {
      setPinError("Incorrect 6-digit Teacher PIN. Please try again.");
      setPinDraft("");
      return;
    }
    setShowPinModal(false);
    setPinDraft("");
    setPinError(null);
    onUnlockTeacherHub();
  }

  // Auto-submit once 6 digits are entered
  useEffect(() => {
    if (!showPinModal || pinDraft.length !== 6) return;
    if (verifyTeacherPin(pinDraft)) {
      setShowPinModal(false);
      setPinDraft("");
      setPinError(null);
      onUnlockTeacherHub();
    } else {
      setPinError("Incorrect 6-digit Teacher PIN. Please try again.");
      setPinDraft("");
    }
  }, [pinDraft, showPinModal, onUnlockTeacherHub]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F0F9FF] via-[#F8FAFC] to-[#FEFCE8]/60 text-slate-900 flex flex-col">
      {/* Subtle Top Accent Bar */}
      <div className="h-1.5 w-full bg-emerald-800" />

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-10 sm:py-14">
        <div className="max-w-4xl w-full space-y-10">
          {/* Branded St Kieran's Primary School Header */}
          <div className="text-center space-y-4">
            <div className="mx-auto w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white border-2 border-emerald-200 shadow-sm flex items-center justify-center p-1.5">
              <SchoolBadge className="w-full h-full" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs sm:text-sm font-semibold text-emerald-800">
                NI Numeracy Support Hub · CCEA Curriculum (P2–P7) ·{" "}
                <span className="font-mono tabular-nums">
                  {version} · {buildDate}
                </span>
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 text-balance">
                St Kieran&apos;s Primary School
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
                Choose who is using this device to open the right workspace.
              </p>
            </div>
          </div>

          {/* Two Large, Easy-to-Tap Gate Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Card 1: Pupil Check-In */}
            <button
              type="button"
              onClick={onSelectPupilCheckIn}
              className="group text-left bg-[#FFFBEB] border-2 border-amber-300 hover:border-teal-500 rounded-3xl p-7 sm:p-9 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-6 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/30 active:scale-[0.99]"
            >
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#14B8A6] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <Tablet className="w-7 h-7" />
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#0F766E]">
                    Classroom iPad Station · No Teacher Tabs
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
                    Pupil Check-In
                  </h2>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    Enter your Pupil Join Code from the whiteboard (for example{" "}
                    <span className="font-mono font-bold text-slate-900">
                      ERIN-L-P5B
                    </span>
                    ) and complete your 12 visual maths puzzles.
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center justify-between w-full px-5 py-3.5 rounded-2xl bg-emerald-600 group-hover:bg-emerald-700 text-white font-display font-bold text-base sm:text-lg transition-colors">
                <span>Start Pupil Check-In</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            {/* Card 2: Teacher Hub (6-Digit PIN Protected) */}
            <button
              type="button"
              onClick={openTeacherPin}
              className="group text-left bg-white border-2 border-slate-200 hover:border-emerald-700 rounded-3xl p-7 sm:p-9 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-6 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30 active:scale-[0.99]"
            >
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-800 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <GraduationCap className="w-7 h-7" />
                </div>

                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
                    <Lock className="w-3.5 h-3.5 text-emerald-800" />
                    <span>Protected by 6-Digit Teacher PIN</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950">
                    Teacher Hub
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Unlock the Weekly Planner, Classroom Projector, Group Check-In Launcher,
                    Progress Charts, Teacher Log, and Printable Term Reports.
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center justify-between w-full px-5 py-3.5 rounded-2xl bg-slate-900 group-hover:bg-emerald-900 text-white font-display font-bold text-base sm:text-lg transition-colors">
                <span>Unlock Teacher Hub</span>
                <Lock className="w-5 h-5" />
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="py-4 px-6 text-center text-xs text-slate-500">
        St Kieran&apos;s Primary School · All pupil records remain private in local browser storage
      </footer>

      {/* ================================================================= */}
      {/* 6-DIGIT TEACHER PIN UNLOCK MODAL                                  */}
      {/* ================================================================= */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-5 shadow-xl text-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  Unlock Teacher Hub
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close Teacher PIN modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Enter your 6-digit Teacher PIN to access pupil records, lesson plans, and progress charts.
              {isDefaultPin && (
                <span className="font-semibold text-slate-800">
                  {" "}
                  (Default PIN: {DEFAULT_TEACHER_PIN})
                </span>
              )}
            </p>

            <form onSubmit={handlePinSubmit} className="space-y-4">
              {/* 6-dot PIN display */}
              <div className="flex items-center justify-center gap-2 py-1">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className={`w-10 h-11 rounded-xl border-2 flex items-center justify-center font-mono text-xl font-extrabold transition-colors ${
                      pinDraft.length > idx
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-slate-300 bg-slate-50 text-slate-300"
                    }`}
                  >
                    {pinDraft.length > idx ? "•" : ""}
                  </div>
                ))}
              </div>

              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={pinDraft}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setPinError(null);
                  setPinDraft(digits);
                }}
                placeholder="Type 6-digit PIN"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-center font-mono text-base tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                aria-label="6-digit Teacher PIN"
              />

              {pinError && (
                <p className="text-xs font-bold text-red-600 text-center">{pinError}</p>
              )}

              {/* Touch-Friendly Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handlePinDigit(d)}
                    className="py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono text-lg font-extrabold text-slate-900 active:scale-95"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setPinDraft("");
                    setPinError(null);
                  }}
                  className="py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => handlePinDigit("0")}
                  className="py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-mono text-lg font-extrabold text-slate-900 active:scale-95"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handlePinBackspace}
                  className="py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-700"
                  aria-label="Backspace"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
