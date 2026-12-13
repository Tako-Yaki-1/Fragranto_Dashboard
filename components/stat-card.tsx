export function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="card">
      <p className="label">{label}</p>
      <p className="font-display text-2xl font-semibold break-words tabular-nums sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
}
