export default function AvailableLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading availability…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-44 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-52" />
      </div>

      <div className="skeleton h-11 rounded-lg" aria-hidden />

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden>
        {[0, 1, 2, 3, 4, 5].map((key) => (
          <li key={key} className="card">
            <div className="flex items-start gap-3">
              <div className="skeleton size-24 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <div className="skeleton h-6 w-36" />
                <div className="skeleton mt-2 h-3 w-24" />
                <div className="skeleton mt-2 h-3 w-32" />
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center justify-between gap-3">
                  <div className="skeleton h-4 w-20" />
                  <div className="flex gap-2">
                    <div className="skeleton h-4 w-16" />
                    <div className="skeleton h-5 w-20 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
