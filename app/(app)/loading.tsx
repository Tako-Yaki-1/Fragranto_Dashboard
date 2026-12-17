export default function DashboardLoading() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading dashboard…</span>
      <div className="skeleton h-9 w-44 sm:h-10" aria-hidden />

      {[0, 1].map((section) => (
        <div key={section} aria-hidden>
          <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <div className="skeleton h-7 w-32" />
              <div className="skeleton h-3 w-20" />
            </div>
            {section === 0 && <div className="skeleton h-4 w-24" />}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            {Array.from({ length: section === 0 ? 6 : 5 }, (_, key) => (
              <div key={key} className="card">
                <div className="skeleton h-3 w-24" />
                <div className="skeleton mt-3 h-7 w-16 xl:h-9" />
                <div className="skeleton mt-2 h-3 w-28" />
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="grid gap-6 xl:grid-cols-3" aria-hidden>
        <div className="card xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="skeleton h-7 w-44" />
            <div className="skeleton h-14 w-56 rounded-lg" />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-4">
              <div className="skeleton h-3 w-16" />
              <div className="skeleton h-3 w-20" />
            </div>
            <div className="skeleton h-14 w-44 rounded-lg" />
          </div>
          <div className="skeleton mt-2 h-[16.5rem] sm:h-80" />
        </div>

        <div className="min-w-0 xl:relative">
          <div className="card flex flex-col xl:absolute xl:inset-0">
            <div className="flex shrink-0 items-baseline justify-between gap-3">
              <div className="skeleton h-7 w-24" />
              <div className="skeleton h-11 w-20 rounded-lg" />
            </div>
            <div className="mt-2 flex-1 space-y-4 xl:min-h-0 xl:overflow-hidden">
              {Array.from({ length: 8 }, (_, key) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <div className="skeleton h-4 w-36" />
                  <div className="flex items-center gap-2">
                    <div className="skeleton h-5 w-20 rounded-full" />
                    <div className="skeleton h-9 w-10 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
