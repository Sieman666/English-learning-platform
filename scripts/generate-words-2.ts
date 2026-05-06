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

async function generateBatch(count: number, difficulty: number, existingWords: Set<string>): Promise<Word[]> {
  const diffLabel = difficulty === 1 ? "high-frequency core words" : difficulty === 2 ? "medium-frequency words" : "low-frequency advanced words";
  const avoidList = [...existingWords].slice(0, 300).join(", ");

  try {
    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 8000,
      system: "You are a 考研英语 vocabulary curator. Generate authentic KAOYAN exam words. Return ONLY a valid JSON array — no other text.",
      messages: [{
        role: "user",
        content: `Generate ${count} authentic 考研英语 vocabulary words (${diffLabel}, difficulty=${difficulty}).

Requirements:
- Real English words from the KAOYAN exam syllabus (~5500 words total)
- Include words from ALL topics: ${TOPICS.join(", ")}
- phonetic: standard IPA notation
- meaning: accurate Chinese translation
- example: natural sentence
- difficulty: ${difficulty}
- topic: pick from [${TOPICS.join(", ")}]

DO NOT generate: ${avoidList}

Return JSON array:
[{"word":"...","phonetic":"/.../","meaning":"中文释义","example":"Example sentence.","difficulty":${difficulty},"topic":"科技"}]`
      }],
    });

    const text = (msg.content[0] as { text: string }).text;
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) { console.error("  Parse failed"); return []; }
    try { return JSON.parse(match[0]); } catch { console.error("  JSON error"); return []; }
  } catch (e: any) {
    console.error(`  API error: ${e.message}`);
    return [];
  }
}

async function main() {
  const outputPath = path.join(__dirname, "..", "prisma", "words-kaoyan-new.json");
  let allWords: Word[] = JSON.parse(fs.readFileSync(outputPath, "utf-8"));
  const wordSet = new Set<string>(allWords.map(w => w.word.toLowerCase()));

  console.log(`Starting with ${allWords.length} words. Need ${3500 - allWords.length} more.\n`);

  const targetTotal = 3500;
  // Focus on diff 2 and 3 which are underrepresented
  // diff 1 has ~750, diff 2 has ~270, diff 3 has ~140
  // Need: diff 1 ~500 more, diff 2 ~800 more, diff 3 ~700 more
  const plan = [
    ...Array(5).fill(1),   // 5 × ~90 = ~450 diff 1
    ...Array(9).fill(2),   // 9 × ~90 = ~810 diff 2
    ...Array(8).fill(3),   // 8 × ~90 = ~720 diff 3
  ];
  const BATCH_SIZE = 100;
  let batchNum = 0;

  for (const diff of plan) {
    if (allWords.length >= targetTotal) break;
    batchNum++;
    const count = Math.min(BATCH_SIZE, targetTotal - allWords.length);
    process.stdout.write(`Batch ${batchNum}/${plan.length}: diff=${diff}... `);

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
          example: w.example || `"${w.word}" is commonly used in academic contexts.`,
          difficulty: diff,
          topic: w.topic && TOPICS.includes(w.topic) ? w.topic : TOPICS[batchNum % TOPICS.length],
        });
        added++;
      }
    }
    console.log(`+${added} (total ${allWords.length}/${targetTotal})`);
    fs.writeFileSync(outputPath, JSON.stringify(allWords, null, 2), "utf-8");
    await new Promise(r => setTimeout(r, 300));
  }

  const dist: Record<number, number> = {};
  allWords.forEach(w => { dist[w.difficulty] = (dist[w.difficulty] || 0) + 1; });
  console.log(`\nDone! ${allWords.length} words. Distribution: ${JSON.stringify(dist)}`);
}

main().catch(e => { console.error(e); process.exit(1); });
