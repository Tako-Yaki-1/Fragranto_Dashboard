export default function ProductsLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading products…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-40 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-64" />
      </div>

      <div className="card" aria-hidden>
        <div className="skeleton h-7 w-44" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {[0, 1].map((key) => (
            <div key={key}>
              <div className="skeleton h-3 w-20" />
              <div className="skeleton mt-2 h-11 w-full rounded-lg" />
            </div>
          ))}
          <div className="sm:col-span-2">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton mt-2 h-11 w-full rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <div className="skeleton h-3 w-28" />
            <div className="mt-2 flex items-center gap-3">
              <div className="skeleton size-16 rounded-lg" />
              <div className="skeleton h-11 w-32 rounded-lg" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="skeleton h-11 w-32 rounded-lg" />
          </div>
        </div>
      </div>

      <div className="skeleton h-11 rounded-lg" aria-hidden />

      <div className="space-y-4" aria-hidden>
        {[0, 1].map((key) => (
          <div key={key} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="skeleton size-16 shrink-0 rounded-lg" />
                <div>
                  <div className="skeleton h-7 w-48" />
                  <div className="skeleton mt-2 h-3 w-24" />
                  <div className="skeleton mt-2 h-3 w-40" />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="skeleton h-11 w-24 rounded-lg" />
                <div className="skeleton h-11 w-20 rounded-lg" />
              </div>
            </div>
            <div className="mt-5 space-y-3">
              <div className="skeleton h-3 w-28" />
              <div className="flex items-center justify-between gap-3">
                <div className="skeleton h-4 w-40" />
                <div className="skeleton h-11 w-24 rounded-lg" />
              </div>
              <div className="skeleton h-3 w-24" />
              <div className="flex items-center justify-between gap-3">
                <div className="skeleton h-4 w-48" />
                <div className="skeleton h-11 w-24 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
