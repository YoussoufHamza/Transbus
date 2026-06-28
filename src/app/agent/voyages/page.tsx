import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth-helpers";
import { getPublicTrips } from "@/actions/trip.actions";
import { formatDate, formatPrice, formatDuration } from "@/lib/utils";
import { ALGERIAN_WILAYAS } from "@/lib/constants";
import { MapPin, Clock, Bus, Users, ArrowRight, Search, ChevronRight } from "lucide-react";
import type { PublicTrip } from "@/actions/trip.actions";

export const metadata: Metadata = { title: "Rechercher un voyage — Agent" };

interface Props {
  searchParams: { origin?: string; destination?: string; date?: string };
}

export default async function AgentVoyagesPage({ searchParams }: Props) {
  await requireRole("AGENT");

  const { origin = "", destination = "", date = "" } = searchParams;
  const hasSearch = !!(origin && destination && date);

  let trips: PublicTrip[] = [];
  if (hasSearch) {
    const result = await getPublicTrips({ origin, destination, date });
    if (result.success) trips = result.data;
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Rechercher un voyage</h1>
        <p className="mt-0.5 text-sm text-gray-500">Sélectionnez un voyage puis choisissez une place pour le client.</p>
      </div>

      {/* Formulaire de recherche */}
      <form method="get" action="/agent/voyages" className="card p-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Ville de départ</label>
            <select name="origin" defaultValue={origin} className="input-field" required>
              <option value="">— Choisir —</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Ville d'arrivée</label>
            <select name="destination" defaultValue={destination} className="input-field" required>
              <option value="">— Choisir —</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Date de départ</label>
            <input
              type="date"
              name="date"
              defaultValue={date || today}
              min={today}
              className="input-field"
              required
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-600 py-2.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors"
            >
              <Search className="h-4 w-4" />
              Rechercher
            </button>
          </div>
        </div>
      </form>

      {/* Résultats */}
      {!hasSearch ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50">
            <Bus className="h-8 w-8 text-amber-600" />
          </div>
          <h3 className="font-bold text-gray-700">Sélectionnez un trajet</h3>
          <p className="mt-1 text-sm text-gray-400">
            Choisissez le départ, l'arrivée et la date pour voir les voyages disponibles.
          </p>
        </div>
      ) : trips && trips.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <MapPin className="mb-3 h-10 w-10 text-gray-200" />
          <h3 className="font-bold text-gray-700">Aucun voyage disponible</h3>
          <p className="mt-1 text-sm text-gray-400">
            Pas de voyage {origin} → {destination} pour le {new Date(date + "T00:00:00").toLocaleDateString("fr-DZ", { dateStyle: "long" })}.
          </p>
        </div>
      ) : trips && trips.length > 0 ? (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-gray-600">
            {trips.length} voyage{trips.length > 1 ? "s" : ""} disponible{trips.length > 1 ? "s" : ""}
            {" "}— {origin} → {destination}
          </p>

          {trips.map((trip) => {
            const dep = new Date(trip.departureTime);
            const arr = trip.arrivalTime ? new Date(trip.arrivalTime) : null;
            const durationMins = arr
              ? Math.round((arr.getTime() - dep.getTime()) / 60000)
              : trip.route.duration ?? null;
            const urgency =
              trip.availableSeats <= 3
                ? "text-red-600"
                : trip.availableSeats <= 8
                ? "text-orange-500"
                : "text-green-600";

            return (
              <Link
                key={trip.id}
                href={`/agent/voyages/${trip.id}`}
                className="card flex items-center gap-5 p-5 hover:border-amber-200 hover:shadow-sm transition-all group"
              >
                {/* Horaires */}
                <div className="flex shrink-0 flex-col items-center text-center">
                  <p className="text-xl font-extrabold text-gray-900 tabular-nums">
                    {new Intl.DateTimeFormat("fr-DZ", { hour: "2-digit", minute: "2-digit" }).format(dep)}
                  </p>
                  {durationMins && (
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-gray-400">
                      <Clock className="h-3 w-3" />
                      {formatDuration(durationMins)}
                    </p>
                  )}
                  {arr && (
                    <p className="text-sm font-semibold text-gray-500 tabular-nums">
                      {new Intl.DateTimeFormat("fr-DZ", { hour: "2-digit", minute: "2-digit" }).format(arr)}
                    </p>
                  )}
                </div>

                {/* Trajet */}
                <div className="flex flex-1 items-center gap-2 min-w-0">
                  <span className="text-sm font-bold text-gray-700 shrink-0">{trip.route.origin}</span>
                  <div className="h-px flex-1 bg-gray-200" />
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                  <div className="h-px flex-1 bg-gray-200" />
                  <span className="text-sm font-bold text-gray-700 shrink-0">{trip.route.destination}</span>
                </div>

                {/* Bus + places */}
                <div className="shrink-0 hidden text-right sm:block">
                  <p className="text-xs text-gray-500 flex items-center gap-1 justify-end">
                    <Bus className="h-3 w-3" />
                    {trip.bus.brand} {trip.bus.model}
                  </p>
                  <p className={`mt-0.5 flex items-center justify-end gap-1 text-xs font-bold ${urgency}`}>
                    <Users className="h-3 w-3" />
                    {trip.availableSeats} places libres
                  </p>
                </div>

                {/* Prix */}
                <div className="shrink-0 text-right">
                  {trip.discountPrice ? (
                    <>
                      <p className="text-xs text-gray-400 line-through">{formatPrice(trip.price)}</p>
                      <p className="text-lg font-extrabold text-green-700">{formatPrice(trip.discountPrice)}</p>
                    </>
                  ) : (
                    <p className="text-lg font-extrabold text-gray-900">{formatPrice(trip.price)}</p>
                  )}
                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-gray-300 group-hover:text-amber-600 transition-colors" />
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
