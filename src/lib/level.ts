import type { ExamType } from "@/types/index";

export const LEVELS = [
  { level: 1, title: "英语小白", wordsRequired: 0, bossRequired: 0, xpRequired: 0 },
  { level: 2, title: "词汇学徒", wordsRequired: 100, bossRequired: 0, xpRequired: 500 },
  { level: 3, title: "阅读新秀", wordsRequired: 200, bossRequired: 3, xpRequired: 1200 },
  { level: 4, title: "词汇达人", wordsRequired: 500, bossRequired: 5, xpRequired: 2500 },
  { level: 5, title: "英语高手", wordsRequired: 1000, bossRequired: 10, xpRequired: 5000 },
  { level: 6, title: "学霸降临", wordsRequired: 2000, bossRequired: 15, xpRequired: 9000 },
  { level: 7, title: "英语大师", wordsRequired: 3000, bossRequired: 20, xpRequired: 15000 },
];

export function getLevelInfo(wordsMastered: number, bossCleared: number, xp: number) {
  let currentLevel = LEVELS[0];
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    const lv = LEVELS[i];
    if (wordsMastered >= lv.wordsRequired && bossCleared >= lv.bossRequired && xp >= lv.xpRequired) {
      currentLevel = lv;
      break;
    }
  }
  const isMaxLevel = currentLevel.level >= LEVELS.length;
  const nextLevel = isMaxLevel ? null : LEVELS[currentLevel.level];
  return {
    level: currentLevel.level,
    title: currentLevel.title,
    nextLevelXp: nextLevel ? nextLevel.xpRequired : currentLevel.xpRequired,
  };
}

export const EXAM_LABELS: Record<ExamType, string> = {
  KAOYAN: "考研英语",
  IELTS: "雅思英语",
};
