"use client";

interface Props {
  timeLeft: number;
  total: number;
}

export function TimerBar({ timeLeft, total }: Props) {
  const pct = Math.max(0, (timeLeft / total) * 100);
  const isUrgent = timeLeft <= 3;

  return (
    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
      <div
        className={`h-full transition-all duration-100 rounded-full ${
          isUrgent
            ? "bg-red-500 animate-pulse"
            : timeLeft < 6
            ? "bg-yellow-500"
            : "bg-green-500"
        }`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
