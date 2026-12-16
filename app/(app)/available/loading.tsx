export default function AvailableLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading availability…</span>
      <div className="skeleton h-9 w-40" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="skeleton h-56" aria-hidden />
        <div className="skeleton h-56" aria-hidden />
        <div className="skeleton h-56" aria-hidden />
        <div className="skeleton h-56" aria-hidden />
      </div>
    </div>
  );
}
