import Link from "next/link";
import { Plus, Bus, Wrench, CheckCircle, XCircle } from "lucide-react";
import { BusTable } from "@/components/admin/BusTable";
import { getBuses } from "@/actions/bus.actions";

export const metadata = { title: "Gestion des Bus | Admin" };

export default async function BusPage() {
  const result = await getBuses();
  const buses = result.success ? result.data! : [];

  const stats = {
    total: buses.length,
    available: buses.filter((b) => b.status === "AVAILABLE").length,
    maintenance: buses.filter((b) => b.status === "MAINTENANCE").length,
    unavailable: buses.filter((b) => b.status === "UNAVAILABLE").length,
    onTrip: buses.filter((b) => b.status === "ON_TRIP").length,
    totalSeats: buses.reduce((acc, b) => acc + b._count.seats, 0),
  };

  return (
    <div className="section-padding space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Gestion des Bus</h1>
          <p className="mt-1 text-sm text-gray-500">
            {stats.total} bus · {stats.totalSeats} places actives au total
          </p>
        </div>
        <Link
          href="/admin/bus/nouveau"
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nouveau bus
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          {
            label: "Disponibles",
            value: stats.available,
            icon: CheckCircle,
            color: "text-green-600 bg-green-50 border-green-100",
          },
          {
            label: "En voyage",
            value: stats.onTrip,
            icon: Bus,
            color: "text-blue-600 bg-blue-50 border-blue-100",
          },
          {
            label: "Maintenance",
            value: stats.maintenance,
            icon: Wrench,
            color: "text-yellow-600 bg-yellow-50 border-yellow-100",
          },
          {
            label: "Indisponibles",
            value: stats.unavailable,
            icon: XCircle,
            color: "text-red-600 bg-red-50 border-red-100",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className={`flex items-center gap-3 rounded-2xl border p-4 ${color}`}>
            <div className="shrink-0">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xl font-extrabold">{value}</p>
              <p className="text-xs font-medium opacity-75">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {!result.success && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.error}
        </div>
      )}

      <BusTable buses={buses} />
    </div>
  );
}
