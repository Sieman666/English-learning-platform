import * as fs from "fs";
import * as path from "path";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

interface ReadingQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface ReadingPassage {
  examType: string;
  year: number;
  difficulty: number;
  title: string;
  content: string;
  questions: ReadingQuestion[];
}

async function generatePassage(year: number, difficulty: number): Promise<ReadingPassage | null> {
  const diffLabels = ["基础", "中等", "较难"];
  const diffLabel = diffLabels[difficulty - 1] || "中等";
  const textType = difficulty === 1 ? "Text 1" : difficulty === 2 ? "Text 2-3" : "Text 4";

  try {
    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 3000,
      system: `You are an expert 考研英语 (Chinese Graduate Entrance English Exam) test preparation material creator. Generate authentic reading comprehension passages that match the style, difficulty, and academic tone of real KAOYAN exam passages. Return ONLY valid JSON.`,
      messages: [
        {
          role: "user",
          content: `Generate a reading comprehension passage simulating 考研英语 ${year}年真题 ${textType}.

Difficulty: ${diffLabel}
- Text 1 (difficulty 1): ~250 words, accessible academic topic
- Text 2-3 (difficulty 2): ~300 words, moderately complex argumentative/expository
- Text 4 (difficulty 3): ~350 words, dense academic prose with sophisticated vocabulary

Requirements:
- Content should feel like an authentic KAOYAN reading passage
- Academic/professional tone appropriate for graduate entrance exam
- Topics typical of KAOYAN: science, society, culture, economics, education, technology
- Include 1-2 moderately complex sentences
- Vocabulary should be at KAOYAN level (not too simple)

Return JSON:
{
  "title": "Passage title in English",
  "content": "The full passage text (250-350 words depending on difficulty)",
  "questions": [
    {
      "question": "Comprehension question in English",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "Chinese explanation of why this answer is correct and why others are wrong"
    }
  ]
}

Include exactly 4 questions. Explanations should be detailed and in Chinese (中文), helping students understand the reasoning.`,
        },
      ],
    });

    const text = (msg.content[0] as { text: string }).text;
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      console.error(`  Failed to parse JSON from response`);
      return null;
    }

    const result = JSON.parse(match[0]);
    return {
      examType: "KAOYAN",
      year,
      difficulty,
      title: result.title,
      content: result.content,
      questions: result.questions.map((q: any) => ({
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation || "",
      })),
    };
  } catch (e: any) {
    console.error(`  API error: ${e.message || e}`);
    return null;
  }
}

async function main() {
  console.log("Generating KAOYAN reading passages by year...\n");

  const outputPath = path.join(__dirname, "..", "prisma", "reading-data-new.json");
  let allPassages: ReadingPassage[] = [];

  if (fs.existsSync(outputPath)) {
    allPassages = JSON.parse(fs.readFileSync(outputPath, "utf-8"));
    console.log(`Loaded ${allPassages.length} existing passages`);
  }

  const years = [2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016];

  for (const year of years) {
    const existing = allPassages.filter((p) => p.year === year);
    console.log(`\n${year}年: ${existing.length}/3 passages exist`);

    for (let diff = 1; diff <= 3; diff++) {
      const has = existing.some((p) => p.difficulty === diff);
      if (has) {
        console.log(`  Difficulty ${diff}: already exists, skipping`);
        continue;
      }

      console.log(`  Difficulty ${diff}: generating...`);
      const passage = await generatePassage(year, diff);
      if (passage) {
        allPassages.push(passage);
        fs.writeFileSync(outputPath, JSON.stringify(allPassages, null, 2), "utf-8");
        console.log(`    Done: "${passage.title}" (${passage.questions.length} questions)`);
      } else {
        console.log(`    Failed, will retry later`);
      }

      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  console.log(`\nDone! Total: ${allPassages.length} passages`);
  console.log(`Saved to: ${outputPath}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
