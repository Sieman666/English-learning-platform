interface Props {
  label: string;
  value: number;
}

export function StatsCard({ label, value }: Props) {
  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-center">
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-slate-400 mt-1">{label}</p>
    </div>
  );
}
