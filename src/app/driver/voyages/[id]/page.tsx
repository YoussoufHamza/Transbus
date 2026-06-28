import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowLeft, MapPin, Clock, Bus, Users, CheckCircle2, XCircle,
  BadgeCheck, Phone, AlertTriangle,
} from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { getMyTripWithPassengers } from "@/actions/driver.actions";
import { formatDate, formatDuration, formatPrice } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { TRIP_STATUS_LABELS, SEAT_CLASS_LABELS } from "@/lib/constants";
import { TripStatusButton } from "@/components/driver/TripStatusButton";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Détails du voyage — Chauffeur" };
}

const TICKET_STATUS_CONFIG: Record<string, { label: string; Icon: React.ElementType; color: string }> = {
  ISSUED:    { label: "Valide",     Icon: CheckCircle2, color: "text-green-600" },
  VALIDATED: { label: "Validé",    Icon: BadgeCheck,   color: "text-blue-600" },
  CANCELLED: { label: "Annulé",    Icon: XCircle,      color: "text-red-500" },
};

export default async function DriverTripDetailPage({ params }: { params: { id: string } }) {
  await requireRole("DRIVER");

  const result = await getMyTripWithPassengers(params.id);
  if (!result.success) {
    if (result.error === "Non authentifié." || result.error === "Profil chauffeur introuvable.") {
      redirect("/auth/signin");
    }
    notFound();
  }
  if (!result.data) notFound();

  const trip = result.data;
  const dep = new Date(trip.departureTime);
  const arr = trip.arrivalTime ? new Date(trip.arrivalTime) : null;
  const durationMins = arr
    ? Math.round((arr.getTime() - dep.getTime()) / 60000)
    : trip.route.duration ?? null;

  const tripStatusInfo = TRIP_STATUS_LABELS[trip.status];
  const totalCapacity = trip.bus.capacity;
  const confirmedCount = trip.confirmedPassengers;
  const availableCount = totalCapacity - confirmedCount;
  const occupancyPct = Math.round((confirmedCount / totalCapacity) * 100);

  const isEditable = ["BOARDING", "ONGOING"].includes(trip.status);

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex items-center gap-2 text-sm">
        <Link
          href="/driver/dashboard"
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Mes voyages
        </Link>
        <span className="text-gray-300">/</span>
        <span className="font-medium text-gray-700">
          {trip.route.origin} → {trip.route.destination}
        </span>
      </div>

      {/* En-tête voyage */}
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-green-800 to-green-700 px-6 py-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Voyage affecté</p>
              <h1 className="mt-1 text-2xl font-extrabold">
                {trip.route.origin} → {trip.route.destination}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-white/70">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDate(dep, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </span>
              </p>
            </div>
            <Badge color={tripStatusInfo?.color as never ?? "gray"}>
              {tripStatusInfo?.label ?? trip.status}
            </Badge>
          </div>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Horaires */}
          <InfoBlock icon={Clock} label="Horaires">
            <p className="font-bold text-gray-900 text-lg tabular-nums">
              {new Intl.DateTimeFormat("fr-DZ", { hour: "2-digit", minute: "2-digit" }).format(dep)}
              {arr && (
                <> → {new Intl.DateTimeFormat("fr-DZ", { hour: "2-digit", minute: "2-digit" }).format(arr)}</>
              )}
            </p>
            {durationMins && (
              <p className="text-xs text-gray-500">{formatDuration(durationMins)}</p>
            )}
            {trip.route.distance && (
              <p className="text-xs text-gray-400">{trip.route.distance} km</p>
            )}
          </InfoBlock>

          {/* Bus */}
          <InfoBlock icon={Bus} label="Bus">
            <p className="font-bold text-gray-900">
              {trip.bus.brand ? `${trip.bus.brand} ` : ""}{trip.bus.model}
            </p>
            <p className="font-mono text-sm text-gray-500">{trip.bus.plateNumber}</p>
            <p className="text-xs text-gray-400">{totalCapacity} places</p>
          </InfoBlock>

          {/* Passagers */}
          <InfoBlock icon={Users} label="Passagers">
            <p className="text-lg font-extrabold text-gray-900">
              {confirmedCount}
              <span className="text-sm font-normal text-gray-400"> / {totalCapacity}</span>
            </p>
            <div className="mt-1.5 h-2 w-full rounded-full bg-gray-200">
              <div
                className={`h-2 rounded-full ${occupancyPct >= 90 ? "bg-red-500" : occupancyPct >= 70 ? "bg-orange-400" : "bg-green-500"}`}
                style={{ width: `${occupancyPct}%` }}
              />
            </div>
            <p className="text-xs text-gray-400">{availableCount} place{availableCount > 1 ? "s" : ""} libre{availableCount > 1 ? "s" : ""}</p>
          </InfoBlock>

          {/* Trajet */}
          <InfoBlock icon={MapPin} label="Trajet">
            <p className="font-bold text-gray-900">{trip.route.origin}</p>
            <p className="text-gray-400">↓</p>
            <p className="font-bold text-gray-900">{trip.route.destination}</p>
          </InfoBlock>
        </div>

        {trip.notes && (
          <div className="border-t border-gray-100 px-6 pb-5">
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 border border-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold text-amber-700 mb-0.5">Note du dispatch</p>
                {trip.notes}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bouton statut */}
      {isEditable && (
        <div className="card p-5">
          <p className="mb-3 text-sm font-bold text-gray-800">Mettre à jour le statut du voyage</p>
          <TripStatusButton tripId={trip.id} currentStatus={trip.status} />
        </div>
      )}

      {/* Liste des passagers */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="font-bold text-gray-900">
            Liste des passagers
            <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-600">
              {trip.passengers.length}
            </span>
          </h2>
          <p className="text-xs text-gray-400">
            {trip.passengers.filter((p) => p.ticketStatus === "VALIDATED").length} ticket{trip.passengers.filter((p) => p.ticketStatus === "VALIDATED").length !== 1 ? "s" : ""} validé{trip.passengers.filter((p) => p.ticketStatus === "VALIDATED").length !== 1 ? "s" : ""}
          </p>
        </div>

        {trip.passengers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="mb-3 h-10 w-10 text-gray-200" />
            <p className="text-sm text-gray-400">Aucun passager confirmé pour ce voyage.</p>
          </div>
        ) : (
          <>
            {/* Table desktop */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {["Place", "Classe", "Passager", "Téléphone", "Ticket"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-400">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {trip.passengers.map((p, i) => {
                    const tCfg = p.ticketStatus ? (TICKET_STATUS_CONFIG[p.ticketStatus] ?? TICKET_STATUS_CONFIG.ISSUED) : null;
                    const TIcon = tCfg?.Icon ?? CheckCircle2;
                    const clsCfg = SEAT_CLASS_LABELS[p.seatClass as keyof typeof SEAT_CLASS_LABELS];

                    return (
                      <tr key={i} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <span className="rounded-lg bg-gray-100 px-2 py-1 font-mono text-sm font-bold text-gray-800">
                            {p.seatNumber}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge color={clsCfg?.color as never ?? "gray"}>
                            {clsCfg?.label ?? p.seatClass}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-900">{p.passengerName}</td>
                        <td className="px-4 py-3 text-gray-500">
                          {p.passengerPhone ? (
                            <a href={`tel:${p.passengerPhone}`} className="flex items-center gap-1 hover:text-green-700 transition-colors">
                              <Phone className="h-3.5 w-3.5" />
                              {p.passengerPhone}
                            </a>
                          ) : (
                            <span className="text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {tCfg ? (
                            <span className={`flex items-center gap-1 text-xs font-bold ${tCfg.color}`}>
                              <TIcon className="h-3.5 w-3.5" />
                              {tCfg.label}
                            </span>
                          ) : (
                            <span className="text-gray-300 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Cards mobile */}
            <div className="divide-y divide-gray-50 sm:hidden">
              {trip.passengers.map((p, i) => {
                const tCfg = p.ticketStatus ? (TICKET_STATUS_CONFIG[p.ticketStatus] ?? TICKET_STATUS_CONFIG.ISSUED) : null;
                const TIcon = tCfg?.Icon ?? CheckCircle2;
                const clsCfg = SEAT_CLASS_LABELS[p.seatClass as keyof typeof SEAT_CLASS_LABELS];

                return (
                  <div key={i} className="flex items-start gap-3 px-4 py-3">
                    <span className="shrink-0 rounded-lg bg-gray-100 px-2 py-1 font-mono text-sm font-bold text-gray-800">
                      {p.seatNumber}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900">{p.passengerName}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                        <Badge color={clsCfg?.color as never ?? "gray"}>
                          {clsCfg?.label ?? p.seatClass}
                        </Badge>
                        {p.passengerPhone && (
                          <a href={`tel:${p.passengerPhone}`} className="flex items-center gap-1 hover:text-green-700">
                            <Phone className="h-3 w-3" />
                            {p.passengerPhone}
                          </a>
                        )}
                        {tCfg && (
                          <span className={`flex items-center gap-1 font-bold ${tCfg.color}`}>
                            <TIcon className="h-3 w-3" />
                            {tCfg.label}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Rappel permissions */}
      <div className="rounded-xl border border-gray-100 bg-gray-50 px-5 py-4">
        <p className="text-xs font-semibold text-gray-500 mb-1">Rappel — Accès chauffeur</p>
        <p className="text-xs text-gray-400">
          Vous pouvez uniquement modifier le statut du voyage (Démarrer / Terminer).
          Pour annuler une réservation ou modifier le prix, contactez l'agent ou l'administrateur.
        </p>
      </div>
    </div>
  );
}

// ─── Sub-component ────────────────────────────────────────────────────────────

function InfoBlock({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ElementType;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
      <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </p>
      {children}
    </div>
  );
}
