import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowLeft, MapPin, Clock, Bus, Ticket, User, CreditCard,
  CheckCircle2, Calendar, QrCode,
} from "lucide-react";
import { requireRole } from "@/lib/auth-helpers";
import { db } from "@/lib/db";
import { formatDate, formatPrice, formatDuration } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { RESERVATION_STATUS_LABELS } from "@/lib/constants";
import { CancelReservationButton } from "@/components/client/CancelReservationButton";

export const metadata: Metadata = { title: "Détail de la réservation" };

export default async function ReservationDetailPage({ params }: { params: { id: string } }) {
  const session = await requireRole("CLIENT");

  const reservation = await db.reservation.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      status: true,
      passengerName: true,
      passengerPhone: true,
      passengerEmail: true,
      totalPrice: true,
      createdAt: true,
      userId: true,
      seat: { select: { seatNumber: true, seatClass: true } },
      ticket: { select: { ticketNumber: true, status: true, issuedAt: true } },
      trip: {
        select: {
          id: true,
          departureTime: true,
          arrivalTime: true,
          status: true,
          notes: true,
          route: { select: { origin: true, destination: true, distance: true, duration: true } },
          bus: { select: { brand: true, model: true, plateNumber: true } },
        },
      },
    },
  });

  if (!reservation) notFound();
  if (reservation.userId !== (session.user.id as string)) notFound();

  const statusInfo = RESERVATION_STATUS_LABELS[reservation.status] ?? { label: reservation.status, color: "gray" };
  const dep = new Date(reservation.trip.departureTime);
  const arr = reservation.trip.arrivalTime ? new Date(reservation.trip.arrivalTime) : null;
  const durationMins = arr
    ? Math.round((arr.getTime() - dep.getTime()) / 60000)
    : reservation.trip.route.duration ?? null;

  const isPast = dep < new Date();
  const isCancellable =
    ["PENDING", "CONFIRMED"].includes(reservation.status) &&
    !isPast &&
    !["ONGOING", "COMPLETED", "CANCELLED"].includes(reservation.trip.status);

  const seatClassLabel =
    reservation.seat.seatClass === "VIP" ? "VIP" :
    reservation.seat.seatClass === "PREMIUM" ? "Premium" : "Standard";

  return (
    <div className="space-y-6">
      {/* Fil d'Ariane */}
      <div className="flex items-center gap-2 text-sm">
        <Link
          href="/client/reservations"
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Mes réservations
        </Link>
        <span className="text-gray-300">/</span>
        <span className="font-medium text-gray-700">
          {reservation.trip.route.origin} → {reservation.trip.route.destination}
        </span>
      </div>

      {/* En-tête */}
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-brand-900 to-brand-700 px-6 py-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">
                Réservation confirmée
              </p>
              <h1 className="mt-1 text-2xl font-extrabold">
                {reservation.trip.route.origin} → {reservation.trip.route.destination}
              </h1>
              <p className="mt-1.5 flex items-center gap-2 text-sm text-white/70">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(dep, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
            <Badge color={statusInfo.color as never}>{statusInfo.label}</Badge>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Horaires */}
          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 px-5 py-4">
            <div className="text-center shrink-0">
              <p className="text-2xl font-extrabold text-gray-900 tabular-nums">
                {new Intl.DateTimeFormat("fr-DZ", { hour: "2-digit", minute: "2-digit" }).format(dep)}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-gray-600">
                <MapPin className="h-3 w-3 text-brand-600" />
                {reservation.trip.route.origin}
              </p>
            </div>

            <div className="flex flex-1 flex-col items-center">
              {durationMins && (
                <span className="mb-1 flex items-center gap-1 text-[10px] text-gray-400">
                  <Clock className="h-3 w-3" />
                  {formatDuration(durationMins)}
                </span>
              )}
              <div className="flex w-full items-center gap-1">
                <div className="h-2 w-2 shrink-0 rounded-full border-2 border-brand-600 bg-white" />
                <div className="h-px flex-1 bg-gradient-to-r from-brand-300 to-accent-300" />
                <div className="h-2 w-2 shrink-0 rounded-full border-2 border-accent-500 bg-white" />
              </div>
            </div>

            <div className="text-center shrink-0">
              {arr ? (
                <p className="text-2xl font-extrabold text-gray-900 tabular-nums">
                  {new Intl.DateTimeFormat("fr-DZ", { hour: "2-digit", minute: "2-digit" }).format(arr)}
                </p>
              ) : (
                <p className="text-sm italic text-gray-400">Estimée</p>
              )}
              <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-gray-600">
                <MapPin className="h-3 w-3 text-accent-500" />
                {reservation.trip.route.destination}
              </p>
            </div>
          </div>

          {/* Infos en grille */}
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoCard icon={User} label="Passager">
              <p className="font-semibold text-gray-900">{reservation.passengerName}</p>
              {reservation.passengerPhone && (
                <p className="text-xs text-gray-500 mt-0.5">{reservation.passengerPhone}</p>
              )}
            </InfoCard>

            <InfoCard icon={Ticket} label="Place">
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold text-gray-900">
                  {reservation.seat.seatNumber}
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
                  {seatClassLabel}
                </span>
              </div>
            </InfoCard>

            <InfoCard icon={Bus} label="Bus">
              <p className="font-semibold text-gray-900">
                {reservation.trip.bus.brand ? `${reservation.trip.bus.brand} ` : ""}
                {reservation.trip.bus.model}
              </p>
              <p className="font-mono text-xs text-gray-400 mt-0.5">
                {reservation.trip.bus.plateNumber}
              </p>
            </InfoCard>

            <InfoCard icon={CreditCard} label="Montant">
              <p className="text-xl font-extrabold text-gray-900">
                {formatPrice(reservation.totalPrice)}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                Réservé le {formatDate(reservation.createdAt, { dateStyle: "short" })}
              </p>
            </InfoCard>
          </div>

          {/* Notes voyage */}
          {reservation.trip.notes && (
            <div className="rounded-xl bg-blue-50 border border-blue-100 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 mb-1">
                Info voyageur
              </p>
              <p className="text-sm text-blue-800">{reservation.trip.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Ticket */}
      {reservation.ticket ? (
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
                <QrCode className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Ticket électronique émis</p>
                <p className="font-mono text-xs text-gray-400">{reservation.ticket.ticketNumber}</p>
              </div>
            </div>
            <Link
              href={`/client/tickets/${reservation.id}`}
              className="flex shrink-0 items-center gap-2 rounded-full bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800 transition-colors"
            >
              <QrCode className="h-3.5 w-3.5" />
              Voir &amp; imprimer
            </Link>
          </div>
        </div>
      ) : (
        <div className="card p-4 text-center text-sm text-gray-400">
          Aucun ticket associé à cette réservation.
        </div>
      )}

      {/* Voyage passé */}
      {isPast && reservation.status !== "CANCELLED" && (
        <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-500">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-gray-400" />
          Ce voyage a eu lieu le {formatDate(dep, { dateStyle: "long" })}.
        </div>
      )}

      {/* Bouton d'annulation — client component */}
      {isCancellable && (
        <CancelReservationButton
          reservationId={reservation.id}
          tripLabel={`${reservation.trip.route.origin} → ${reservation.trip.route.destination}`}
        />
      )}

      {/* Navigation bas */}
      <div className="flex items-center justify-between pt-2">
        <Link
          href="/client/reservations"
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux réservations
        </Link>
        <Link
          href="/voyages"
          className="text-sm font-semibold text-brand-700 hover:text-brand-800 transition-colors"
        >
          Réserver un autre voyage →
        </Link>
      </div>
    </div>
  );
}

// ─── Sub-component ────────────────────────────────────────────────────────────

function InfoCard({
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
