import { prisma } from "@/lib/prisma";
import { scoreQuestion } from "@/lib/battle/scoring";
import type { ExamType, BattleQuestion, BattleMode } from "@/types/index";

export async function pickNextQuestion(
  examType: ExamType,
  userId: string,
  usedWordIds: string[],
  combo: number,
  mode: BattleMode
): Promise<BattleQuestion | null> {
  // Determine target difficulty based on combo
  let targetDifficulty = 1;
  if (combo >= 6) targetDifficulty = 3;
  else if (combo >= 3) targetDifficulty = 2;

  // Get words not yet used in this session
  const words = await prisma.word.findMany({
    where: {
      examType,
      id: { notIn: usedWordIds },
    },
    include: {
      mastery: {
        where: { userId },
      },
    },
  });

  if (words.length === 0) return null;

  // Get all mastery records for this user
  const masteryMap = new Map<string, { masteryLevel: number; nextReviewAt: Date | null }>();
  for (const w of words) {
    const m = w.mastery[0];
    masteryMap.set(w.id, {
      masteryLevel: m?.masteryLevel ?? 0.0,
      nextReviewAt: m?.nextReviewAt ?? null,
    });
  }

  // Sort by priority score
  const scored = words.map((w) => {
    const m = masteryMap.get(w.id)!;
    const isOverdue = m.nextReviewAt ? m.nextReviewAt < new Date() : true;
    return {
      ...w,
      _score: scoreQuestion({
        difficulty: w.difficulty,
        targetDifficulty,
        masteryLevel: m.masteryLevel,
        isOverdue,
      }),
    };
  });

  scored.sort((a, b) => b._score - a._score);

  // Pick the best one (add some randomness from top 3 if available)
  const pool = scored.slice(0, Math.min(3, scored.length));
  const selected = pool[Math.floor(Math.random() * pool.length)];

  // Collect English words and Chinese meanings from other candidates as distractors
  const otherWords = scored.filter((w) => w.id !== selected.id);
  const distractorWords = otherWords.map((w) => w.word);
  const distractorMeanings = otherWords
    .filter((w) => w.meaning && w.meaning.length > 1)
    .map((w) => w.meaning);

  return buildQuestion(selected, distractorWords, distractorMeanings, mode);
}

function buildQuestion(
  word: {
    id: string;
    word: string;
    phonetic: string | null;
    meaning: string;
    difficulty: number;
    distractors: string | null;
  },
  distractorWords: string[] = [],
  distractorMeaningsFromPool: string[] = [],
  mode: BattleMode = "EN_TO_CN"
): BattleQuestion {
  if (mode === "EN_TO_CN" || mode === "LISTENING") {
    // Collect distractor Chinese meanings. Priority:
    // 1. Word's own pre-generated distractors (from seed data)
    // 2. Meanings from other candidate words (realistic, harder to spot)
    // 3. Placeholder (last resort, shouldn't happen with sufficient word pool)
    let distractors: string[] = [];
    if (word.distractors) {
      try {
        distractors = JSON.parse(word.distractors);
      } catch {
        distractors = [];
      }
    }

    // Fill remaining slots from pool meanings, avoiding duplicates of correct answer
    const pool = [...distractorMeaningsFromPool].filter(
      (m) => m !== word.meaning && !distractors.includes(m)
    );
    shuffle(pool);
    for (const m of pool) {
      if (distractors.length >= 3) break;
      distractors.push(m);
    }

    // Absolute last resort
    while (distractors.length < 3) {
      distractors.push(`其他释义 ${distractors.length + 1}`);
    }

    const options = [...distractors.slice(0, 3), word.meaning];
    shuffle(options);
    const correctIndex = options.indexOf(word.meaning);

    return {
      wordId: word.id,
      word: word.word,
      phonetic: word.phonetic || undefined,
      prompt: word.word,
      options,
      correctIndex,
      difficulty: word.difficulty,
      mode,
    };
  } else {
    // CN_TO_EN: prompt = Chinese meaning, options = English words
    const englishOptions = [word.word];

    // Pick up to 3 other English words as distractors
    const shuffledDistractors = [...distractorWords].sort(() => Math.random() - 0.5);
    for (const dw of shuffledDistractors) {
      if (englishOptions.length >= 4) break;
      if (!englishOptions.includes(dw)) {
        englishOptions.push(dw);
      }
    }

    // If still not enough, use prefixed placeholders
    while (englishOptions.length < 4) {
      englishOptions.push(`word_${englishOptions.length}`);
    }

    shuffle(englishOptions);
    const correctIndex = englishOptions.indexOf(word.word);

    return {
      wordId: word.id,
      word: word.word,
      phonetic: word.phonetic || undefined,
      prompt: word.meaning,
      options: englishOptions,
      correctIndex,
      difficulty: word.difficulty,
      mode,
    };
  }
}

function shuffle<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
