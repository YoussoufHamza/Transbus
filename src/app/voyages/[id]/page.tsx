import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowLeft, MapPin, Clock, Bus, Wifi, Wind, Tv2, Plug, Coffee,
  CheckCircle2, ArrowRight, AlertCircle, Info,
} from "lucide-react";
import { auth } from "@/auth";
import { getTripById, getTripSeats } from "@/actions/trip.actions";
import { formatDate, formatPrice, formatDuration } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { SeatPicker } from "@/components/voyages/SeatPicker";

// ─── Méta ────────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const result = await getTripById(params.id);
  if (!result.success || !result.data) return { title: "Voyage introuvable" };
  const { route } = result.data;
  return {
    title: `${route.origin} → ${route.destination} — Réservation`,
    description: `Voyagez de ${route.origin} à ${route.destination} avec Abou Hamama Trans. Choisissez votre place et réservez en ligne.`,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const AMENITY_INFO: Record<string, { icon: React.ElementType; label: string }> = {
  WiFi: { icon: Wifi, label: "WiFi" },
  Climatisation: { icon: Wind, label: "Climatisation" },
  TV: { icon: Tv2, label: "TV / Écran" },
  "Prises 220V": { icon: Plug, label: "Prises 220V" },
  USB: { icon: Plug, label: "Ports USB" },
  Snacks: { icon: Coffee, label: "Snacks & Boissons" },
};

function formatTime(date: Date | string) {
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(date));
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function TripDetailPage({ params }: { params: { id: string } }) {
  const [session, tripResult, seatsResult] = await Promise.all([
    auth(),
    getTripById(params.id),
    getTripSeats(params.id),
  ]);

  if (!tripResult.success || !tripResult.data) notFound();

  const trip = tripResult.data;
  const seats = seatsResult.success ? seatsResult.data! : [];

  // Statistiques
  const totalSeats = seats.length;
  const reservedSeats = seats.filter((s) => s.isReserved).length;
  const availableSeats = totalSeats - reservedSeats;

  const isCancelled = trip.status === "CANCELLED";
  const isCompleted = trip.status === "COMPLETED";
  const isBookable = !isCancelled && !isCompleted && availableSeats > 0;

  const duration =
    trip.arrivalTime
      ? Math.round((new Date(trip.arrivalTime).getTime() - new Date(trip.departureTime).getTime()) / 60000)
      : trip.route.duration ?? null;

  const effectivePrice = trip.discountPrice && trip.discountPrice < trip.price
    ? trip.discountPrice
    : trip.price;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-4 pb-8 pt-8">
        <div className="mx-auto max-w-5xl">
          <Link
            href="/voyages"
            className="mb-5 inline-flex items-center gap-2 text-sm text-white/70 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux résultats
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            {/* Infos principales */}
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {isCancelled && <Badge color="red">Annulé</Badge>}
                {isCompleted && <Badge color="gray">Terminé</Badge>}
                {trip.status === "BOARDING" && <Badge color="yellow">Embarquement</Badge>}
                {trip.status === "SCHEDULED" && <Badge color="green">Programmé</Badge>}
              </div>

              <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
                {trip.route.origin}
                <ArrowRight className="mx-2 inline h-6 w-6 text-white/40" />
                {trip.route.destination}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/70">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  Départ : <strong className="text-white">{formatTime(trip.departureTime)}</strong>
                  &nbsp;·&nbsp;
                  {formatDate(trip.departureTime, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </span>
                {trip.arrivalTime && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    Arrivée est. : <strong className="text-white">{formatTime(trip.arrivalTime)}</strong>
                  </span>
                )}
                {duration && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(duration)}
                  </span>
                )}
              </div>
            </div>

            {/* Prix */}
            <div className="shrink-0 rounded-2xl bg-white/10 px-6 py-4 text-center backdrop-blur-sm">
              {trip.discountPrice && trip.discountPrice < trip.price ? (
                <>
                  <p className="text-3xl font-extrabold text-white">{formatPrice(trip.discountPrice)}</p>
                  <p className="text-sm text-white/50 line-through">{formatPrice(trip.price)}</p>
                  <p className="text-xs font-semibold text-green-300">
                    -{Math.round((1 - trip.discountPrice / trip.price) * 100)}% de réduction
                  </p>
                </>
              ) : (
                <>
                  <p className="text-3xl font-extrabold text-white">{formatPrice(trip.price)}</p>
                  <p className="text-xs text-white/50">par passager</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Contenu ──────────────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-5xl px-4 py-8">
        {/* Alerte voyage non réservable */}
        {(isCancelled || isCompleted) && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-orange-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {isCancelled
              ? "Ce voyage a été annulé. Les réservations ne sont plus acceptées."
              : "Ce voyage est terminé. La réservation n'est plus disponible."}
          </div>
        )}
        {availableSeats === 0 && !isCancelled && !isCompleted && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            Ce voyage est complet. Aucune place disponible.
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-5">
          {/* ── Colonne gauche : plan des places ─────────────────────────── */}
          <div className="space-y-6 lg:col-span-3">
            {/* Carte Horaires */}
            <div className="card p-5">
              <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-500">
                Horaires
              </h2>
              <div className="flex items-center gap-3">
                {/* Départ */}
                <div className="text-center">
                  <p className="text-2xl font-extrabold text-gray-900 tabular-nums">
                    {formatTime(trip.departureTime)}
                  </p>
                  <p className="mt-0.5 flex items-center justify-center gap-1 text-xs font-semibold text-gray-600">
                    <MapPin className="h-3 w-3 text-brand-600" />
                    {trip.route.origin}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {formatDate(trip.departureTime, { dateStyle: "short" })}
                  </p>
                </div>

                {/* Ligne centrale */}
                <div className="flex flex-1 flex-col items-center">
                  {duration && (
                    <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                      <Clock className="h-3 w-3" />
                      {formatDuration(duration)}
                    </span>
                  )}
                  <div className="flex w-full items-center gap-0.5">
                    <div className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-brand-600 bg-white" />
                    <div className="h-px flex-1 bg-gradient-to-r from-brand-400 to-accent-400" />
                    <div className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-accent-500 bg-white" />
                  </div>
                  {trip.route.distance && (
                    <span className="mt-1 text-[10px] text-gray-400">{trip.route.distance} km</span>
                  )}
                </div>

                {/* Arrivée */}
                <div className="text-center">
                  {trip.arrivalTime ? (
                    <>
                      <p className="text-2xl font-extrabold text-gray-900 tabular-nums">
                        {formatTime(trip.arrivalTime)}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-gray-600">
                        <MapPin className="h-3 w-3 text-accent-500" />
                        {trip.route.destination}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {formatDate(trip.arrivalTime, { dateStyle: "short" })}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-medium italic text-gray-400">Estimée</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-gray-600">
                        <MapPin className="h-3 w-3 text-accent-500" />
                        {trip.route.destination}
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Plan des places */}
            <div className="card p-5">
              <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-500">
                {isBookable ? "Choisissez votre place" : "Plan des places"}
              </h2>

              {isBookable ? (
                <SeatPicker
                  tripId={trip.id}
                  seats={seats}
                  price={trip.price}
                  discountPrice={trip.discountPrice ?? null}
                  isLoggedIn={!!session?.user}
                  isBookable={isBookable}
                />
              ) : (
                /* Plan lecture seule si voyage non réservable */
                <ReadOnlySeatMap seats={seats} totalSeats={totalSeats} reservedSeats={reservedSeats} availableSeats={availableSeats} />
              )}
            </div>

            {/* Bus & équipements */}
            <div className="card p-5">
              <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-500">
                Bus &amp; Équipements
              </h2>

              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50">
                  <Bus className="h-6 w-6 text-brand-600" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">
                    {trip.bus.brand ? `${trip.bus.brand} ` : ""}
                    {trip.bus.model}
                  </p>
                  <p className="text-xs text-gray-500">
                    <span className="font-mono">{trip.bus.plateNumber}</span>
                    {trip.bus.year ? ` · ${trip.bus.year}` : ""}
                    {` · ${trip.bus.capacity} places`}
                  </p>
                </div>
              </div>

              {trip.bus.amenities.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {trip.bus.amenities.map((a) => {
                    const info = AMENITY_INFO[a];
                    const Icon = info?.icon ?? CheckCircle2;
                    return (
                      <div key={a} className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2">
                        <Icon className="h-4 w-4 shrink-0 text-brand-600" />
                        <span className="text-xs font-medium text-gray-700">{info?.label ?? a}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-400">Aucune commodité renseignée.</p>
              )}
            </div>

            {/* Notes */}
            {trip.notes && (
              <div className="card p-5">
                <div className="flex items-start gap-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <p className="text-sm text-gray-600">{trip.notes}</p>
                </div>
              </div>
            )}
          </div>

          {/* ── Colonne droite : récapitulatif ───────────────────────────── */}
          <div className="space-y-5 lg:col-span-2">
            {/* Récapitulatif disponibilité */}
            <div className="card p-5">
              <h2 className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-500">
                Disponibilité
              </h2>

              {/* Chiffres */}
              <div className="mb-4 grid grid-cols-3 divide-x divide-gray-100 rounded-xl border border-gray-100 bg-gray-50">
                <div className="py-3 text-center">
                  <p className="text-lg font-extrabold text-gray-900">{totalSeats}</p>
                  <p className="text-[11px] text-gray-500">Total</p>
                </div>
                <div className="py-3 text-center">
                  <p className="text-lg font-extrabold text-red-600">{reservedSeats}</p>
                  <p className="text-[11px] text-gray-500">Réservées</p>
                </div>
                <div className="py-3 text-center">
                  <p className="text-lg font-extrabold text-green-700">{availableSeats}</p>
                  <p className="text-[11px] text-gray-500">Libres</p>
                </div>
              </div>

              {/* Barre */}
              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className={`h-full rounded-full ${
                    availableSeats === 0 ? "bg-red-500" : availableSeats <= 5 ? "bg-orange-400" : "bg-green-500"
                  }`}
                  style={{ width: totalSeats > 0 ? `${(availableSeats / totalSeats) * 100}%` : "0%" }}
                />
              </div>

              {availableSeats > 0 && availableSeats <= 5 && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-center text-xs font-semibold text-red-600">
                  Dernières places disponibles !
                </p>
              )}
            </div>

            {/* Prix & garanties */}
            <div className="card p-5">
              <div className="mb-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Prix du billet
                </p>
                {trip.discountPrice && trip.discountPrice < trip.price ? (
                  <>
                    <p className="mt-1 text-3xl font-extrabold text-green-700">
                      {formatPrice(effectivePrice)}
                    </p>
                    <p className="text-sm text-gray-400 line-through">{formatPrice(trip.price)}</p>
                  </>
                ) : (
                  <p className="mt-1 text-3xl font-extrabold text-gray-900">{formatPrice(trip.price)}</p>
                )}
                <p className="text-xs text-gray-400">par passager · toutes taxes comprises</p>
              </div>

              <div className="space-y-2 border-t border-gray-100 pt-4 text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
                  Confirmation instantanée
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
                  Ticket QR émis immédiatement
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
                  Place bloquée à votre nom
                </div>
              </div>

              {!session?.user && isBookable && (
                <Link
                  href={`/auth/signin?callbackUrl=${encodeURIComponent(`/voyages/${trip.id}`)}`}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-3 text-sm font-bold text-white hover:bg-brand-800 transition-colors"
                >
                  Se connecter pour réserver
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              {session?.user && isBookable && (
                <p className="mt-4 text-center text-xs text-gray-400">
                  ← Sélectionnez une place dans le plan
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Plan lecture seule (voyage non réservable) ───────────────────────────────

function ReadOnlySeatMap({
  seats,
  totalSeats,
  reservedSeats,
  availableSeats,
}: {
  seats: import("@/actions/trip.actions").SeatWithStatus[];
  totalSeats: number;
  reservedSeats: number;
  availableSeats: number;
}) {
  const rows: Record<string, typeof seats> = {};
  for (const seat of seats) {
    const row = seat.seatNumber.replace(/\d+$/, "");
    if (!rows[row]) rows[row] = [];
    rows[row].push(seat);
  }
  const sortedRows = Object.entries(rows).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 divide-x divide-gray-100 rounded-xl border border-gray-100 bg-gray-50 text-center">
        <div className="py-3">
          <p className="text-lg font-extrabold text-gray-900">{totalSeats}</p>
          <p className="text-[11px] text-gray-500">Total</p>
        </div>
        <div className="py-3">
          <p className="text-lg font-extrabold text-red-600">{reservedSeats}</p>
          <p className="text-[11px] text-gray-500">Réservées</p>
        </div>
        <div className="py-3">
          <p className="text-lg font-extrabold text-green-700">{availableSeats}</p>
          <p className="text-[11px] text-gray-500">Libres</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-gray-50 p-4">
        <div className="mx-auto w-fit min-w-[240px]">
          <div className="mb-3 flex justify-center">
            <div className="rounded-xl border border-dashed border-gray-300 bg-white px-8 py-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
              ✦ Conducteur
            </div>
          </div>
          <div className="rounded-2xl border-2 border-gray-300 bg-white p-3">
            <div className="space-y-2.5">
              {sortedRows.map(([rowLetter, rowSeats]) => {
                const leftSeats = rowSeats.filter((s) => parseInt(s.seatNumber.replace(/\D/g, ""), 10) <= 2);
                const rightSeats = rowSeats.filter((s) => parseInt(s.seatNumber.replace(/\D/g, ""), 10) > 2);
                const cls = rowSeats[0]?.seatClass ?? "STANDARD";
                const colorBase =
                  cls === "VIP" ? "bg-purple-50 border-purple-200" :
                  cls === "PREMIUM" ? "bg-blue-50 border-blue-200" :
                  "bg-gray-50 border-gray-200";
                const reservedColor = "bg-gray-100 border-gray-200";
                return (
                  <div key={rowLetter} className="flex items-center gap-2">
                    <span className="w-5 shrink-0 text-center text-[10px] font-bold text-gray-400">{rowLetter}</span>
                    <div className="flex gap-1.5">
                      {leftSeats.map((s) => (
                        <div key={s.id} className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 text-xs font-bold ${s.isReserved ? reservedColor + " text-gray-300" : colorBase + " text-gray-700"}`}>
                          {s.isReserved ? "✕" : s.seatNumber.replace(/\D/g, "")}
                        </div>
                      ))}
                    </div>
                    <div className="w-4 shrink-0" />
                    <div className="flex gap-1.5">
                      {rightSeats.map((s) => (
                        <div key={s.id} className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 text-xs font-bold ${s.isReserved ? reservedColor + " text-gray-300" : colorBase + " text-gray-700"}`}>
                          {s.isReserved ? "✕" : s.seatNumber.replace(/\D/g, "")}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
