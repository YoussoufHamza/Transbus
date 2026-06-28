export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-1">
        <div className="h-7 w-44 rounded-lg bg-gray-200" />
        <div className="h-4 w-64 rounded bg-gray-100" />
      </div>
      {/* Filter tabs */}
      <div className="flex gap-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-9 w-24 rounded-full bg-gray-100" />
        ))}
      </div>
      {/* Cards */}
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="h-5 w-48 rounded-lg bg-gray-200" />
                <div className="h-4 w-32 rounded bg-gray-100" />
              </div>
              <div className="h-6 w-20 rounded-full bg-gray-100" />
            </div>
            <div className="h-px bg-gray-100" />
            <div className="flex items-center justify-between">
              <div className="flex gap-4">
                <div className="h-4 w-24 rounded bg-gray-100" />
                <div className="h-4 w-20 rounded bg-gray-100" />
              </div>
              <div className="h-5 w-28 rounded-lg bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
