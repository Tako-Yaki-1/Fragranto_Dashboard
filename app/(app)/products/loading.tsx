export default function ProductsLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading products…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-40 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-64" />
      </div>

      <div className="card flex min-h-14 items-center gap-2" aria-hidden>
        <div className="skeleton size-5 rounded-full" />
        <div className="skeleton h-6 w-36" />
        <div className="skeleton ml-auto size-5 rounded-full" />
      </div>

      <div className="skeleton h-11 rounded-lg" aria-hidden />

      <div className="space-y-4" aria-hidden>
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="card">
            <div className="flex items-center gap-3">
              <div className="skeleton size-12 shrink-0 rounded-xl sm:size-16" />
              <div className="min-w-0 flex-1">
                <div className="skeleton h-6 w-40 sm:h-7 sm:w-48" />
                <div className="skeleton mt-2 h-3 w-24" />
                <div className="skeleton mt-2 h-3 w-20 sm:hidden" />
              </div>
              <div className="hidden shrink-0 items-center gap-3 sm:flex">
                <div className="space-y-1.5">
                  <div className="skeleton ml-auto h-6 w-24" />
                  <div className="skeleton ml-auto h-3 w-20" />
                </div>
                <div className="skeleton size-5 rounded-full" />
              </div>
              <div className="skeleton size-5 shrink-0 rounded-full sm:hidden" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
