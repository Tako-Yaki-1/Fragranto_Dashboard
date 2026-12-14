export default function SalesLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading sales…</span>
      <div className="skeleton h-9 w-32" aria-hidden />
      <div className="skeleton h-[24rem]" aria-hidden />
    </div>
  );
}
