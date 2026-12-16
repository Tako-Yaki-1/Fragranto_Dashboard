export default function ExpensesLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading expenses…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-36 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-44" />
      </div>

      <div className="card" aria-hidden>
        <div className="skeleton h-7 w-40" />
        <div className="mt-4 grid gap-2 sm:grid-cols-[8rem_1fr_11rem_auto]">
          {[0, 1, 2].map((key) => (
            <div key={key}>
              <div className="skeleton h-3 w-20" />
              <div className="skeleton mt-2 h-11 w-full rounded-lg" />
            </div>
          ))}
          <div className="flex items-end">
            <div className="skeleton h-11 w-full rounded-lg sm:w-32" />
          </div>
        </div>
      </div>

      <ul className="card divide-y divide-line" aria-hidden>
        {[0, 1, 2].map((key) => (
          <li key={key} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-4 min-w-0 flex-1" />
            <div className="skeleton h-4 w-16" />
            <div className="ml-auto flex gap-2">
              <div className="skeleton h-11 w-14 rounded-lg" />
              <div className="skeleton h-11 w-16 rounded-lg" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
