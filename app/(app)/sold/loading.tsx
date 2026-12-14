export default function SoldLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-6" role="status">
      <span className="sr-only">Loading sale form…</span>
      <div className="skeleton h-9 w-56" aria-hidden />
      <div className="skeleton h-[21rem]" aria-hidden />
    </div>
  );
}
