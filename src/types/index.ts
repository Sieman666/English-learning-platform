export type ExamType = "KAOYAN" | "IELTS";
export type BattleMode = "EN_TO_CN" | "CN_TO_EN" | "LISTENING";
export type BattleStatus = "IN_PROGRESS" | "WON" | "LOST";

export interface UserProfile {
  id: string;
  phone: string;
  hasOnboarded: boolean;
  role?: string;
  progress: ProgressInfo[];
}

export interface ProgressInfo {
  examType: ExamType;
  level: number;
  xp: number;
  wordsMastered: number;
  totalBattles: number;
  totalWins: number;
  bestCombo: number;
  bossCleared: number;
  levelTitle: string;
  nextLevelXp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

export interface WordInfo {
  id: string;
  word: string;
  phonetic: string | null;
  meaning: string;
  example: string | null;
  difficulty: number;
  topic: string | null;
  mastery?: {
    masteryLevel: number;
    timesCorrect: number;
    timesWrong: number;
  };
}

export interface BattleQuestion {
  wordId: string;
  word: string;
  phonetic?: string;
  prompt: string; // what to show (word or meaning or pronounce)
  options: string[]; // 4 options (Chinese meanings or English words)
  correctIndex: number;
  difficulty: number;
  mode: BattleMode;
}

export interface BattleState {
  sessionId: string;
  status: BattleStatus;
  playerHp: number;
  maxHp: number;
  combo: number;
  maxCombo: number;
  enemiesDefeated: number;
  totalXp: number;
  currentQuestion: BattleQuestion | null;
  timeLimit: number; // seconds
  lastResult: SubmitResult | null;
}

export interface SubmitResult {
  correct: boolean;
  xpEarned: number;
  playerHp: number;
  combo: number;
  newEnemy: BattleQuestion | null;
  sessionEnded: boolean;
  sessionStatus?: BattleStatus;
  correctAnswer?: string;
}

export interface ReadingData {
  id: string;
  title: string;
  content: string;
  year?: number;
  questions: ReadingQuestion[];
}

export interface ReadingQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string; // explanation shown when user answers wrong
}

export interface WritingData {
  id: string;
  examType: ExamType;
  prompt: string;
  essay: string;
  aiScore: number | null;
  aiFeedback: string | null;
  aiComment: string | null;
  aiGoodPoints: string | null;
  aiWordErrors: string | null;
  createdAt: string;
}
