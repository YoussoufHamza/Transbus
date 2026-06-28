export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-1">
        <div className="h-7 w-48 rounded-lg bg-gray-200" />
        <div className="h-4 w-56 rounded bg-gray-100" />
      </div>
      <div className="card p-5 space-y-3">
        <div className="h-4 w-36 rounded-lg bg-gray-200" />
        <div className="space-y-2">
          <div className="h-6 w-64 rounded-lg bg-gray-200" />
          <div className="flex gap-4">
            <div className="h-4 w-28 rounded bg-gray-100" />
            <div className="h-4 w-24 rounded bg-gray-100" />
          </div>
        </div>
        <div className="h-10 w-40 rounded-full bg-gray-200" />
      </div>
      <div className="space-y-3">
        <div className="h-5 w-32 rounded-lg bg-gray-200" />
        {[...Array(2)].map((_, i) => (
          <div key={i} className="card p-5 space-y-2">
            <div className="h-5 w-48 rounded-lg bg-gray-200" />
            <div className="flex gap-4">
              <div className="h-4 w-32 rounded bg-gray-100" />
              <div className="h-4 w-28 rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
