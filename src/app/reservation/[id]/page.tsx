import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  CheckCircle2, MapPin, Clock, Bus, User, Calendar,
  ArrowLeft, Home, Ticket, QrCode, ArrowRight, Banknote, Smartphone, AlertTriangle, XCircle,
} from "lucide-react";
import { auth } from "@/auth";
import { getMyReservation } from "@/actions/reservation.actions";
import { formatDate, formatPrice, formatDuration } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Confirmation de réservation — Abou Hamama Trans",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const CLASS_LABELS: Record<string, { label: string; color: string; bg: string; border: string }> = {
  VIP: { label: "VIP", color: "text-purple-700", bg: "bg-purple-50", border: "border-purple-200" },
  PREMIUM: { label: "Premium", color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
  STANDARD: { label: "Standard", color: "text-gray-600", bg: "bg-gray-50", border: "border-gray-200" },
};

function formatTime(date: Date | string) {
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(date));
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function ReservationConfirmationPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user) {
    redirect(`/auth/signin?callbackUrl=${encodeURIComponent(`/reservation/${params.id}`)}`);
  }

  const result = await getMyReservation(params.id);
  if (!result.success || !result.data) notFound();

  const reservation = result.data;
  const { trip, seat, ticket, payment } = reservation;
  const isPending = reservation.status === "PENDING";
  const isCancelled = reservation.status === "CANCELLED";

  const seatCls = CLASS_LABELS[seat.seatClass] ?? CLASS_LABELS.STANDARD;
  const duration = trip.arrivalTime
    ? Math.round((new Date(trip.arrivalTime).getTime() - new Date(trip.departureTime).getTime()) / 60000)
    : trip.route.duration ?? null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-4 py-10">
      <div className="mx-auto max-w-lg">
        {/* Retour */}
        <Link
          href="/voyages"
          className="mb-6 inline-flex items-center gap-2 text-sm text-white/70 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux voyages
        </Link>

        {/* En-tête */}
        <div className="mb-6 text-center">
          {isCancelled ? (
            <>
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-red-500 shadow-lg shadow-red-500/30">
                <XCircle className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-2xl font-extrabold text-white">Paiement annulé</h1>
              <p className="mt-1 text-sm text-white/60">
                Le paiement n'a pas abouti. Votre place a été libérée.
              </p>
            </>
          ) : isPending ? (
            <>
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-amber-500 shadow-lg shadow-amber-500/30">
                <AlertTriangle className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-2xl font-extrabold text-white">Place réservée — En attente</h1>
              <p className="mt-1 text-sm text-white/60">
                {payment?.method === "MOBILE_MONEY"
                  ? "Votre paiement Mobile Money est en cours de traitement."
                  : `Venez payer à l'agence dans les 2 heures, ${reservation.passengerName.split(" ")[0]}.`}
              </p>
            </>
          ) : (
            <>
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-500 shadow-lg shadow-green-500/30">
                <CheckCircle2 className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-2xl font-extrabold text-white">Réservation confirmée !</h1>
              <p className="mt-1 text-sm text-white/60">
                Votre place est réservée. Bon voyage, {reservation.passengerName.split(" ")[0]} !
              </p>
            </>
          )}
        </div>

        {/* Ticket */}
        <div className="overflow-hidden rounded-3xl bg-white shadow-xl">
          {/* Bande supérieure */}
          <div className={`flex items-center gap-3 px-6 py-4 ${isPending ? "bg-amber-500" : "bg-green-500"}`}>
            {isPending
              ? (payment?.method === "MOBILE_MONEY"
                  ? <Smartphone className="h-5 w-5 text-white" />
                  : <Banknote className="h-5 w-5 text-white" />)
              : <Ticket className="h-5 w-5 text-white" />}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
                TransBus · {isPending
                  ? (payment?.method === "MOBILE_MONEY" ? "Vérification Mobile Money" : "Paiement à l'agence")
                  : "Billet électronique"}
              </p>
              <p className="text-sm font-extrabold text-white">
                {ticket ? ticket.ticketNumber : (isPending ? "En attente de confirmation" : "—")}
              </p>
            </div>
          </div>

          {/* Corps du ticket */}
          <div className="p-6 space-y-5">
            {/* Trajet */}
            <div className="flex items-center gap-3">
              <div className="text-center">
                <p className="text-2xl font-extrabold text-gray-900 tabular-nums">
                  {formatTime(trip.departureTime)}
                </p>
                <p className="flex items-center justify-center gap-1 text-xs font-semibold text-gray-600">
                  <MapPin className="h-3 w-3 text-brand-600" />
                  {trip.route.origin}
                </p>
              </div>

              <div className="flex flex-1 flex-col items-center">
                {duration && (
                  <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-semibold text-gray-400">
                    <Clock className="h-3 w-3" />
                    {formatDuration(duration)}
                  </span>
                )}
                <div className="flex w-full items-center gap-1">
                  <div className="h-2 w-2 shrink-0 rounded-full border-2 border-brand-600 bg-white" />
                  <div className="h-px flex-1 bg-gradient-to-r from-brand-400 to-accent-400" />
                  <ArrowRight className="h-3 w-3 shrink-0 text-gray-400" />
                  <div className="h-px flex-1 bg-gradient-to-r from-accent-400 to-brand-400" />
                  <div className="h-2 w-2 shrink-0 rounded-full border-2 border-accent-500 bg-white" />
                </div>
                {trip.route.distance && (
                  <span className="mt-0.5 text-[10px] text-gray-400">{trip.route.distance} km</span>
                )}
              </div>

              <div className="text-center">
                {trip.arrivalTime ? (
                  <>
                    <p className="text-2xl font-extrabold text-gray-900 tabular-nums">
                      {formatTime(trip.arrivalTime)}
                    </p>
                    <p className="flex items-center gap-1 text-xs font-semibold text-gray-600">
                      <MapPin className="h-3 w-3 text-accent-500" />
                      {trip.route.destination}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xs italic text-gray-400">Estimée</p>
                    <p className="flex items-center gap-1 text-xs font-semibold text-gray-600">
                      <MapPin className="h-3 w-3 text-accent-500" />
                      {trip.route.destination}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Date */}
            <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3">
              <Calendar className="h-4 w-4 shrink-0 text-gray-400" />
              <span className="text-sm font-semibold text-gray-700">
                {formatDate(trip.departureTime, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </span>
            </div>

            {/* Ligne de séparation perforée */}
            <div className="relative flex items-center py-1">
              <div className="absolute -left-6 h-6 w-6 rounded-full bg-gray-100" />
              <div className="flex-1 border-t-2 border-dashed border-gray-200" />
              <div className="absolute -right-6 h-6 w-6 rounded-full bg-gray-100" />
            </div>

            {/* Détails passager + place */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                  <User className="h-3 w-3" />
                  Passager
                </p>
                <p className="text-sm font-bold text-gray-900">{reservation.passengerName}</p>
                {reservation.passengerPhone && (
                  <p className="text-xs text-gray-500">{reservation.passengerPhone}</p>
                )}
              </div>

              <div>
                <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                  <Ticket className="h-3 w-3" />
                  Place
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-extrabold text-gray-900">{seat.seatNumber}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${seatCls.bg} ${seatCls.color} ${seatCls.border}`}>
                    {seatCls.label}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                  <Bus className="h-3 w-3" />
                  Bus
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  {trip.bus.brand ? `${trip.bus.brand} ` : ""}{trip.bus.model}
                </p>
                <p className="font-mono text-xs text-gray-500">{trip.bus.plateNumber}</p>
              </div>

              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                  Montant payé
                </p>
                <p className="text-xl font-extrabold text-gray-900">{formatPrice(reservation.totalPrice)}</p>
              </div>
            </div>

            {/* Instructions paiement si PENDING */}
            {isPending && (
              <div className={`rounded-2xl border-2 p-4 ${
                payment?.method === "MOBILE_MONEY"
                  ? "border-orange-200 bg-orange-50"
                  : "border-amber-200 bg-amber-50"
              }`}>
                {payment?.method === "MOBILE_MONEY" ? (
                  <div className="space-y-2">
                    <p className="flex items-center gap-2 font-bold text-orange-800 text-sm">
                      <Smartphone className="h-4 w-4 shrink-0" />
                      Paiement Mobile Money en cours de traitement
                    </p>
                    <p className="text-xs text-orange-600">
                      Votre ticket sera émis automatiquement dès que FedaPay confirme le paiement.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="flex items-center gap-2 font-bold text-amber-800 text-sm">
                      <Banknote className="h-4 w-4 shrink-0" />
                      Venez payer {formatPrice(reservation.totalPrice)} en espèces
                    </p>
                    <p className="text-xs text-amber-700">
                      Gare Routière TransBus, N'Djamena · Ouvert 6h–21h
                    </p>
                    {reservation.expiresAt && (
                      <p className="text-xs text-amber-600 font-semibold">
                        ⏱ Place bloquée jusqu'à{" "}
                        {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(reservation.expiresAt))}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Paiement annulé */}
            {isCancelled && (
              <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4">
                <p className="flex items-center gap-2 font-bold text-red-800 text-sm">
                  <XCircle className="h-4 w-4 shrink-0" />
                  Paiement refusé ou annulé
                </p>
                <p className="mt-1 text-xs text-red-600">
                  Le paiement FedaPay n'a pas abouti. Votre place a été libérée. Vous pouvez recommencer.
                </p>
              </div>
            )}

            {/* QR code / numéro de billet */}
            {ticket && (
              <>
                <div className="relative flex items-center py-1">
                  <div className="absolute -left-6 h-6 w-6 rounded-full bg-gray-100" />
                  <div className="flex-1 border-t-2 border-dashed border-gray-200" />
                  <div className="absolute -right-6 h-6 w-6 rounded-full bg-gray-100" />
                </div>

                <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 p-4 text-center">
                  <div className="mb-2 flex justify-center">
                    <QrCode className="h-10 w-10 text-gray-400" />
                  </div>
                  <p className="font-mono text-lg font-extrabold tracking-widest text-gray-900">
                    {ticket.ticketNumber}
                  </p>
                  <p className="mt-1 text-[10px] text-gray-400 uppercase tracking-wider">
                    Présentez ce code à l'embarquement
                  </p>
                </div>

                <div className="flex items-center justify-center gap-4 text-xs text-gray-400">
                  <span>
                    Émis le{" "}
                    {formatDate(ticket.issuedAt, { dateStyle: "short", timeStyle: "short" })}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 font-semibold text-green-700">
                    <CheckCircle2 className="h-3 w-3" />
                    {ticket.status === "ISSUED" ? "Valide" : ticket.status}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col items-center gap-3">
          <Link
            href={`/client/tickets/${params.id}`}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-brand-700 hover:bg-gray-100 transition-colors"
          >
            Voir &amp; imprimer le ticket
          </Link>
          <div className="flex gap-3">
            <Link
              href="/client/reservations"
              className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              Mes réservations
            </Link>
            <Link
              href="/voyages"
              className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <Home className="h-4 w-4" />
              Accueil
            </Link>
          </div>
          <p className="text-center text-xs text-white/40">
            Billet n° <strong className="text-white/60">{ticket?.ticketNumber}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
