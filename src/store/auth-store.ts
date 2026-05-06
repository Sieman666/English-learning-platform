import { create } from "zustand";
import type { UserProfile, ExamType } from "@/types/index";

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  setUser: (user: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  activeExamType: ExamType;
  setActiveExamType: (t: ExamType) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  setUser: (user) => set({ user, isLoading: false }),
  setLoading: (loading) => set({ isLoading: loading }),
  activeExamType: "KAOYAN",
  setActiveExamType: (activeExamType) => set({ activeExamType }),
}));
