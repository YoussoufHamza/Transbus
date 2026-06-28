import Link from "next/link";
import { Plus, CalendarDays, Clock, Play, CheckCircle, XCircle } from "lucide-react";
import { TripTable } from "@/components/admin/TripTable";
import { getAdminTrips } from "@/actions/trip.actions";
import { TRIP_STATUS_LABELS } from "@/lib/constants";

export const metadata = { title: "Gestion des Voyages | Admin" };

const STATUS_FILTER_OPTIONS = [
  { value: "ALL", label: "Tous", icon: CalendarDays },
  { value: "SCHEDULED", label: "Programmés", icon: CalendarDays },
  { value: "BOARDING", label: "Embarquement", icon: Clock },
  { value: "ONGOING", label: "En cours", icon: Play },
  { value: "COMPLETED", label: "Terminés", icon: CheckCircle },
  { value: "CANCELLED", label: "Annulés", icon: XCircle },
] as const;

interface Props {
  searchParams: {
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  };
}

export default async function VoyagesPage({ searchParams }: Props) {
  const { status = "ALL", dateFrom, dateTo } = searchParams;

  const result = await getAdminTrips({ status, dateFrom, dateTo });
  const trips = result.success ? result.data! : [];

  // Compter par statut
  const countAll = trips.length;
  const countByStatus = Object.fromEntries(
    Object.keys(TRIP_STATUS_LABELS).map((s) => [s, trips.filter((t) => t.status === s).length])
  );

  return (
    <div className="section-padding space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Gestion des Voyages</h1>
          <p className="mt-1 text-sm text-gray-500">
            {countAll} voyage{countAll > 1 ? "s" : ""}
            {status !== "ALL" ? ` filtrés par statut "${TRIP_STATUS_LABELS[status]?.label}"` : " au total"}
          </p>
        </div>
        <Link
          href="/admin/voyages/nouveau"
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Programmer un voyage
        </Link>
      </div>

      {/* Filtres par statut */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTER_OPTIONS.map(({ value, label, icon: Icon }) => {
          const count = value === "ALL" ? countAll : (countByStatus[value] ?? 0);
          const active = status === value;
          return (
            <Link
              key={value}
              href={`/admin/voyages?status=${value}${dateFrom ? `&dateFrom=${dateFrom}` : ""}${dateTo ? `&dateTo=${dateTo}` : ""}`}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-brand-700 text-white"
                  : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              <span
                className={`ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                  active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
                }`}
              >
                {count}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Filtres par date */}
      <form method="get" action="/admin/voyages" className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="status" value={status} />
        <div className="space-y-1">
          <label className="block text-xs font-medium text-gray-600">Du</label>
          <input
            name="dateFrom"
            type="date"
            defaultValue={dateFrom ?? ""}
            className="input-field h-9 py-1.5 text-sm"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-gray-600">Au</label>
          <input
            name="dateTo"
            type="date"
            defaultValue={dateTo ?? ""}
            className="input-field h-9 py-1.5 text-sm"
          />
        </div>
        <button
          type="submit"
          className="h-9 rounded-full border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Filtrer
        </button>
        {(dateFrom || dateTo) && (
          <Link
            href={`/admin/voyages?status=${status}`}
            className="h-9 flex items-center rounded-full px-4 text-xs font-semibold text-gray-400 hover:text-gray-700 transition-colors"
          >
            Réinitialiser
          </Link>
        )}
      </form>

      {!result.success && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.error}
        </div>
      )}

      <TripTable trips={trips} />
    </div>
  );
}
