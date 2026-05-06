"use client";

import { useState, useEffect } from "react";

interface Props {
  onSubmit: (code: string) => void;
  loading: boolean;
  devCode?: string;
}

export function VerifyCodeInput({ onSubmit, loading, devCode }: Props) {
  const [code, setCode] = useState("");

  useEffect(() => {
    if (devCode) setCode(devCode);
  }, [devCode]);

  return (
    <div>
      <input
        type="text"
        inputMode="numeric"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        onKeyDown={(e) => e.key === "Enter" && code.length === 6 && onSubmit(code)}
        className="w-full text-center text-3xl tracking-[0.5em] py-4 bg-slate-900 border border-slate-600 rounded-lg text-white font-mono focus:border-blue-500 focus:outline-none"
        placeholder="000000"
        autoFocus
      />
      {devCode && (
        <p className="text-yellow-400 text-xs mt-2 text-center">Dev: {devCode}</p>
      )}
      <button
        onClick={() => code.length === 6 && onSubmit(code)}
        disabled={code.length !== 6 || loading}
        className="w-full mt-4 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 text-white rounded-lg font-semibold transition-all"
      >
        {loading ? "验证中..." : "确认"}
      </button>
    </div>
  );
}
