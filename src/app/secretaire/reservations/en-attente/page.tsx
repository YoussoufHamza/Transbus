import { requireRole } from "@/lib/auth-helpers";
import { getPendingReservations } from "@/actions/reservation.actions";
import { formatPrice, formatDate } from "@/lib/utils";
import { ConfirmPaymentButton } from "@/components/secretaire/ConfirmPaymentButton";
import Link from "next/link";
import { Banknote, Smartphone, Clock, AlertTriangle } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Réservations en attente | Secrétariat" };

const METHOD_ICONS = {
  CASH: Banknote,
  MOBILE_MONEY: Smartphone,
  BANK_TRANSFER: Banknote,
};
const METHOD_LABELS: Record<string, string> = {
  CASH: "Espèces",
  MOBILE_MONEY: "Mobile Money",
  BANK_TRANSFER: "Virement",
};
const METHOD_COLORS: Record<string, string> = {
  CASH: "bg-amber-50 border-amber-200 text-amber-800",
  MOBILE_MONEY: "bg-orange-50 border-orange-200 text-orange-800",
  BANK_TRANSFER: "bg-blue-50 border-blue-200 text-blue-800",
};

export default async function EnAttentePage() {
  await requireRole("SECRETAIRE");
  const result = await getPendingReservations();
  if (!result.success) return <p className="text-red-500">{result.error}</p>;

  const items = result.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Réservations en attente</h1>
          <p className="text-sm text-gray-500">
            {items.length} réservation(s) à confirmer — les places expirent automatiquement
          </p>
        </div>
        <Link href="/secretaire/reservations" className="text-sm font-semibold text-gray-500 hover:text-gray-800">
          ← Toutes les réservations
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 mb-3">
            <AlertTriangle className="h-7 w-7 text-green-600" />
          </div>
          <p className="font-bold text-gray-700">Aucune réservation en attente</p>
          <p className="text-sm text-gray-400 mt-1">Toutes les réservations sont confirmées.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((r) => {
            const method = r.payment?.method ?? "CASH";
            const Icon = METHOD_ICONS[method as keyof typeof METHOD_ICONS] ?? Banknote;
            const methodColor = METHOD_COLORS[method] ?? "bg-gray-50 border-gray-200 text-gray-700";
            const expiresIn = r.expiresAt
              ? Math.max(0, Math.floor((new Date(r.expiresAt).getTime() - Date.now()) / 60000))
              : null;

            return (
              <div key={r.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-gray-900">{r.passengerName}</p>
                      {r.passengerPhone && (
                        <span className="text-xs text-gray-500">{r.passengerPhone}</span>
                      )}
                      <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${methodColor}`}>
                        <Icon className="h-3 w-3" />
                        {METHOD_LABELS[method] ?? method}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      {r.trip.route.origin} → {r.trip.route.destination}
                    </p>
                    <p className="text-xs text-gray-500">
                      Départ : {formatDate(r.trip.departureTime)} · Siège {r.seat.seatNumber}
                    </p>
                    {method === "MOBILE_MONEY" && r.payment?.reference && (
                      <p className="text-xs text-orange-700">
                        Réf. Mobile Money : <span className="font-mono font-bold">{r.payment.reference}</span>
                      </p>
                    )}
                    {expiresIn !== null && (
                      <p className={`flex items-center gap-1 text-xs font-semibold ${expiresIn < 15 ? "text-red-600" : "text-amber-600"}`}>
                        <Clock className="h-3 w-3" />
                        {expiresIn > 0 ? `Expire dans ${expiresIn} min` : "Expirée"}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <p className="text-xl font-extrabold text-gray-900">{formatPrice(r.totalPrice)}</p>
                    {expiresIn !== null && expiresIn > 0 && (
                      <ConfirmPaymentButton reservationId={r.id} />
                    )}
                    {expiresIn !== null && expiresIn === 0 && (
                      <span className="text-xs text-red-500 font-semibold">Expirée</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
