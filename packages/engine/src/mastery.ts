import type { MasteryState } from "./types.js";

export const MASTERY_CONFIG = {
  mastered_threshold: 0.8,
  mastered_window: 20,
  mastered_min_days: 2,
  review_intervals_days: [3, 10, 30],
  step_down_after_mistakes: 3,
} as const;

export function checkMastery(
  recentAnswers: boolean[],
  daysPracticed: number
): MasteryState["status"] {
  if (recentAnswers.length < MASTERY_CONFIG.mastered_window) {
    return recentAnswers.length === 0 ? "not_started" : "practicing";
  }

  const last20 = recentAnswers.slice(-MASTERY_CONFIG.mastered_window);
  const correctRate = last20.filter(Boolean).length / last20.length;

  if (
    correctRate >= MASTERY_CONFIG.mastered_threshold &&
    daysPracticed >= MASTERY_CONFIG.mastered_min_days
  ) {
    return "mastered";
  }

  return "practicing";
}

export function needsStepDown(recentAnswers: boolean[]): boolean {
  if (recentAnswers.length < MASTERY_CONFIG.step_down_after_mistakes) {
    return false;
  }
  const lastN = recentAnswers.slice(-MASTERY_CONFIG.step_down_after_mistakes);
  return lastN.every((a) => !a);
}

export function nextReviewDate(masteredAt: Date, reviewIndex: number): Date {
  const days =
    MASTERY_CONFIG.review_intervals_days[
      Math.min(reviewIndex, MASTERY_CONFIG.review_intervals_days.length - 1)
    ];
  const date = new Date(masteredAt);
  date.setDate(date.getDate() + days);
  return date;
}
