import type { Metadata } from "next";
import { Search, MapPin, CalendarDays, AlertCircle, Bus } from "lucide-react";
import { TripSearchForm } from "@/components/voyages/TripSearchForm";
import { TripCard } from "@/components/voyages/TripCard";
import { getPublicTrips } from "@/actions/trip.actions";
import { APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Rechercher un voyage — ${APP_NAME}`,
  description: "Trouvez votre prochain trajet de bus parmi nos destinations en Tchad.",
};

interface Props {
  searchParams: {
    origin?: string;
    destination?: string;
    date?: string;
  };
}

export default async function VoyagesPage({ searchParams }: Props) {
  const { origin, destination, date } = searchParams;
  const hasSearch = !!(origin && destination && date);

  let trips = null;
  let fetchError: string | null = null;

  if (hasSearch) {
    const result = await getPublicTrips({ origin, destination, date });
    if (result.success) trips = result.data!;
    else fetchError = result.error ?? "Erreur lors de la recherche.";
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header avec formulaire de recherche */}
      <div className="bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-4 pb-8 pt-10">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              {hasSearch
                ? `${origin} → ${destination}`
                : "Rechercher un voyage"}
            </h1>
            {hasSearch && date && (
              <p className="mt-1 text-sm text-white/60">
                {new Intl.DateTimeFormat("fr-FR", {
                  weekday: "long", day: "numeric", month: "long", year: "numeric",
                }).format(new Date(date))}
              </p>
            )}
          </div>

          <TripSearchForm
            defaultOrigin={origin}
            defaultDestination={destination}
            defaultDate={date}
          />
        </div>
      </div>

      {/* Résultats */}
      <div className="mx-auto max-w-5xl px-4 py-8">
        {!hasSearch ? (
          /* État initial — aucune recherche */
          <EmptySearch />
        ) : fetchError ? (
          <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-5 py-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {fetchError}
          </div>
        ) : trips && trips.length === 0 ? (
          /* Recherche sans résultat */
          <NoResults origin={origin!} destination={destination!} date={date!} />
        ) : trips && trips.length > 0 ? (
          /* Résultats */
          <div>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-700">
                <span className="text-brand-700">{trips.length}</span>{" "}
                voyage{trips.length > 1 ? "s" : ""} disponible{trips.length > 1 ? "s" : ""}
              </p>
              <p className="text-xs text-gray-400">Triés par heure de départ</p>
            </div>

            <div className="space-y-4">
              {trips.map((trip, i) => (
                <TripCard key={trip.id} trip={trip} highlighted={i === 0} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ─── Empty states ──────────────────────────────────────────────────────────────

function EmptySearch() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50">
        <Search className="h-10 w-10 text-brand-600" />
      </div>
      <h2 className="mb-2 text-xl font-extrabold text-gray-900">
        Trouvez votre prochain voyage
      </h2>
      <p className="max-w-md text-sm text-gray-500">
        Sélectionnez votre ville de départ, votre destination et la date souhaitée
        pour voir les voyages disponibles.
      </p>

      {/* Suggestions de trajets populaires */}
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {POPULAR_ROUTES.map(({ origin, destination }) => (
          <a
            key={`${origin}-${destination}`}
            href={`/voyages?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&date=${new Date().toISOString().split("T")[0]}`}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left hover:border-brand-300 hover:bg-brand-50 transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100">
              <Bus className="h-4 w-4 text-gray-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {origin} → {destination}
              </p>
              <p className="text-xs text-gray-400">Trajet populaire</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

function NoResults({
  origin,
  destination,
  date,
}: {
  origin: string;
  destination: string;
  date: string;
}) {
  const formattedDate = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long",
  }).format(new Date(date));

  // Suggérer la date du lendemain
  const tomorrow = new Date(date);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  return (
    <div className="flex flex-col items-center py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100">
        <CalendarDays className="h-10 w-10 text-gray-400" />
      </div>
      <h2 className="mb-2 text-xl font-extrabold text-gray-900">
        Aucun voyage disponible
      </h2>
      <p className="mb-6 max-w-sm text-sm text-gray-500">
        Aucun voyage{" "}
        <span className="font-semibold text-gray-700">
          {origin} → {destination}
        </span>{" "}
        n'est disponible le{" "}
        <span className="font-semibold text-gray-700">{formattedDate}</span>.
      </p>

      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <a
          href={`/voyages?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&date=${tomorrowStr}`}
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
        >
          <CalendarDays className="h-4 w-4" />
          Essayer le lendemain
        </a>
        <a
          href="/voyages"
          className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <MapPin className="h-4 w-4" />
          Modifier la recherche
        </a>
      </div>
    </div>
  );
}

const POPULAR_ROUTES = [
  { origin: "N'Djamena", destination: "Abéché" },
  { origin: "N'Djamena", destination: "Moundou" },
  { origin: "N'Djamena", destination: "Sarh" },
  { origin: "Moundou", destination: "Douala" },
  { origin: "N'Djamena", destination: "Maroua" },
  { origin: "Douala", destination: "Yaoundé" },
];
