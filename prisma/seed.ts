import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import * as fs from "fs";
import * as path from "path";

const dbPath = (process.env.DATABASE_URL || "file:./dev.db").replace("file:", "");
const adapter = new PrismaBetterSqlite3({ url: dbPath });
const prisma = new PrismaClient({ adapter });

interface SeedWord {
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
  difficulty: number;
  topic: string;
  distractors?: string[];
}

interface ReadingQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface SeedReading {
  examType: string;
  year: number;
  difficulty: number;
  title: string;
  content: string;
  questions: ReadingQuestion[];
}

async function seedWords(list: SeedWord[], examType: string) {
  let count = 0;
  for (const w of list) {
    await prisma.word.create({
      data: {
        examType,
        word: w.word,
        phonetic: w.phonetic,
        meaning: w.meaning,
        example: w.example,
        difficulty: w.difficulty,
        topic: w.topic,
        distractors: w.distractors ? JSON.stringify(w.distractors) : null,
      },
    });
    count++;
  }
  return count;
}

async function seedReadings(list: SeedReading[]) {
  let count = 0;
  for (const r of list) {
    await prisma.readingPassage.create({
      data: {
        examType: r.examType,
        year: r.year || 2024,
        difficulty: r.difficulty,
        title: r.title,
        content: r.content,
        questions: JSON.stringify(r.questions),
      },
    });
    count++;
  }
  return count;
}

async function main() {
  console.log("Seeding database...");

  // Clear word-related data (keep users, progress, and auth intact)
  await prisma.submission.deleteMany();
  await prisma.battleSession.deleteMany();
  await prisma.writingSubmission.deleteMany();
  await prisma.readingPassage.deleteMany();
  await prisma.wordMastery.deleteMany();
  await prisma.word.deleteMany();
  console.log("Cleared word data (users preserved)");

  // Load KAOYAN words (use the larger file — new 3500+ if complete, otherwise original)
  const kaoyanNewPath = path.join(__dirname, "words-kaoyan-new.json");
  const kaoyanOldPath = path.join(__dirname, "words-kaoyan.json");
  const kaoyanNewExists = fs.existsSync(kaoyanNewPath);
  const kaoyanNewSize = kaoyanNewExists ? JSON.parse(fs.readFileSync(kaoyanNewPath, "utf-8")).length : 0;
  const kaoyanOldSize = fs.existsSync(kaoyanOldPath) ? JSON.parse(fs.readFileSync(kaoyanOldPath, "utf-8")).length : 0;
  const kaoyanPath = kaoyanNewSize > kaoyanOldSize ? kaoyanNewPath : kaoyanOldPath;
  const kaoyanWords: SeedWord[] = JSON.parse(fs.readFileSync(kaoyanPath, "utf-8"));
  const kCount = await seedWords(kaoyanWords, "KAOYAN");
  console.log(`Seeded ${kCount} KAOYAN words`);

  // Load IELTS words
  const ieltsPath = path.join(__dirname, "words-ielts.json");
  let iCount = 0;
  if (fs.existsSync(ieltsPath)) {
    const ieltsWords: SeedWord[] = JSON.parse(fs.readFileSync(ieltsPath, "utf-8"));
    iCount = await seedWords(ieltsWords, "IELTS");
    console.log(`Seeded ${iCount} IELTS words`);
  }

  // Load reading passages (with year support)
  const readingPath = path.join(__dirname, "reading-data-new.json");
  let readings: SeedReading[] = [];
  if (fs.existsSync(readingPath)) {
    readings = JSON.parse(fs.readFileSync(readingPath, "utf-8"));
  } else {
    // Fallback to old format
    const oldReadingPath = path.join(__dirname, "reading-data.json");
    if (fs.existsSync(oldReadingPath)) {
      readings = JSON.parse(fs.readFileSync(oldReadingPath, "utf-8"));
    }
  }
  const rCount = await seedReadings(readings);
  console.log(`Seeded ${rCount} reading passages`);

  console.log(`Total: ${kCount + iCount} words, ${rCount} reading passages`);
  console.log("Done!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
