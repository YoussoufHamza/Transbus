export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-1">
        <div className="h-7 w-36 rounded-lg bg-gray-200" />
        <div className="h-4 w-56 rounded bg-gray-100" />
      </div>
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="card overflow-hidden flex">
            <div className="w-2 bg-gray-200 shrink-0" />
            <div className="flex-1 p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="h-5 w-52 rounded-lg bg-gray-200" />
                  <div className="h-4 w-36 rounded bg-gray-100" />
                </div>
                <div className="h-16 w-16 rounded-lg bg-gray-100" />
              </div>
              <div className="h-px bg-gray-100" />
              <div className="flex flex-wrap gap-4">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="space-y-1">
                    <div className="h-3 w-14 rounded bg-gray-100" />
                    <div className="h-4 w-20 rounded bg-gray-200" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
