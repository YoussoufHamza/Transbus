export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-1.5">
        <div className="h-7 w-56 rounded-lg bg-gray-200" />
        <div className="h-4 w-40 rounded bg-gray-100" />
      </div>
      <div className="flex gap-2">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-8 w-24 rounded-full bg-gray-100" />
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="border-b border-gray-100 bg-gray-50 p-4">
          <div className="flex gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-3 w-16 rounded bg-gray-200" />
            ))}
          </div>
        </div>
        <div className="divide-y divide-gray-50">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-3">
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 w-32 rounded bg-gray-200" />
                <div className="h-3 w-20 rounded bg-gray-100" />
              </div>
              <div className="h-3 w-28 rounded bg-gray-100" />
              <div className="h-3 w-20 rounded bg-gray-100" />
              <div className="h-3 w-10 rounded bg-gray-100" />
              <div className="h-3 w-16 rounded bg-gray-100" />
              <div className="h-5 w-20 rounded-full bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
