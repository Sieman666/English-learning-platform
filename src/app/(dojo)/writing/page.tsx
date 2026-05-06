"use client";

import { useState } from "react";
import { useAuthStore } from "@/store/auth-store";
import type { WritingData } from "@/types/index";
import { EXAM_LABELS } from "@/lib/level";
import { Send } from "lucide-react";

interface YearPrompt {
  title: string;
  prompt: string;
}

const KAOYAN_DAZUOWEN: Record<number, YearPrompt> = {
  2025: {
    title: "2025年 大作文 · 数字阅读与纸质阅读",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning, and (3) give your comments. Topic: The contrast between digital reading and traditional paper reading. (160-200 words)",
  },
  2024: {
    title: "2024年 大作文 · 习惯的养成",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about habits, and (3) give your comments on how to develop good habits. (160-200 words)",
  },
  2023: {
    title: "2023年 大作文 · 体育运动与健康",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about physical exercise, and (3) give your comments on the importance of sports in modern life. (160-200 words)",
  },
  2022: {
    title: "2022年 大作文 · 校园生活与讲座",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about campus lectures, and (3) give your comments on the value of extracurricular learning. (160-200 words)",
  },
  2021: {
    title: "2021年 大作文 · 职业选择",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about career choice, and (3) give your comments on choosing between passion and practicality. (160-200 words)",
  },
  2020: {
    title: "2020年 大作文 · 守时与好习惯",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about good habits, and (3) give your comments on the importance of punctuality. (160-200 words)",
  },
  2019: {
    title: "2019年 大作文 · 坚持与毅力",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about perseverance, and (3) give your comments on why persistence matters in achieving goals. (160-200 words)",
  },
  2018: {
    title: "2018年 大作文 · 创新与挑战",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about innovation, and (3) give your comments on facing challenges creatively. (160-200 words)",
  },
  2017: {
    title: "2017年 大作文 · 行动胜于空谈",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about action vs words, and (3) give your comments on the importance of taking action. (160-200 words)",
  },
  2016: {
    title: "2016年 大作文 · 榜样的力量",
    prompt: "Write an essay based on the following picture. In your essay, you should (1) describe the picture briefly, (2) interpret its intended meaning about role models, and (3) give your comments on learning from good examples. (160-200 words)",
  },
};

const KAOYAN_XIAOZUOWEN: Record<number, YearPrompt> = {
  2025: {
    title: "2025年 小作文 · 建议信",
    prompt: "You are a university student. Write a letter to the university library to suggest improvements to its services. You should write about 100 words. Do not sign your own name at the end of the letter. Use 'Li Ming' instead.",
  },
  2024: {
    title: "2024年 小作文 · 邀请信",
    prompt: "You are organizing a charity event for your school's English club. Write an email to a professor, inviting him/her to give a speech at the event. You should write about 100 words. Do not sign your own name. Use 'Li Ming' instead.",
  },
  2023: {
    title: "2023年 小作文 · 通知",
    prompt: "You are the president of the Student Union. Write a notice to inform students about an upcoming job fair on campus. You should write about 100 words. Do not sign your own name. Use 'Student Union' instead.",
  },
  2022: {
    title: "2022年 小作文 · 邀请信",
    prompt: "Write an email to an international student to invite him/her to participate in a campus cultural festival. You should write about 100 words. Do not sign your own name. Use 'Li Ming' instead.",
  },
  2021: {
    title: "2021年 小作文 · 建议信",
    prompt: "Write a letter to the editor of your local newspaper about the problem of traffic congestion near your university. Suggest possible solutions. You should write about 100 words. Do not sign your own name. Use 'Li Ming' instead.",
  },
  2020: {
    title: "2020年 小作文 · 告示",
    prompt: "You are a librarian. Write an announcement for the university library to inform students about the new online reservation system. You should write about 100 words.",
  },
  2019: {
    title: "2019年 小作文 · 回复信",
    prompt: "You have received an email from a foreign friend asking about how to learn Chinese. Write a reply to give some advice. You should write about 100 words. Do not sign your own name. Use 'Li Ming' instead.",
  },
  2018: {
    title: "2018年 小作文 · 投诉信",
    prompt: "You bought a mobile phone online but found some problems with it. Write a letter of complaint to the online store. You should write about 100 words. Do not sign your own name. Use 'Li Ming' instead.",
  },
  2017: {
    title: "2017年 小作文 · 推荐信",
    prompt: "You are asked to recommend a place to visit to a foreign friend who is coming to China. Write an email to make the recommendation. You should write about 100 words. Do not sign your own name. Use 'Li Ming' instead.",
  },
  2016: {
    title: "2016年 小作文 · 感谢信",
    prompt: "You have just returned from a trip abroad. Write a letter to thank a friend who helped you during your stay. You should write about 100 words. Do not sign your own name. Use 'Li Ming' instead.",
  },
};

