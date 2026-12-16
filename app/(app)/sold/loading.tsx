export default function SoldLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-6" role="status">
      <span className="sr-only">Loading sale form…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-56 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-full max-w-72" />
      </div>

      <div className="card space-y-4" aria-hidden>
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, key) => (
            <div key={key}>
              <div className="skeleton h-3 w-20" />
              <div className="skeleton mt-2 h-11 w-full rounded-lg" />
            </div>
          ))}
          <div className="sm:col-span-2">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton mt-2 h-11 w-full rounded-lg" />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <div className="skeleton h-4 w-56" />
          <div className="skeleton h-12 w-28 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
