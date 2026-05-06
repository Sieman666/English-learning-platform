import type { ExamType } from "@/types/index";

// Check if we have an API key configured
export function isAiAvailable(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

// Generate distractors for a word using AI
export async function generateDistractors(
  word: string,
  meaning: string,
  examType: ExamType
): Promise<string[]> {
  if (!isAiAvailable()) {
    return generateFallbackDistractors(meaning);
  }

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 200,
      system: "You are a vocabulary test generator. Generate 3 plausible but WRONG Chinese meanings to use as distractors. Return ONLY a JSON array of 3 strings, no other text.",
      messages: [
        {
          role: "user",
          content: `Generate 3 wrong Chinese meanings as distractors for the English word "${word}" whose correct meaning is "${meaning}". The distractors should be plausible — similar to the correct meaning or commonly confused. Return as JSON array.`,
        },
      ],
    });

    const text = (msg.content[0] as { text: string }).text;
    const match = text.match(/\[.*\]/s);
    if (match) return JSON.parse(match[0]);
    return generateFallbackDistractors(meaning);
  } catch {
    return generateFallbackDistractors(meaning);
  }
}

function generateFallbackDistractors(meaning: string): string[] {
  return ["相似的另一个意思", "完全不同的含义", "无关的词汇"];
}

// Generate a reading passage with questions
export async function generateReadingPassage(
  examType: ExamType,
  difficulty: number
): Promise<{
  title: string;
  content: string;
  questions: { question: string; options: string[]; correctIndex: number }[];
} | null> {
  if (!isAiAvailable()) return null;

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const examLabel = examType === "KAOYAN" ? "考研英语" : "雅思英语";
    const diffLabels = ["简单", "中等", "困难"];
    const diffLabel = diffLabels[difficulty - 1] || "中等";

    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2000,
      system: `You are an English exam question generator for ${examLabel}. Generate reading comprehension passages and questions. Return ONLY valid JSON.`,
      messages: [
        {
          role: "user",
          content: `Generate a ${diffLabel} difficulty reading comprehension passage for ${examLabel}.

Return as JSON:
{
  "title": "passage title",
  "content": "passage text (150-300 words, academic/general interest)",
  "questions": [
    {
      "question": "comprehension question",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0
    }
  ]
}

Include 3 questions. Make the passage appropriate for ${diffLabel} level.`,
        },
      ],
    });

    const text = (msg.content[0] as { text: string }).text;
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    return null;
  } catch {
    return null;
  }
}

// Review a writing submission
export async function reviewWriting(
  prompt: string,
  essay: string,
  examType: ExamType
): Promise<{
  score: number;
  feedback: string;
  comment: string;
  goodPoints: string;
  wordErrors: string;
} | null> {
  if (!isAiAvailable()) return null;

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const examLabel = examType === "KAOYAN" ? "考研英语" : "雅思英语";

    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4000,
      system: `You are an experienced ${examLabel} writing examiner with 20 years of grading experience. Provide detailed, constructive feedback on student essays. Be thorough and specific. Return ONLY valid JSON.`,
      messages: [
        {
          role: "user",
          content: `Writing prompt: "${prompt}"

Student essay:
"""
${essay}
"""

Evaluate this essay for ${examLabel}. Provide a DETAILED analysis. Return JSON:

{
  "score": <number 0-10, where 0=no attempt, 5=basic, 7=competent, 9=excellent>,
  "comment": "<overall assessment in Chinese, 3-4 sentences. Mention overall strengths and the main area to improve. Be encouraging but honest.>",
  "feedback": "<detailed line-by-line or paragraph-level feedback in Chinese. For EACH issue found, use format: '【问题X】原文'...'存在问题'...'建议改为'...'. Point out at least 2-3 issues.>",
  "goodPoints": "<what the student did well, in Chinese. Point out at least 2 specific strengths.>",
  "wordErrors": "<specific vocabulary or word choice errors found in the essay, in Chinese. Format: '单词/短语 X 使用不当，因为...，建议替换为 Y'. If no errors, say '未发现明显用词错误。'>"
}`,
        },
      ],
    });

    const text = (msg.content[0] as { text: string }).text;
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      const result = JSON.parse(match[0]);
      return {
        score: result.score,
        comment: result.comment,
        feedback: result.feedback,
        goodPoints: result.goodPoints || "",
        wordErrors: result.wordErrors || "",
      };
    }
    return null;
  } catch {
    return null;
  }
}