const IELTS_PROMPTS: Record<number, { title: string; prompt: string }> = {
  2025: {
    title: "2025年 · 科技与工作",
    prompt: "Some people think that artificial intelligence will replace most human jobs in the future. Others believe that AI will create more job opportunities than it eliminates. Discuss both views and give your own opinion. (250+ words)",
  },
  2024: {
    title: "2024年 · 教育方式",
    prompt: "Some people believe that children should be taught to compete with others at school, while others think they should be taught to cooperate. Discuss both views and give your own opinion. (250+ words)",
  },
  2023: {
    title: "2023年 · 环境保护",
    prompt: "Some people think that environmental problems are too big for individuals to solve, and only governments and large companies can make a difference. To what extent do you agree or disagree? (250+ words)",
  },
};

const YEARS = [2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016];

export default function WritingPage() {
  const { activeExamType } = useAuthStore();
  const isKaoyan = activeExamType === "KAOYAN";
  const availableYears = isKaoyan ? YEARS : [2025, 2024, 2023];

  const [selectedYear, setSelectedYear] = useState(availableYears[0]);
  const [essayType, setEssayType] = useState<"big" | "small">("big");  // 大作文/小作文
  const [essay, setEssay] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<WritingData | null>(null);
  const [history, setHistory] = useState<WritingData[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const currentPrompt = isKaoyan
    ? (essayType === "big" ? KAOYAN_DAZUOWEN : KAOYAN_XIAOZUOWEN)[selectedYear]
    : IELTS_PROMPTS[selectedYear] || IELTS_PROMPTS[availableYears[0]];

  const handleSubmit = async () => {
    if (!essay.trim() || !currentPrompt) return;
    setSubmitting(true);
    setResult(null);

    const res = await fetch("/api/writing/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examType: activeExamType, prompt: currentPrompt.prompt, essay }),
    });
    const data = await res.json();
    setResult(data);
    setSubmitting(false);
  };

  const loadHistory = async () => {
    const res = await fetch(`/api/writing/history?examType=${activeExamType}`);
    const data = await res.json();
    setHistory(data.submissions || []);
    setShowHistory(true);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">写作批改</h1>
          <p className="text-slate-400 text-sm">
            {EXAM_LABELS[activeExamType]} · AI 写作批改
          </p>
        </div>
        <button
          onClick={loadHistory}
          className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-all"
        >
          历史记录
        </button>
      </div>

      {/* 大作文 / 小作文 toggle (KAOYAN only) */}
      {isKaoyan && (
        <div className="flex gap-2">
          <button
            onClick={() => { setEssayType("big"); setEssay(""); setResult(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              essayType === "big"
                ? "bg-blue-600 text-white"
                : "bg-slate-700 text-slate-400 hover:text-white"
            }`}
          >
            大作文 (20分)
          </button>
          <button
            onClick={() => { setEssayType("small"); setEssay(""); setResult(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              essayType === "small"
                ? "bg-purple-600 text-white"
                : "bg-slate-700 text-slate-400 hover:text-white"
            }`}
          >
            小作文 (10分)
          </button>
        </div>
      )}

      {/* Year selector */}
      <div className="flex gap-2 flex-wrap">
        {availableYears.map((y) => (
          <button
            key={y}
            onClick={() => { setSelectedYear(y); setEssay(""); setResult(null); }}
            className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
              selectedYear === y
                ? "bg-purple-600 text-white"
                : "bg-slate-700 text-slate-400 hover:text-white"
            }`}
          >
            {y}年
          </button>
        ))}
      </div>

      {showHistory ? (
        <div className="space-y-4">
          <button
            onClick={() => setShowHistory(false)}
            className="text-blue-400 hover:underline text-sm"
          >
            ← 返回写作
          </button>
          {history.map((h) => (
            <div key={h.id} className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
              <p className="text-slate-400 text-sm mb-2">{h.prompt}</p>
              <p className="text-slate-300 text-sm line-clamp-3">{h.essay}</p>
              {h.aiScore != null && (
                <div className="mt-2 flex items-center gap-3">
                  <span className="text-blue-400 font-bold">评分: {h.aiScore}/10</span>
                  <span className="text-slate-500 text-xs">
                    {new Date(h.createdAt).toLocaleDateString("zh-CN")}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Prompt */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
            <h3 className="text-white font-semibold mb-2">{currentPrompt?.title}</h3>
            <p className="text-slate-300">{currentPrompt?.prompt}</p>
          </div>

          {/* Essay input */}
          <div>
            <textarea
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              placeholder="在此输入你的作文..."
              rows={12}
              className="w-full p-4 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none resize-y"
            />
            <div className="flex justify-between mt-2">
              <span className="text-slate-500 text-sm">{essay.length} 字</span>
              <button
                onClick={handleSubmit}
                disabled={!essay.trim() || submitting}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 text-white rounded-lg font-semibold transition-all"
              >
                <Send className="w-4 h-4" />
                {submitting ? "批改中..." : "提交批改"}
              </button>
            </div>
          </div>

          {/* AI Review Result */}
          {result && (
            <div className="space-y-4">
              {result.aiScore != null ? (
                <>
                  <div className="bg-slate-800/50 border border-blue-700 rounded-xl p-6 text-center">
                    <p className="text-slate-400 text-sm mb-1">AI 评分</p>
                    <p className="text-4xl font-bold text-blue-400">
                      {result.aiScore}/10
                    </p>
                  </div>
                  <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                    <h3 className="text-white font-semibold mb-2">总体评价</h3>
                    <p className="text-slate-300">{result.aiComment}</p>
                  </div>
                  {result.aiGoodPoints && (
                    <div className="bg-green-900/20 border border-green-700/50 rounded-xl p-5">
                      <h3 className="text-green-400 font-semibold mb-2">做得好的地方</h3>
                      <p className="text-slate-300 whitespace-pre-line">{result.aiGoodPoints}</p>
                    </div>
                  )}
                  <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                    <h3 className="text-white font-semibold mb-2">详细建议</h3>
                    <p className="text-slate-300 whitespace-pre-line">{result.aiFeedback}</p>
                  </div>
                  {result.aiWordErrors && result.aiWordErrors !== "未发现明显用词错误。" && (
                    <div className="bg-amber-900/20 border border-amber-700/50 rounded-xl p-5">
                      <h3 className="text-amber-400 font-semibold mb-2">用词问题</h3>
                      <p className="text-slate-300 whitespace-pre-line">{result.aiWordErrors}</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-yellow-900/20 border border-yellow-700 rounded-xl p-5 text-center">
                  <p className="text-yellow-400">
                    AI 批改未配置 (ANTHROPIC_API_KEY 不可用)
                  </p>
                  <p className="text-slate-500 text-sm mt-1">
                    设置环境变量 ANTHROPIC_API_KEY 后可使用 AI 批改
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
