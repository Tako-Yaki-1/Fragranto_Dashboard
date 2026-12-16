export default function SalesLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading sales…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-32 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-56" />
      </div>

      <div className="skeleton h-11 rounded-lg" aria-hidden />

      <div className="card !p-0 overflow-hidden" aria-hidden>
        <div className="hidden border-b border-line px-4 py-3 lg:block">
          <div className="skeleton h-3 w-24" />
        </div>
        <div className="divide-y divide-line">
          {[0, 1, 2, 3, 4].map((key) => (
            <div key={key} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-4 w-40" />
              <div className="skeleton h-4 w-10" />
              <div className="skeleton ml-auto h-4 w-20" />
              <div className="skeleton h-4 w-20" />
              <div className="skeleton h-4 w-20" />
              <div className="ml-auto flex gap-2">
                <div className="skeleton h-11 w-14 rounded-lg" />
                <div className="skeleton h-11 w-16 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
