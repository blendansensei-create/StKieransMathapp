import {
  LessonPlan,
  PTMAssessmentRecord,
  SessionLogEntry,
  SupportGroup,
  YEAR_GROUP_META,
} from "../types";
import { getPupilAssessments } from "./analytics";

interface UpdatePlannerArgs {
  group: SupportGroup;
  assessments: PTMAssessmentRecord[];
  latestLog?: SessionLogEntry | null;
  latestAssessment?: PTMAssessmentRecord | null;
  triggerSource: "Post-Lesson Teacher Log" | "PTM-Style Adaptive Check-in" | "Manual Refresh";
}

export async function requestAIPlanUpdate({
  group,
  assessments,
  latestLog,
  latestAssessment,
  triggerSource,
}: UpdatePlannerArgs): Promise<LessonPlan> {
  const pupilsSummary = group.pupils.map((p) => {
    const history = getPupilAssessments(p.id, assessments);
    const latest = history[history.length - 1] ?? null;
    return {
      name: p.name,
      yearGroup: p.yearGroup,
      ptmEquivalent: YEAR_GROUP_META[p.yearGroup].ptmLevel,
      latestScaledScore: latest?.scaledScore ?? null,
      latestStrandScores: latest?.strandScores ?? null,
      latestProcessScores: latest?.processScores ?? null,
    };
  });

  const recentLogSummary = latestLog
    ? {
        date: latestLog.date,
        lessonTitle: latestLog.lessonTitle,
        entries: latestLog.pupilLogs.map((pl) => {
          const pupil = group.pupils.find((p) => p.id === pl.pupilId);
          return {
            pupilName: pupil?.name ?? "Pupil",
            attendance: pl.attendance,
            effort: pl.effort,
            understanding: pl.understanding,
            chips: pl.chips,
            teacherNote: pl.note,
          };
        }),
      }
    : null;

  const assessmentSummary = latestAssessment
    ? {
        pupilName:
          group.pupils.find((p) => p.id === latestAssessment.pupilId)?.name ?? "Pupil",
        type: latestAssessment.type,
        date: latestAssessment.date,
        ptmEquivalent: latestAssessment.ptmEquivalent,
        scaledScore: latestAssessment.scaledScore,
        strandScores: latestAssessment.strandScores,
        processScores: latestAssessment.processScores,
      }
    : null;

  const response = await fetch("/api/planner/update", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      groupName: group.name,
      schedule: group.schedule,
      currentFocus: group.currentFocus,
      currentPlanTitle: group.nextLesson.title,
      triggerSource,
      pupilsSummary,
      recentLogSummary,
      assessmentSummary,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Server error (${response.status}) while updating lesson plan.`);
  }

  if (!data.plan) {
    throw new Error("Server returned an unexpected response without a lesson plan.");
  }

  return data.plan as LessonPlan;
}
