export default function ProductsLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading products…</span>
      <div className="skeleton h-9 w-52" aria-hidden />
      <div className="skeleton h-[15rem]" aria-hidden />
      <div className="space-y-4" aria-hidden>
        <div className="skeleton h-[19rem]" />
        <div className="skeleton h-[19rem]" />
      </div>
    </div>
  );
}
