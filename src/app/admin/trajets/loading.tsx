export default function Loading() {
  return (
    <div className="section-padding space-y-8 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-lg bg-gray-200" />
          <div className="h-4 w-52 rounded bg-gray-100" />
        </div>
        <div className="h-10 w-36 rounded-full bg-gray-200" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card p-4 space-y-2">
            <div className="h-6 w-10 rounded-lg bg-gray-200" />
            <div className="h-3 w-16 rounded bg-gray-100" />
          </div>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="border-b border-gray-100 px-4 py-3">
          <div className="h-9 w-full rounded-lg bg-gray-100" />
        </div>
        <div className="divide-y divide-gray-50">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              <div className="h-4 w-28 rounded bg-gray-200" />
              <div className="h-4 w-28 rounded bg-gray-200" />
              <div className="h-4 w-16 rounded bg-gray-100" />
              <div className="h-4 w-16 rounded bg-gray-100" />
              <div className="h-4 w-10 rounded bg-gray-100" />
              <div className="h-5 w-16 rounded-full bg-gray-100" />
              <div className="flex gap-1 ml-auto">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="h-8 w-8 rounded-lg bg-gray-100" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
