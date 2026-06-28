export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-1.5">
        <div className="h-7 w-48 rounded-lg bg-gray-200" />
        <div className="h-4 w-64 rounded bg-gray-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card p-5">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <div className="h-3 w-24 rounded bg-gray-200" />
                <div className="h-8 w-20 rounded-lg bg-gray-200" />
                <div className="h-3 w-32 rounded bg-gray-100" />
              </div>
              <div className="h-11 w-11 rounded-xl bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
      <div className="card p-6 space-y-4">
        <div className="h-5 w-48 rounded-lg bg-gray-200" />
        <div className="flex items-end gap-0.5 h-32">
          {[...Array(30)].map((_, i) => (
            <div key={i} className="flex-1 rounded-t-sm bg-gray-200" style={{ height: `${20 + Math.random() * 80}%` }} />
          ))}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="card p-6 space-y-3">
            <div className="h-4 w-40 rounded bg-gray-200" />
            {[...Array(5)].map((_, j) => (
              <div key={j} className="flex items-center gap-3">
                <div className="h-5 w-16 rounded-full bg-gray-100" />
                <div className="flex-1 h-2 rounded-full bg-gray-100" />
                <div className="h-4 w-12 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
