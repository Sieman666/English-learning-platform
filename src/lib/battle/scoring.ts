import type { ExamType } from "@/types/index";

// Calculate XP for a correct answer
export function calculateXp(params: {
  difficulty: number; // 1-3
  combo: number;
  timeSpentMs: number;
  timeLimitMs: number;
  masteryLevel: number; // 0.0-1.0
}): number {
  const baseXp = 10;

  // Difficulty multiplier: 1x, 1.5x, 2x
  const diffMultiplier = 1 + (params.difficulty - 1) * 0.5;

  // Combo bonus: +10% per consecutive correct, max +100%
  const comboMultiplier = 1 + Math.min(params.combo * 0.1, 1.0);

  // Speed bonus: faster than 50% of time limit = +25%
  const speedMultiplier =
    params.timeSpentMs < params.timeLimitMs * 0.5 ? 1.25 : 1.0;

  // Mastery penalty: well-mastered words give less XP (encourage weak areas)
  const masteryPenalty = 1 - params.masteryLevel * 0.3;

  return Math.round(baseXp * diffMultiplier * comboMultiplier * speedMultiplier * masteryPenalty);
}

// Calculate score for question selection priority
export function scoreQuestion(params: {
  difficulty: number;
  targetDifficulty: number;
  masteryLevel: number;
  isOverdue: boolean;
}): number {
  let score = 0;

  // Difficulty match: +50 exact, +20 adjacent
  const diffDiff = Math.abs(params.difficulty - params.targetDifficulty);
  score += diffDiff === 0 ? 50 : diffDiff === 1 ? 20 : 0;

  // Lower mastery = higher priority (scale 0-30)
  score += (1.0 - params.masteryLevel) * 30;

  // Overdue for review = bonus
  if (params.isOverdue) score += 15;

  // Small random factor for variety
  score += Math.random() * 10 - 5;

  return score;
}

export const EXAM_LABELS: Record<ExamType, string> = {
  KAOYAN: "考研英语",
  IELTS: "雅思英语",
};

export const MODE_LABELS: Record<string, string> = {
  EN_TO_CN: "英译中",
  CN_TO_EN: "中译英",
  LISTENING: "听音选义",
};
