"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";

interface PendingUser {
  id: string;
  phone: string;
  createdAt: string;
}

export default function AdminPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [users, setUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user === null) {
      router.replace("/login");
      return;
    }
    if (user && !("role" in user && (user as any).role === "ADMIN")) {
      router.replace("/dashboard");
      return;
    }
    fetchPending();
  }, [user]);

  const fetchPending = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/pending-users");
    const data = await res.json();
    if (res.ok) {
      setUsers(data.users);
    } else {
      setError(data.error || "加载失败");
    }
    setLoading(false);
  };

  const handleApprove = async (userId: string) => {
    const res = await fetch("/api/admin/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    }
  };

  const handleReject = async (userId: string) => {
    if (!confirm("确定拒绝并删除该用户？")) return;
    const res = await fetch("/api/admin/reject", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">管理员控制台</h1>
          <p className="text-slate-400 text-sm mt-1">审批用户注册请求</p>
        </div>
        <button
          onClick={() => router.push("/dashboard")}
          className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-all"
        >
          返回仪表盘
        </button>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 text-red-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-400">加载中...</div>
      ) : users.length === 0 ? (
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-8 text-center text-slate-500">
          暂无待审批用户
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((u) => (
            <div
              key={u.id}
              className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex items-center justify-between"
            >
              <div>
                <p className="text-white font-medium">{u.phone}</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  {new Date(u.createdAt).toLocaleDateString("zh-CN")} 申请注册
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleApprove(u.id)}
                  className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-medium transition-all"
                >
                  批准
                </button>
                <button
                  onClick={() => handleReject(u.id)}
                  className="px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg text-sm transition-all"
                >
                  拒绝
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
