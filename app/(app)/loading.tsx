export default function DashboardLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading dashboard…</span>
      <div className="skeleton h-9 w-44" aria-hidden />
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-hidden>
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="skeleton h-[5.5rem]" />
        ))}
      </div>
      <div className="skeleton h-28" aria-hidden />
      <div className="skeleton h-[25rem]" aria-hidden />
    </div>
  );
}
