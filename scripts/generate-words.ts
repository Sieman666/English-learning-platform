import * as fs from "fs";
import * as path from "path";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

interface Word {
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  difficulty: number;
  topic: string;
}

const TOPICS = [
  "教育", "科技", "经济", "社会", "文化", "环境",
  "政治", "法律", "医学", "心理", "历史", "哲学",
  "商业", "文学", "艺术", "伦理", "自然", "通信",
];

async function generateBatch(
  count: number, difficulty: number, existingWords: Set<string>
): Promise<Word[]> {
  const diffLabel = difficulty === 1 ? "high-frequency core words that appear 10+ times in real exams"
    : difficulty === 2 ? "medium-frequency words that appear 3-9 times in real exams"
    : "low-frequency advanced words that appear 1-2 times in real exams";

  const avoidList = [...existingWords].slice(0, 200).join(", ");

  try {
    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 8000,
      system: `You are a 考研英语 (Chinese Graduate Entrance English Exam) vocabulary database curator. You know the complete exam syllabus of ~5500 words. Generate authentic words that appear in real KAOYAN exams. Return ONLY a valid JSON array — no other text, no markdown.`,
      messages: [
        {
          role: "user",
          content: `Generate ${count} authentic 考研英语 vocabulary words (difficulty ${difficulty}: ${diffLabel}).

Requirements for each word:
- word: must be a real English word from the KAOYAN exam syllabus
- phonetic: standard IPA, e.g. /ɪkˈstrɔːdɪneri/
- meaning: accurate Chinese translation used in KAOYAN context
- example: a natural sentence demonstrating exam-level usage
- difficulty: ${difficulty}
- topic: one of [${TOPICS.join(", ")}]

CRITICAL: DO NOT generate any of these already-existing words:
${avoidList}

Focus on words that are CHARACTERISTIC of the KAOYAN exam — not too easy (like "apple", "book"), not obscure. Think of words from past papers on topics like education reform, technological innovation, social change, environmental policy, economic development, etc.

Return ONLY a JSON array (no markdown, no explanation):
[{"word":"abundant","phonetic":"/əˈbʌndənt/","meaning":"丰富的；充裕的","example":"The region has abundant natural resources.","difficulty":${difficulty},"topic":"环境"}]`,
        },
      ],
    });

    const text = (msg.content[0] as { text: string }).text;
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) {
      console.error("  Failed to parse JSON, response starts:", text.slice(0, 150));
      return [];
    }
    try {
      return JSON.parse(match[0]);
    } catch {
      console.error("  JSON parse error, attempt manual extraction");
      return [];
    }
  } catch (e: any) {
    console.error(`  API error: ${e.message || e}`);
    return [];
  }
}

async function main() {
  console.log("Generating 3500+ KAOYAN vocabulary words (batch size: 100)...\n");

  const outputPath = path.join(__dirname, "..", "prisma", "words-kaoyan-new.json");
  let allWords: Word[] = [];
  const wordSet = new Set<string>();

  if (fs.existsSync(outputPath)) {
    allWords = JSON.parse(fs.readFileSync(outputPath, "utf-8"));
    allWords.forEach((w) => wordSet.add(w.word.toLowerCase()));
    console.log(`Loaded ${allWords.length} existing words from previous run\n`);
  }

  const targetTotal = 3600;
  const BATCH_SIZE = 100;
  let batchNum = 0;

  // Strategy: generate diffs 1, 2, 3 in a 4:3:3 ratio
  const plan = [
    ...Array(15).fill(1),  // 15 × 100 = 1500 words (difficulty 1)
    ...Array(12).fill(2),  // 12 × 100 = 1200 words (difficulty 2)
    ...Array(9).fill(3),   // 9 × 100 = 900 words (difficulty 3)
  ];

  for (const diff of plan) {
    if (allWords.length >= targetTotal) break;

    batchNum++;
    const count = Math.min(BATCH_SIZE, targetTotal - allWords.length);
    process.stdout.write(`Batch ${batchNum}/${plan.length}: diff=${diff} target=${count}... `);

    const words = await generateBatch(count, diff, wordSet);
    let added = 0;
    for (const w of words) {
      if (!w || typeof w.word !== "string") continue;
      const key = w.word.toLowerCase().trim();
      if (!wordSet.has(key) && key.length > 1 && /^[a-z]/i.test(key)) {
        wordSet.add(key);
        allWords.push({
          word: w.word.trim(),
          phonetic: w.phonetic || `/${w.word.toLowerCase()}/`,
          meaning: (w.meaning || "").trim(),
          example: w.example || `The word "${w.word}" is commonly used in academic contexts.`,
          difficulty: w.difficulty || diff,
          topic: w.topic && TOPICS.includes(w.topic) ? w.topic : TOPICS[batchNum % TOPICS.length],
        });
        added++;
      }
    }

    console.log(`+${added} (total ${allWords.length}/${targetTotal})`);

    // Save after each batch
    fs.writeFileSync(outputPath, JSON.stringify(allWords, null, 2), "utf-8");

    // Rate limit delay
    await new Promise((r) => setTimeout(r, 400));
  }

  // Log distribution
  const dist: Record<number, number> = {};
  allWords.forEach((w) => { dist[w.difficulty] = (dist[w.difficulty] || 0) + 1; });
  console.log(`\nDifficulty distribution: ${JSON.stringify(dist)}`);
  console.log(`Total: ${allWords.length} words saved to ${outputPath}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
