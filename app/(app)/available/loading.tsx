export default function AvailableLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading availability…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-44 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-52" />
      </div>

      <div className="card" aria-hidden>
        <div className="flex items-baseline justify-between gap-3">
          <div className="skeleton h-7 w-32" />
          <div className="skeleton h-3 w-32" />
        </div>
        <div className="mt-2 space-y-3">
          {[0, 1, 2].map((key) => (
            <div key={key} className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div className="skeleton mt-0.5 size-7 shrink-0 rounded-full" />
                <div className="min-w-0">
                  <div className="skeleton h-4 w-40 max-w-full" />
                  <div className="skeleton mt-1.5 h-3 w-24" />
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="skeleton h-4 w-16 rounded" />
                <div className="skeleton mt-1.5 ml-auto h-3 w-14" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="skeleton h-11 rounded-lg" aria-hidden />

      <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
        {[0, 1, 2, 3, 4, 5].map((key) => (
          <li key={key} className="card">
            <div className="flex items-start gap-3">
              <div className="skeleton size-24 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="skeleton h-6 w-36" />
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="skeleton h-3 w-12" />
                    <div className="skeleton size-5 rounded-full" />
                  </div>
                </div>
                <div className="skeleton mt-2 h-3 w-24" />
                <div className="skeleton mt-2 h-3 w-32" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
