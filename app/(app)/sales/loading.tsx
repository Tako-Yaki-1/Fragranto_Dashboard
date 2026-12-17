export default function SalesLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading sales…</span>
      <div aria-hidden>
        <div className="skeleton h-9 w-32 sm:h-10" />
        <div className="skeleton mt-2 h-4 w-56" />
      </div>

      <div className="skeleton h-11 rounded-lg" aria-hidden />

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1" aria-hidden>
        <div className="skeleton h-3 w-16" />
        <div className="skeleton h-3 w-52" />
      </div>

      <div className="card !p-0 overflow-x-auto" aria-hidden>
        <div className="lg:min-w-[46rem]">
          <div
            className={`hidden border-b border-line px-4 py-2 lg:grid lg:grid-cols-[7rem_1fr_3rem_7rem_7rem_8.5rem_8rem] lg:items-center lg:gap-3`}
          >
            {["w-12", "w-32", "w-4", "w-14", "w-14", "w-16", "w-10"].map((w, key) => (
              <div key={key} className={`skeleton h-3 ${w}`} />
            ))}
          </div>
          <div className="divide-y divide-line">
            {[0, 1, 2, 3, 4].map((key) => (
              <div
                key={key}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 lg:grid lg:grid-cols-[7rem_1fr_3rem_7rem_7rem_8.5rem_8rem] lg:items-center lg:gap-3"
              >
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-4 w-40" />
                <div className="skeleton h-4 w-6" />
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-4 w-20" />
                <div className="skeleton h-4 w-16" />
                <div className="ml-auto flex gap-2 lg:ml-0 lg:justify-self-end">
                  <div className="skeleton h-11 w-14 rounded-lg" />
                  <div className="skeleton h-11 w-16 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
