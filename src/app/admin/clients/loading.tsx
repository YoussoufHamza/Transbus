export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-1.5">
        <div className="h-7 w-36 rounded-lg bg-gray-200" />
        <div className="h-4 w-40 rounded bg-gray-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="card p-5 flex items-center gap-4">
            <div className="h-11 w-11 rounded-xl bg-gray-200" />
            <div className="space-y-1.5">
              <div className="h-3 w-20 rounded bg-gray-200" />
              <div className="h-6 w-10 rounded-lg bg-gray-200" />
            </div>
          </div>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="divide-y divide-gray-50">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 w-32 rounded bg-gray-200" />
                <div className="h-3 w-40 rounded bg-gray-100" />
              </div>
              <div className="h-3 w-16 rounded bg-gray-100" />
              <div className="h-3 w-8 rounded bg-gray-100" />
              <div className="h-5 w-16 rounded-full bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
