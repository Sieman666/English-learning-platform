import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="text-center max-w-lg">
        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          英语学习对战平台
        </h1>
        <p className="text-slate-400 text-lg mb-2">
          考研英语 &middot; 雅思英语
        </p>
        <p className="text-slate-500 mb-10">
          词汇对战 &middot; 阅读挑战 &middot; AI 批改 &middot; 间隔复习
        </p>

        <Link
          href="/login"
          className="inline-block px-10 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-lg font-semibold transition-all shadow-lg shadow-blue-600/30 hover:shadow-blue-500/40"
        >
          开始学习
        </Link>

        <div className="mt-16 grid grid-cols-3 gap-6 text-center">
          <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
            <div className="text-2xl mb-1">🎯</div>
            <div className="text-sm text-slate-400">词汇对战</div>
          </div>
          <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
            <div className="text-2xl mb-1">📖</div>
            <div className="text-sm text-slate-400">阅读挑战</div>
          </div>
          <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
            <div className="text-2xl mb-1">🤖</div>
            <div className="text-sm text-slate-400">AI 批改</div>
          </div>
        </div>
      </div>
    </main>
  );
}
