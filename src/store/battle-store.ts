import { create } from "zustand";
import type { BattleState, BattleQuestion, SubmitResult } from "@/types/index";

interface BattleStore extends BattleState {
  setSession: (sessionId: string, question: BattleQuestion, timeLimit: number) => void;
  applyResult: (result: SubmitResult) => void;
  updateTimeLimit: (seconds: number) => void;
  reset: () => void;
}

const initialState: BattleState = {
  sessionId: "",
  status: "IN_PROGRESS",
  playerHp: 5,
  maxHp: 5,
  combo: 0,
  maxCombo: 0,
  enemiesDefeated: 0,
  totalXp: 0,
  currentQuestion: null,
  timeLimit: 10,
  lastResult: null,
};

export const useBattleStore = create<BattleStore>((set) => ({
  ...initialState,

  setSession: (sessionId, question, timeLimit) =>
    set({
      sessionId,
      currentQuestion: question,
      timeLimit,
      status: "IN_PROGRESS",
      playerHp: 5,
      maxHp: 5,
      combo: 0,
      maxCombo: 0,
      enemiesDefeated: 0,
      totalXp: 0,
      lastResult: null,
    }),

  applyResult: (result) =>
    set((state) => ({
      playerHp: result.playerHp,
      combo: result.combo,
      maxCombo: Math.max(state.maxCombo, result.combo),
      enemiesDefeated: result.correct ? state.enemiesDefeated + 1 : state.enemiesDefeated,
      totalXp: state.totalXp + result.xpEarned,
      currentQuestion: result.newEnemy,
      lastResult: result,
      status: result.sessionEnded ? (result.sessionStatus || "LOST") : state.status,
    })),

  updateTimeLimit: (seconds) => set({ timeLimit: seconds }),

  reset: () => set(initialState),
}));
