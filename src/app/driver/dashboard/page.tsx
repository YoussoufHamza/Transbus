import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatDate, formatDuration } from "@/lib/utils";
import { TRIP_STATUS_LABELS } from "@/lib/constants";
import { Badge } from "@/components/ui/Badge";
import { TripStatusButton } from "@/components/driver/TripStatusButton";
import Link from "next/link";
import {
  CalendarDays, MapPin, Bus, Users, Clock, ArrowRight, ChevronRight,
} from "lucide-react";

export const metadata: Metadata = { title: "Mes voyages — Chauffeur" };

export default async function DriverDashboardPage() {
  const session = await requireRole("DRIVER");

  const driverProfile = await db.driverProfile.findUnique({
    where: { userId: session.user.id as string },
    select: { id: true, licenseNumber: true, totalTrips: true },
  });

  if (!driverProfile) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Bus className="mb-4 h-12 w-12 text-gray-200" />
        <h2 className="font-bold text-gray-700">Profil non configuré</h2>
        <p className="mt-1 text-sm text-gray-400">
          Contactez l'administrateur pour configurer votre profil chauffeur.
        </p>
      </div>
    );
  }

  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const allTrips = await db.trip.findMany({
    where: {
      driverProfileId: driverProfile.id,
      status: { not: "CANCELLED" },
      departureTime: { gte: yesterday },
    },
    orderBy: { departureTime: "asc" },
    include: {
      route: true,
      bus: { select: { plateNumber: true, model: true, brand: true, capacity: true } },
      _count: {
        select: {
          reservations: { where: { status: { in: ["CONFIRMED", "USED"] } } },
        },
      },
    },
  });

  const todayTrips = allTrips.filter(
    (t) => new Date(t.departureTime) >= todayStart && new Date(t.departureTime) <= todayEnd
  );
  const activeTrips = allTrips.filter((t) =>
    ["BOARDING", "ONGOING"].includes(t.status)
  );
  const upcomingTrips = allTrips.filter(
    (t) => t.status === "SCHEDULED" && new Date(t.departureTime) > todayEnd
  );

  // Voyage en cours / embarquement prioritaire
  const priorityTrip = activeTrips[0] ?? todayTrips.find((t) => t.status === "SCHEDULED");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">
          Bonjour, {session.user.name?.split(" ")[0]}
        </h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Permis : <span className="font-mono">{driverProfile.licenseNumber}</span>
          {" · "}
          {driverProfile.totalTrips} voyage{driverProfile.totalTrips !== 1 ? "s" : ""} effectué{driverProfile.totalTrips !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Voyage actif — si en cours ou en embarquement */}
      {priorityTrip && ["BOARDING", "ONGOING"].includes(priorityTrip.status) && (
        <div className="rounded-xl border-2 border-green-200 bg-green-50 p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-green-600">
            {priorityTrip.status === "BOARDING" ? "🚏 Embarquement en cours" : "🚌 Voyage en cours"}
          </p>
          <div className="mb-4 flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">
                {priorityTrip.route.origin} → {priorityTrip.route.destination}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-600">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDate(priorityTrip.departureTime, { timeStyle: "short", dateStyle: "short" })}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {priorityTrip._count.reservations} / {priorityTrip.bus.capacity} passagers
                </span>
                <span className="flex items-center gap-1">
                  <Bus className="h-3.5 w-3.5" />
                  {priorityTrip.bus.brand} {priorityTrip.bus.model}
                </span>
              </p>
            </div>
            <Link
              href={`/driver/voyages/${priorityTrip.id}`}
              className="flex items-center gap-2 rounded-full bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800 transition-colors"
            >
              Voir les détails
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <TripStatusButton tripId={priorityTrip.id} currentStatus={priorityTrip.status} />
        </div>
      )}

      {/* Voyages du jour */}
      <section>
        <h2 className="mb-4 text-base font-bold text-gray-900 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-green-700" />
          Aujourd'hui
          {todayTrips.length > 0 && (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
              {todayTrips.length}
            </span>
          )}
        </h2>

        {todayTrips.length === 0 ? (
          <div className="card flex items-center justify-center py-10 text-center">
            <div>
              <CalendarDays className="mx-auto mb-2 h-8 w-8 text-gray-200" />
              <p className="text-sm text-gray-400">Aucun voyage aujourd'hui.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {todayTrips.map((trip) => (
              <TripCard key={trip.id} trip={trip} showStatusButton />
            ))}
          </div>
        )}
      </section>

      {/* Prochains voyages */}
      {upcomingTrips.length > 0 && (
        <section>
          <h2 className="mb-4 text-base font-bold text-gray-900">Prochains voyages</h2>
          <div className="card overflow-hidden divide-y divide-gray-50">
            {upcomingTrips.map((trip) => {
              const s = TRIP_STATUS_LABELS[trip.status];
              const dep = new Date(trip.departureTime);
              const durationMins = trip.route.duration ?? null;
              return (
                <Link
                  key={trip.id}
                  href={`/driver/voyages/${trip.id}`}
                  className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors group"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900">
                      {trip.route.origin} → {trip.route.destination}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(dep, { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                      {durationMins && (
                        <span>{formatDuration(durationMins)}</span>
                      )}
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {trip._count.reservations}/{trip.bus.capacity}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge color={s?.color as never ?? "gray"}>{s?.label ?? trip.status}</Badge>
                    <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-green-600 transition-colors" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

// ─── Sub-component ────────────────────────────────────────────────────────────

type TripWithCounts = {
  id: string;
  departureTime: Date;
  arrivalTime: Date | null;
  status: string;
  price: number;
  route: { origin: string; destination: string; distance: number | null; duration: number | null };
  bus: { plateNumber: string; model: string; brand: string | null; capacity: number };
  _count: { reservations: number };
};

function TripCard({ trip, showStatusButton }: { trip: TripWithCounts; showStatusButton?: boolean }) {
  const s = TRIP_STATUS_LABELS[trip.status];
  const dep = new Date(trip.departureTime);
  const arr = trip.arrivalTime ? new Date(trip.arrivalTime) : null;
  const durationMins = arr
    ? Math.round((arr.getTime() - dep.getTime()) / 60000)
    : trip.route.duration ?? null;

  const isActiveStatus = ["BOARDING", "ONGOING"].includes(trip.status);

  return (
    <div className={`card p-5 ${isActiveStatus ? "border-l-4 border-l-green-500" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <MapPin className="h-4 w-4 shrink-0 text-green-700" />
            {trip.route.origin}
            <ArrowRight className="h-4 w-4 text-gray-400" />
            {trip.route.destination}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {formatDate(dep, { timeStyle: "short", dateStyle: "short" })}
              {durationMins && <span className="text-xs text-gray-400">({formatDuration(durationMins)})</span>}
            </span>
            <span className="flex items-center gap-1.5">
              <Bus className="h-3.5 w-3.5" />
              {trip.bus.brand} {trip.bus.model} · <span className="font-mono">{trip.bus.plateNumber}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {trip._count.reservations}/{trip.bus.capacity} passagers
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge color={s?.color as never ?? "gray"}>{s?.label ?? trip.status}</Badge>
          <Link
            href={`/driver/voyages/${trip.id}`}
            className="flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-green-200 hover:text-green-700 transition-colors"
          >
            Passagers
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {showStatusButton && (
        <div className="mt-3 border-t border-gray-100 pt-3">
          <TripStatusButton tripId={trip.id} currentStatus={trip.status} />
        </div>
      )}
    </div>
  );
}
