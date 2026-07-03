import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, MapPin, Clock, Bus, Users, Tag } from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { getTripSeats } from "@/actions/trip.actions";
import { db } from "@/lib/db";
import { formatDate, formatPrice, formatDuration } from "@/lib/utils";
import { AgentSeatPicker } from "@/components/agent/AgentSeatPicker";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return { title: "Détails du voyage — Agent" };
}

export default async function AgentTripDetailPage({ params }: { params: { id: string } }) {
  await requireRole("AGENT");

  const [trip, seatsResult] = await Promise.all([
    db.trip.findUnique({
      where: { id: params.id },
      select: {
        id: true, departureTime: true, arrivalTime: true, status: true,
        price: true, discountPrice: true, notes: true,
        route: { select: { origin: true, destination: true, distance: true, duration: true } },
        bus: {
          select: {
            model: true, brand: true, plateNumber: true, capacity: true, amenities: true,
          },
        },
        _count: { select: { reservations: { where: { status: { in: ["CONFIRMED", "USED"] } } } } },
      },
    }),
    getTripSeats(params.id),
  ]);

  if (!trip) notFound();
  if (!seatsResult.success) notFound();

  const seats = seatsResult.data!;
  const dep = new Date(trip.departureTime);
  const arr = trip.arrivalTime ? new Date(trip.arrivalTime) : null;
  const durationMins = arr
    ? Math.round((arr.getTime() - dep.getTime()) / 60000)
    : trip.route.duration ?? null;

  const available = seats.filter((s) => !s.isReserved).length;
  const reserved = seats.filter((s) => s.isReserved).length;
  const isBookable = ["SCHEDULED", "BOARDING"].includes(trip.status);

  const occupancyPct = Math.round((reserved / seats.length) * 100);

  return (
    <div className="space-y-6">
      {/* Fil d'Ariane */}
      <div className="flex items-center gap-2 text-sm">
        <Link
          href="/agent/voyages"
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Recherche
        </Link>
        <span className="text-gray-300">/</span>
        <span className="font-medium text-gray-700">
          {trip.route.origin} → {trip.route.destination}
        </span>
      </div>

      {/* En-tête voyage */}
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-amber-700 to-amber-600 px-6 py-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Voyage</p>
              <h1 className="mt-1 text-2xl font-extrabold">
                {trip.route.origin} → {trip.route.destination}
              </h1>
              <p className="mt-1 text-sm text-white/70">
                {formatDate(dep, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
            <div className="text-right">
              {trip.discountPrice ? (
                <>
                  <p className="text-sm text-white/50 line-through">{formatPrice(trip.price)}</p>
                  <p className="text-2xl font-extrabold">{formatPrice(trip.discountPrice)}</p>
                </>
              ) : (
                <p className="text-2xl font-extrabold">{formatPrice(trip.price)}</p>
              )}
              <p className="text-xs text-white/60">par passager</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-3">
          {/* Horaires */}
          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <Clock className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Horaires</p>
              <p className="font-bold text-gray-900">
                {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(dep)}
                {arr && (
                  <> → {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(arr)}</>
                )}
              </p>
              {durationMins && (
                <p className="text-xs text-gray-500">{formatDuration(durationMins)}</p>
              )}
            </div>
          </div>

          {/* Bus */}
          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <Bus className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Bus</p>
              <p className="font-bold text-gray-900">
                {trip.bus.brand ? `${trip.bus.brand} ` : ""}{trip.bus.model}
              </p>
              <p className="font-mono text-xs text-gray-500">{trip.bus.plateNumber}</p>
            </div>
          </div>

          {/* Occupation */}
          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
            <Users className="h-5 w-5 shrink-0 text-amber-600" />
            <div className="flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Occupation</p>
              <p className="font-bold text-gray-900">{available} places libres</p>
              <div className="mt-1 h-1.5 w-full rounded-full bg-gray-200">
                <div
                  className={`h-1.5 rounded-full transition-all ${occupancyPct >= 90 ? "bg-red-500" : occupancyPct >= 70 ? "bg-orange-400" : "bg-green-500"}`}
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
              <p className="text-xs text-gray-400">{reserved}/{seats.length} réservées</p>
            </div>
          </div>
        </div>

        {trip.notes && (
          <div className="border-t border-gray-100 px-6 pb-4">
            <div className="rounded-lg bg-blue-50 px-4 py-2.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Info voyageur</p>
              <p className="mt-0.5 text-sm text-blue-800">{trip.notes}</p>
            </div>
          </div>
        )}
      </div>

      {/* Tarifs */}
      {trip.discountPrice && (
        <div className="flex items-center gap-2 rounded-xl border border-green-100 bg-green-50 px-4 py-3">
          <Tag className="h-4 w-4 shrink-0 text-green-600" />
          <p className="text-sm text-green-700">
            <strong>Tarif réduit actif</strong> — Prix agent : {formatPrice(trip.discountPrice)}{" "}
            <span className="text-green-600/70">(au lieu de {formatPrice(trip.price)})</span>
          </p>
        </div>
      )}

      {/* Plan des places */}
      {isBookable ? (
        <div className="card p-6">
          <h2 className="mb-5 text-base font-bold text-gray-900">Sélectionner une place et réserver</h2>
          <AgentSeatPicker
            tripId={trip.id}
            seats={seats}
            price={trip.price}
            discountPrice={trip.discountPrice}
          />
        </div>
      ) : (
        <div className="card flex items-center justify-center py-10 text-center">
          <div>
            <MapPin className="mx-auto mb-3 h-10 w-10 text-gray-200" />
            <p className="font-bold text-gray-700">Réservation non disponible</p>
            <p className="mt-1 text-sm text-gray-400">
              Ce voyage est en statut «{trip.status}» et ne peut plus être réservé.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
