import { TabId } from "../types";

export interface TabTheme {
  id: TabId;
  name: string;
  /** Active pill classes in the main workspace navigation bar */
  navActivePill: string;
  /** Hover classes for inactive pills in the main workspace navigation bar */
  navHover: string;
  /** Thin accent bar along the top edge of the workspace */
  topStripeBg: string;
  /** Workspace top header banner styling */
  bannerClasses: string;
  bannerKicker: string;
  bannerTitle: string;
  bannerSubtitle: string;
  /** Primary action button */
  primaryBtn: string;
  /** Soft tinted accent surface */
  softSurface: string;
  /** Accent text color */
  accentText: string;
  /** Accent ring for inputs */
  focusRing: string;
}

export const TAB_THEMES: Record<TabId, TabTheme> = {
  planner: {
    id: "planner",
    name: "Deep Emerald",
    navActivePill:
      "bg-emerald-800 text-white border border-emerald-900 shadow-md",
    navHover: "hover:bg-emerald-50 hover:text-emerald-950 hover:border-emerald-300",
    topStripeBg: "bg-emerald-700",
    bannerClasses:
      "bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-700 text-white border border-emerald-900",
    bannerKicker: "text-emerald-200",
    bannerTitle: "text-white",
    bannerSubtitle: "text-emerald-100",
    primaryBtn: "bg-emerald-700 text-white hover:bg-emerald-800",
    softSurface: "bg-emerald-50 border-emerald-200 text-emerald-950",
    accentText: "text-emerald-800",
    focusRing: "focus:ring-emerald-600",
  },
  assessment: {
    id: "assessment",
    name: "Warm Amber / Ochre",
    navActivePill:
      "bg-amber-600 text-white border border-amber-700 shadow-md",
    navHover: "hover:bg-amber-50 hover:text-amber-950 hover:border-amber-300",
    topStripeBg: "bg-amber-600",
    bannerClasses:
      "bg-gradient-to-r from-amber-800 via-amber-700 to-amber-600 text-white border border-amber-800",
    bannerKicker: "text-amber-100",
    bannerTitle: "text-white",
    bannerSubtitle: "text-amber-50",
    primaryBtn: "bg-amber-600 text-white hover:bg-amber-700",
    softSurface: "bg-amber-50 border-amber-200 text-amber-950",
    accentText: "text-amber-800",
    focusRing: "focus:ring-amber-600",
  },
  progress: {
    id: "progress",
    name: "Royal Indigo / Blue",
    navActivePill:
      "bg-indigo-700 text-white border border-indigo-800 shadow-md",
    navHover: "hover:bg-indigo-50 hover:text-indigo-950 hover:border-indigo-300",
    topStripeBg: "bg-indigo-700",
    bannerClasses:
      "bg-gradient-to-r from-indigo-900 via-indigo-800 to-blue-700 text-white border border-indigo-900",
    bannerKicker: "text-indigo-200",
    bannerTitle: "text-white",
    bannerSubtitle: "text-indigo-100",
    primaryBtn: "bg-indigo-700 text-white hover:bg-indigo-800",
    softSurface: "bg-indigo-50 border-indigo-200 text-indigo-950",
    accentText: "text-indigo-700",
    focusRing: "focus:ring-indigo-600",
  },
  projector: {
    id: "projector",
    name: "Deep Slate & Teal",
    navActivePill:
      "bg-slate-900 text-teal-300 border border-slate-950 ring-1 ring-teal-400/50 shadow-md",
    navHover: "hover:bg-slate-100 hover:text-slate-950 hover:border-slate-300",
    topStripeBg: "bg-slate-900",
    bannerClasses:
      "bg-slate-900 text-white border-2 border-slate-800",
    bannerKicker: "text-teal-300",
    bannerTitle: "text-white",
    bannerSubtitle: "text-slate-300",
    primaryBtn: "bg-teal-500 text-slate-950 hover:bg-teal-400",
    softSurface: "bg-slate-900 border-teal-500/50 text-white",
    accentText: "text-teal-700",
    focusRing: "focus:ring-teal-500",
  },
  log: {
    id: "log",
    name: "Warm Terracotta / Coral",
    navActivePill:
      "bg-[#C2410C] text-white border border-[#9A3412] shadow-md",
    navHover: "hover:bg-orange-50 hover:text-orange-950 hover:border-orange-300",
    topStripeBg: "bg-[#C2410C]",
    bannerClasses:
      "bg-gradient-to-r from-[#9A3412] via-[#C2410C] to-[#E11D48] text-white border border-orange-900",
    bannerKicker: "text-orange-100",
    bannerTitle: "text-white",
    bannerSubtitle: "text-orange-50",
    primaryBtn: "bg-[#C2410C] text-white hover:bg-[#9A3412]",
    softSurface: "bg-orange-50 border-orange-200 text-orange-950",
    accentText: "text-[#C2410C]",
    focusRing: "focus:ring-orange-600",
  },
  report: {
    id: "report",
    name: "Crisp Plum / Navy",
    navActivePill:
      "bg-[#581C87] text-white border border-[#3B0764] shadow-md",
    navHover: "hover:bg-purple-50 hover:text-purple-950 hover:border-purple-300",
    topStripeBg: "bg-[#581C87]",
    bannerClasses:
      "bg-gradient-to-r from-[#1E1B4B] via-[#3B0764] to-[#6B21A8] text-white border border-purple-950",
    bannerKicker: "text-purple-200",
    bannerTitle: "text-white",
    bannerSubtitle: "text-purple-100",
    primaryBtn: "bg-[#581C87] text-white hover:bg-[#3B0764]",
    softSurface: "bg-purple-50 border-purple-200 text-purple-950",
    accentText: "text-[#581C87]",
    focusRing: "focus:ring-purple-700",
  },
};
