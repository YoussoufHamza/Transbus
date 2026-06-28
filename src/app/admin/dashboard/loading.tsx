export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-gray-200" />
          <div className="h-4 w-64 rounded bg-gray-100" />
        </div>
        <div className="flex gap-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-8 w-24 rounded-lg bg-gray-100" />
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card p-5">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <div className="h-3 w-24 rounded bg-gray-200" />
                <div className="h-8 w-16 rounded-lg bg-gray-200" />
                <div className="h-3 w-32 rounded bg-gray-100" />
              </div>
              <div className="h-11 w-11 rounded-xl bg-gray-200" />
            </div>
          </div>
        ))}
      </div>

      {/* Status cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="card p-4 space-y-2">
            <div className="h-1.5 w-8 rounded-full bg-gray-200" />
            <div className="h-7 w-10 rounded-lg bg-gray-200" />
            <div className="h-3 w-20 rounded bg-gray-100" />
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="card p-6 space-y-4">
            <div className="flex justify-between">
              <div className="space-y-1">
                <div className="h-3 w-24 rounded bg-gray-200" />
                <div className="h-5 w-32 rounded-lg bg-gray-200" />
              </div>
              <div className="h-6 w-20 rounded-lg bg-gray-200" />
            </div>
            <div className="flex items-end gap-1.5 h-20">
              {[...Array(7)].map((_, j) => (
                <div
                  key={j}
                  className="flex-1 rounded-t-sm bg-gray-200"
                  style={{ height: `${30 + Math.sin(j) * 20}px` }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="h-5 w-40 rounded-lg bg-gray-200" />
              <div className="h-4 w-16 rounded bg-gray-100" />
            </div>
            <div className="divide-y divide-gray-50">
              {[...Array(6)].map((_, j) => (
                <div key={j} className="flex items-center gap-3 px-5 py-3">
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-32 rounded bg-gray-200" />
                    <div className="h-3 w-48 rounded bg-gray-100" />
                  </div>
                  <div className="h-5 w-16 rounded-full bg-gray-100" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
