import Link from "next/link";
import {
  Clock, MapPin, Bus, ArrowRight, Wifi, Wind, Tv2, Plug, Coffee,
  ChevronRight, Users,
} from "lucide-react";
import { formatPrice, formatDuration } from "@/lib/utils";
import type { PublicTrip } from "@/actions/trip.actions";

// Icônes pour les commodités
const AMENITY_ICONS: Record<string, React.ElementType> = {
  "WiFi": Wifi,
  "Climatisation": Wind,
  "TV": Tv2,
  "Prises 220V": Plug,
  "Snacks": Coffee,
  "USB": Plug,
};

function formatTime(date: Date | string): string {
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(
    new Date(date)
  );
}

function formatDayDate(date: Date | string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(date));
}

function getTripDuration(dep: Date | string, arr: Date | string | null, routeDuration?: number | null): string | null {
  if (arr) {
    const mins = Math.round((new Date(arr).getTime() - new Date(dep).getTime()) / 60000);
    if (mins > 0) return formatDuration(mins);
  }
  if (routeDuration) return formatDuration(routeDuration);
  return null;
}

interface Props {
  trip: PublicTrip;
  highlighted?: boolean;
}

export function TripCard({ trip, highlighted = false }: Props) {
  const duration = getTripDuration(trip.departureTime, trip.arrivalTime, trip.route.duration);
  const hasDiscount = trip.discountPrice && trip.discountPrice < trip.price;

  const seatsUrgency =
    trip.availableSeats <= 3
      ? "red"
      : trip.availableSeats <= 10
      ? "orange"
      : "green";

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border bg-white transition-all hover:shadow-md ${
        highlighted
          ? "border-brand-300 shadow-sm shadow-brand-100"
          : "border-gray-200 hover:border-gray-300"
      }`}
    >
      {/* Badge "Meilleur prix" si discount */}
      {hasDiscount && (
        <div className="absolute right-4 top-0 rounded-b-xl bg-green-600 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
          Meilleur prix
        </div>
      )}

      <div className="p-5">
        {/* Ligne 1 — Trajet + Horaires */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Origine / Destination */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="text-center shrink-0">
              <p className="text-xl font-extrabold text-gray-900 leading-none">
                {formatTime(trip.departureTime)}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-400">
                {formatDayDate(trip.departureTime)}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-gray-700">
                <MapPin className="h-3 w-3 text-brand-600 shrink-0" />
                {trip.route.origin}
              </p>
            </div>

            {/* Timeline */}
            <div className="flex flex-1 flex-col items-center px-3 min-w-0">
              {duration && (
                <span className="mb-1 text-[10px] font-semibold text-gray-400 whitespace-nowrap">
                  {duration}
                </span>
              )}
              <div className="flex w-full items-center gap-1">
                <div className="h-2 w-2 shrink-0 rounded-full border-2 border-brand-600 bg-white" />
                <div className="h-px flex-1 bg-gradient-to-r from-brand-300 to-accent-300" />
                {trip.status === "BOARDING" && (
                  <span className="shrink-0 rounded-full bg-yellow-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-yellow-700">
                    Embarq.
                  </span>
                )}
                <div className="h-px flex-1 bg-gradient-to-r from-accent-300 to-brand-300" />
                <div className="h-2 w-2 shrink-0 rounded-full border-2 border-accent-500 bg-white" />
              </div>
              {trip.route.distance && (
                <span className="mt-1 text-[10px] text-gray-400">
                  {trip.route.distance} km
                </span>
              )}
            </div>

            <div className="text-center shrink-0">
              {trip.arrivalTime ? (
                <>
                  <p className="text-xl font-extrabold text-gray-900 leading-none">
                    {formatTime(trip.arrivalTime)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-400">
                    {formatDayDate(trip.arrivalTime)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-gray-400 italic">Estimée</p>
              )}
              <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-gray-700">
                <MapPin className="h-3 w-3 text-accent-500 shrink-0" />
                {trip.route.destination}
              </p>
            </div>
          </div>

          {/* Prix */}
          <div className="flex items-center justify-between sm:flex-col sm:items-end sm:justify-start">
            <div className="text-right">
              {hasDiscount ? (
                <>
                  <p className="text-2xl font-extrabold text-green-700">
                    {formatPrice(trip.discountPrice!)}
                  </p>
                  <p className="text-xs text-gray-400 line-through">{formatPrice(trip.price)}</p>
                </>
              ) : (
                <p className="text-2xl font-extrabold text-gray-900">{formatPrice(trip.price)}</p>
              )}
              <p className="text-[10px] text-gray-400">par passager</p>
            </div>
          </div>
        </div>

        {/* Séparateur */}
        <div className="my-4 border-t border-dashed border-gray-100" />

        {/* Ligne 2 — Bus + Places + Commodités + CTA */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Bus */}
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Bus className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <span className="font-medium">
              {trip.bus.brand ? `${trip.bus.brand} ` : ""}{trip.bus.model}
            </span>
            {trip.bus.year && (
              <span className="text-gray-400">({trip.bus.year})</span>
            )}
          </div>

          {/* Séparateur vertical */}
          <div className="h-4 w-px bg-gray-200" />

          {/* Places */}
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 shrink-0 text-gray-400" />
            <span
              className={`text-xs font-bold ${
                seatsUrgency === "red"
                  ? "text-red-600"
                  : seatsUrgency === "orange"
                  ? "text-orange-600"
                  : "text-green-700"
              }`}
            >
              {trip.availableSeats} place{trip.availableSeats > 1 ? "s" : ""} restante{trip.availableSeats > 1 ? "s" : ""}
            </span>
            {seatsUrgency === "red" && (
              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-bold text-red-600">
                Dernières places !
              </span>
            )}
          </div>

          {/* Commodités */}
          {trip.bus.amenities.length > 0 && (
            <>
              <div className="h-4 w-px bg-gray-200" />
              <div className="flex items-center gap-1.5">
                {trip.bus.amenities.slice(0, 4).map((amenity) => {
                  const Icon = AMENITY_ICONS[amenity];
                  return Icon ? (
                    <span
                      key={amenity}
                      title={amenity}
                      className="flex h-6 w-6 items-center justify-center rounded-lg bg-gray-50 text-gray-500 hover:bg-brand-50 hover:text-brand-600 transition-colors"
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span
                      key={amenity}
                      title={amenity}
                      className="rounded-full bg-gray-50 px-2 py-0.5 text-[10px] text-gray-500"
                    >
                      {amenity}
                    </span>
                  );
                })}
                {trip.bus.amenities.length > 4 && (
                  <span className="text-[10px] text-gray-400">
                    +{trip.bus.amenities.length - 4}
                  </span>
                )}
              </div>
            </>
          )}

          {/* Répartition classes */}
          <div className="ml-auto flex items-center gap-1.5">
            {trip.seatBreakdown.VIP > 0 && (
              <span className="rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                VIP ×{trip.seatBreakdown.VIP}
              </span>
            )}
            {trip.seatBreakdown.PREMIUM > 0 && (
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                Prem. ×{trip.seatBreakdown.PREMIUM}
              </span>
            )}
            {trip.seatBreakdown.STANDARD > 0 && (
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[10px] font-medium text-gray-600">
                Std ×{trip.seatBreakdown.STANDARD}
              </span>
            )}
          </div>

          {/* CTA */}
          <Link
            href={`/voyages/${trip.id}`}
            className="ml-2 flex items-center gap-1.5 rounded-full bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800 transition-colors group-hover:gap-2.5"
          >
            Voir les détails
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
