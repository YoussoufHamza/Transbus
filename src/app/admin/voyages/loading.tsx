export default function Loading() {
  return (
    <div className="section-padding space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-gray-200" />
          <div className="h-4 w-64 rounded bg-gray-100" />
        </div>
        <div className="h-10 w-36 rounded-full bg-gray-200" />
      </div>
      {/* Filter pills */}
      <div className="flex gap-2">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-9 w-24 rounded-full bg-gray-100" />
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="border-b border-gray-100 px-4 py-3">
          <div className="h-9 w-full rounded-lg bg-gray-100" />
        </div>
        <div className="divide-y divide-gray-50">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              <div className="space-y-1 w-28">
                <div className="h-4 w-full rounded bg-gray-200" />
                <div className="h-3 w-20 rounded bg-gray-100" />
              </div>
              <div className="space-y-1 w-24">
                <div className="h-3 w-full rounded bg-gray-200" />
                <div className="h-3 w-16 rounded bg-gray-100" />
              </div>
              <div className="h-4 w-20 rounded bg-gray-100" />
              <div className="h-4 w-28 rounded bg-gray-100" />
              <div className="h-4 w-28 rounded bg-gray-100" />
              <div className="flex-1" />
              <div className="h-6 w-24 rounded-full bg-gray-100" />
              <div className="h-8 w-8 rounded-lg bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
