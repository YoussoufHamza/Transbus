import Link from "next/link";
import { Plus, Users, UserCheck, UserX, Clock } from "lucide-react";
import { DriverTable } from "@/components/admin/DriverTable";
import { getDrivers } from "@/actions/driver.actions";

export const metadata = { title: "Gestion des Chauffeurs | Admin" };

export default async function ChauffeursPage() {
  const result = await getDrivers();
  const drivers = result.success ? result.data! : [];

  const stats = {
    total: drivers.length,
    available: drivers.filter((d) => d.isAvailable && d.user.isActive).length,
    unavailable: drivers.filter((d) => !d.isAvailable && d.user.isActive).length,
    inactive: drivers.filter((d) => !d.user.isActive).length,
    withNextTrip: drivers.filter((d) => d.nextTrip !== null).length,
  };

  return (
    <div className="section-padding space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Gestion des Chauffeurs</h1>
          <p className="mt-1 text-sm text-gray-500">
            {stats.total} chauffeur{stats.total > 1 ? "s" : ""} enregistré
            {stats.total > 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/admin/chauffeurs/nouveau"
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nouveau chauffeur
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          {
            label: "Disponibles",
            value: stats.available,
            icon: UserCheck,
            color: "text-green-600 bg-green-50 border-green-100",
          },
          {
            label: "Indisponibles",
            value: stats.unavailable,
            icon: UserX,
            color: "text-orange-600 bg-orange-50 border-orange-100",
          },
          {
            label: "En mission",
            value: stats.withNextTrip,
            icon: Clock,
            color: "text-blue-600 bg-blue-50 border-blue-100",
          },
          {
            label: "Désactivés",
            value: stats.inactive,
            icon: Users,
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

      <DriverTable drivers={drivers} />
    </div>
  );
}
