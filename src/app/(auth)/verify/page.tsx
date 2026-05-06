"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";

function VerifyContent() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const phone = searchParams.get("phone") || "";
  const devCode = searchParams.get("devCode") || "";
  const { setUser } = useAuthStore();

  useEffect(() => {
    if (devCode) setCode(devCode);
  }, [devCode]);

  const handleVerify = async () => {
    if (code.length !== 6) return;
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/verify-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
    });

    const data = await res.json();
    if (data.success) {
      setUser(data.user);
      if (data.user.hasOnboarded) {
        router.replace("/dashboard");
      } else {
        router.replace("/onboarding");
      }
    } else {
      setError(data.error || "验证失败");
    }

    setLoading(false);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-900 to-slate-800 p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">输入验证码</h1>
          <p className="text-slate-400 text-sm">
            验证码已发送至 {phone}
          </p>
        </div>

        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && handleVerify()}
            className="w-full text-center text-3xl tracking-[0.5em] py-4 bg-slate-900 border border-slate-600 rounded-lg text-white font-mono focus:border-blue-500 focus:outline-none"
            placeholder="000000"
            autoFocus
          />

          {error && (
            <p className="text-red-400 text-sm mt-3 text-center">{error}</p>
          )}

          {devCode && (
            <p className="text-yellow-400 text-xs mt-2 text-center">
              Dev 模式: 验证码已自动填充
            </p>
          )}

          <button
            onClick={handleVerify}
            disabled={code.length !== 6 || loading}
            className="w-full mt-4 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 text-white rounded-lg font-semibold transition-all"
          >
            {loading ? "验证中..." : "验证登录"}
          </button>

          <button
            onClick={() => router.back()}
            className="w-full mt-2 py-2 text-slate-400 hover:text-white text-sm transition-colors"
          >
            返回修改手机号
          </button>
        </div>
      </div>
    </main>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading...</div>}>
      <VerifyContent />
    </Suspense>
  );
}
