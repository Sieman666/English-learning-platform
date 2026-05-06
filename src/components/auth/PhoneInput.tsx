"use client";

import { useState } from "react";

interface Props {
  onSubmit: (phone: string) => void;
  loading: boolean;
}

export function PhoneInput({ onSubmit, loading }: Props) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = () => {
    if (!/^1\d{10}$/.test(phone)) {
      setError("请输入正确的手机号");
      return;
    }
    setError("");
    onSubmit(phone);
  };

  return (
    <div>
      <label className="block text-sm text-slate-400 mb-2">手机号</label>
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))}
        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white text-lg focus:border-blue-500 focus:outline-none"
        placeholder="请输入手机号"
        autoFocus
      />
      {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
      <button
        onClick={handleSubmit}
        disabled={loading || phone.length < 11}
        className="w-full mt-4 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 text-white rounded-lg font-semibold transition-all"
      >
        {loading ? "发送中..." : "获取验证码"}
      </button>
    </div>
  );
}
