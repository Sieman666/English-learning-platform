"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { PhoneInput } from "@/components/auth/PhoneInput";

type AuthTab = "sms" | "password";
type PwdMode = "login" | "register";

export default function LoginPage() {
  const [tab, setTab] = useState<AuthTab>("sms");
  const router = useRouter();
  const { setUser } = useAuthStore();

  // SMS flow
  const [smsStep, setSmsStep] = useState<"phone" | "loading">("phone");

  const handleSendCode = async (phoneNumber: string) => {
    setSmsStep("loading");
    const res = await fetch("/api/auth/send-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phoneNumber }),
    });
    const data = await res.json();
    if (data.success) {
      const params = new URLSearchParams({ phone: phoneNumber });
      if (data.devCode) params.set("devCode", data.devCode);
      router.push(`/verify?${params.toString()}`);
    } else {
      alert(data.error || "发送失败");
      setSmsStep("phone");
    }
  };

  // Password flow
  const [pwdMode, setPwdMode] = useState<PwdMode>("login");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");

  const handlePwdSubmit = async () => {
    setPwdError("");
    setPwdSuccess("");
    if (!/^1\d{10}$/.test(phone)) {
      setPwdError("请输入正确的手机号");
      return;
    }
    if (password.length < 6) {
      setPwdError("密码至少6位");
      return;
    }
    if (pwdMode === "register" && password !== confirmPwd) {
      setPwdError("两次密码不一致");
      return;
    }

    setPwdLoading(true);
    try {
      const endpoint = pwdMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      });
      const data = await res.json();

      if (data.success) {
        if (data.pendingApproval) {
          setPwdSuccess(data.message || "注册成功，请等待管理员审批");
          setPwdLoading(false);
          return;
        }
        setUser(data.user);
        if (data.user.hasOnboarded) {
          router.replace("/dashboard");
        } else {
          router.replace("/onboarding");
        }
      } else {
        setPwdError(data.error || "操作失败");
      }
    } catch {
      setPwdError("网络错误，请重试");
    }
    setPwdLoading(false);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-900 to-slate-800 p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">登录 / 注册</h1>
          <p className="text-slate-400 text-sm">英语对战平台</p>
        </div>

        {/* Tab bar */}
        <div className="flex mb-4 bg-slate-800/50 rounded-lg p-1">
          <button
            onClick={() => setTab("sms")}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
              tab === "sms"
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            验证码登录
          </button>
          <button
            onClick={() => setTab("password")}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
              tab === "password"
                ? "bg-blue-600 text-white"
                : "text-slate-400 hover:text-white"
            }`}
          >
            密码登录
          </button>
        </div>

        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
          {tab === "sms" ? (
            <PhoneInput onSubmit={handleSendCode} loading={smsStep === "loading"} />
          ) : (
            <div className="space-y-4">
              {/* Phone */}
              <div>
                <label className="block text-sm text-slate-400 mb-2">手机号</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white text-lg focus:border-blue-500 focus:outline-none"
                  placeholder="请输入手机号"
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm text-slate-400 mb-2">密码</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handlePwdSubmit()}
                  className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white text-lg focus:border-blue-500 focus:outline-none"
                  placeholder="请输入密码（至少6位）"
                />
              </div>

              {/* Confirm password (register only) */}
              {pwdMode === "register" && (
                <div>
                  <label className="block text-sm text-slate-400 mb-2">确认密码</label>
                  <input
                    type="password"
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handlePwdSubmit()}
                    className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white text-lg focus:border-blue-500 focus:outline-none"
                    placeholder="请再次输入密码"
                  />
                </div>
              )}

              {pwdError && (
                <p className="text-red-400 text-sm">{pwdError}</p>
              )}
              {pwdSuccess && (
                <p className="text-green-400 text-sm">{pwdSuccess}</p>
              )}

              <button
                onClick={handlePwdSubmit}
                disabled={pwdLoading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 text-white rounded-lg font-semibold transition-all"
              >
                {pwdLoading
                  ? "处理中..."
                  : pwdMode === "register"
                  ? "注册"
                  : "登录"}
              </button>

              {/* Toggle register/login */}
              <p className="text-center text-sm text-slate-500">
                {pwdMode === "login" ? (
                  <>
                    没有账号？{" "}
                    <button
                      onClick={() => { setPwdMode("register"); setPwdError(""); }}
                      className="text-blue-400 hover:underline"
                    >
                      去注册
                    </button>
                  </>
                ) : (
                  <>
                    已有账号？{" "}
                    <button
                      onClick={() => { setPwdMode("login"); setPwdError(""); }}
                      className="text-blue-400 hover:underline"
                    >
                      去登录
                    </button>
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
