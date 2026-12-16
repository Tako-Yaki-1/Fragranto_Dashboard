export default function SoldLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-6" role="status">
      <span className="sr-only">Loading sale form…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-56 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-72" />
      </div>

      <div className="card space-y-4" aria-hidden>
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((key) => (
            <div key={key}>
              <div className="skeleton h-3 w-20" />
              <div className="skeleton mt-2 h-11 w-full rounded-lg" />
            </div>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((key) => (
            <div key={key}>
              <div className="skeleton h-3 w-20" />
              <div className="skeleton mt-2 h-11 w-full rounded-lg" />
            </div>
          ))}
        </div>
        <div className="skeleton h-20 rounded-xl" />
        <div className="skeleton h-11 w-40 rounded-lg" />
      </div>
    </div>
  );
}
