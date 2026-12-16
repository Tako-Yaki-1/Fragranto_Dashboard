export default function ExpensesLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading expenses…</span>
      <div className="skeleton h-9 w-32" aria-hidden />
      <div className="skeleton h-24" aria-hidden />
      <div className="skeleton h-64" aria-hidden />
    </div>
  );
}
