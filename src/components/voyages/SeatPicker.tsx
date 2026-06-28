"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  AlertCircle, CheckCircle2, Loader2, LogIn, X,
  Banknote, Smartphone, ChevronRight, ArrowLeft, Clock, ExternalLink,
} from "lucide-react";
import { checkoutSeat } from "@/actions/reservation.actions";
import { formatPrice } from "@/lib/utils";
import type { SeatWithStatus } from "@/actions/trip.actions";

// ─── Config ──────────────────────────────────────────────────────────────────

const CLASS_CONFIG = {
  VIP: {
    available: "border-purple-300 bg-purple-50 text-purple-800 hover:bg-purple-100 hover:border-purple-400",
    selected: "border-purple-700 bg-purple-600 text-white ring-2 ring-purple-400 ring-offset-1",
    reserved: "border-gray-200 bg-gray-100 text-gray-300 cursor-not-allowed",
    label: "VIP",
    legendDot: "border-purple-300 bg-purple-50",
    badge: "bg-purple-100 text-purple-700 border-purple-200",
  },
  PREMIUM: {
    available: "border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 hover:border-blue-400",
    selected: "border-blue-700 bg-blue-600 text-white ring-2 ring-blue-400 ring-offset-1",
    reserved: "border-gray-200 bg-gray-100 text-gray-300 cursor-not-allowed",
    label: "Premium",
    legendDot: "border-blue-300 bg-blue-50",
    badge: "bg-blue-100 text-blue-700 border-blue-200",
  },
  STANDARD: {
    available: "border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400",
    selected: "border-brand-700 bg-brand-700 text-white ring-2 ring-brand-400 ring-offset-1",
    reserved: "border-gray-200 bg-gray-100 text-gray-300 cursor-not-allowed",
    label: "Standard",
    legendDot: "border-gray-300 bg-white",
    badge: "bg-gray-100 text-gray-600 border-gray-200",
  },
} as const;

type SeatClass = keyof typeof CLASS_CONFIG;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function groupSeatsByRow(seats: SeatWithStatus[]) {
  const rows: Record<string, SeatWithStatus[]> = {};
  for (const seat of seats) {
    const row = seat.seatNumber.replace(/\d+$/, "");
    if (!rows[row]) rows[row] = [];
    rows[row].push(seat);
  }
  for (const row of Object.values(rows)) {
    row.sort((a, b) => {
      const na = parseInt(a.seatNumber.replace(/\D/g, ""), 10);
      const nb = parseInt(b.seatNumber.replace(/\D/g, ""), 10);
      return na - nb;
    });
  }
  return Object.entries(rows).sort(([a], [b]) => a.localeCompare(b));
}

function getSeatClass(seatClass: string): SeatClass {
  return seatClass in CLASS_CONFIG ? (seatClass as SeatClass) : "STANDARD";
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  tripId: string;
  seats: SeatWithStatus[];
  price: number;
  discountPrice: number | null;
  isLoggedIn: boolean;
  isBookable: boolean;
  userName?: string;
  userPhone?: string;
}

type Step = "seat" | "checkout" | "redirecting";

export function SeatPicker({
  tripId, seats, price, discountPrice,
  isLoggedIn, isBookable, userName = "", userPhone = "",
}: Props) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("seat");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MOBILE_MONEY">("CASH");
  const [passengerName, setPassengerName] = useState(userName);
  const [passengerPhone, setPassengerPhone] = useState(userPhone);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const finalPrice = discountPrice ?? price;
  const rows = groupSeatsByRow(seats);
  const selectedSeat = seats.find((s) => s.id === selectedId) ?? null;

  function handleSeatClick(seat: SeatWithStatus) {
    if (seat.isReserved || !isBookable) return;
    setError(null);
    setSelectedId((prev) => (prev === seat.id ? null : seat.id));
  }

  function handleGoCheckout() {
    if (!selectedId) return;
    setError(null);
    setStep("checkout");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !passengerName.trim() || !passengerPhone.trim()) return;

    startTransition(async () => {
      // 1. Create PENDING reservation
      const result = await checkoutSeat({
        tripId,
        seatId: selectedId,
        passengerName: passengerName.trim(),
        passengerPhone: passengerPhone.trim(),
        paymentMethod,
      });

      if (!result.success || !result.data) {
        setError(result.error ?? "Erreur inconnue.");
        if (result.error?.includes("vient d'être réservée")) {
          setSelectedId(null);
          setStep("seat");
        }
        return;
      }

      const { reservationId } = result.data;

      if (paymentMethod === "MOBILE_MONEY") {
        // 2a. Mobile Money → initiate FedaPay transaction
        setStep("redirecting");
        try {
          const res = await fetch("/api/payments/initiate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reservationId }),
          });
          const data = await res.json();
          if (res.ok && data.checkoutUrl) {
            window.location.href = data.checkoutUrl;
          } else {
            setError(data.error ?? "Erreur FedaPay.");
            setStep("checkout");
          }
        } catch {
          setError("Impossible de contacter le service de paiement.");
          setStep("checkout");
        }
      } else {
        // 2b. Cash → redirect to confirmation page
        router.push(`/reservation/${reservationId}`);
      }
    });
  }

  if (!isBookable) return null;

  const total = seats.length;
  const reserved = seats.filter((s) => s.isReserved).length;
  const available = total - reserved;

  // ── Step: redirecting to FedaPay ─────────────────────────────────────────────
  if (step === "redirecting") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-orange-200 bg-orange-50 py-14 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-100">
          <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
        </div>
        <div>
          <p className="font-bold text-orange-800">Redirection vers FedaPay…</p>
          <p className="text-sm text-orange-600 mt-1">Vous allez être redirigé vers la page de paiement Mobile Money.</p>
        </div>
      </div>
    );
  }

  // ── Step: checkout ───────────────────────────────────────────────────────────
  if (step === "checkout" && selectedSeat) {
    const cls = getSeatClass(selectedSeat.seatClass);
    return (
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Back */}
        <button
          type="button"
          onClick={() => { setStep("seat"); setError(null); }}
          className="flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-gray-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Changer de place
        </button>

        {/* Récap place */}
        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Place choisie</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-2xl font-extrabold text-gray-900">{selectedSeat.seatNumber}</span>
              <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${CLASS_CONFIG[cls].badge}`}>
                {CLASS_CONFIG[cls].label}
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">À payer</p>
            {discountPrice && discountPrice < price ? (
              <>
                <p className="text-2xl font-extrabold text-green-700">{formatPrice(finalPrice)}</p>
                <p className="text-xs text-gray-400 line-through">{formatPrice(price)}</p>
              </>
            ) : (
              <p className="text-2xl font-extrabold text-gray-900">{formatPrice(finalPrice)}</p>
            )}
          </div>
        </div>

        {/* Infos passager */}
        <div className="card p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400">Informations passager</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Nom complet *</label>
              <input
                type="text"
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
                placeholder="Votre nom et prénom"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Téléphone *</label>
              <input
                type="tel"
                value={passengerPhone}
                onChange={(e) => setPassengerPhone(e.target.value)}
                placeholder="+235 66 ..."
                className="input-field"
                required
              />
            </div>
          </div>
        </div>

        {/* Mode de paiement */}
        <div className="card p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400">Mode de paiement</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {/* Mobile Money */}
            <button
              type="button"
              onClick={() => setPaymentMethod("MOBILE_MONEY")}
              className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                paymentMethod === "MOBILE_MONEY"
                  ? "border-orange-500 bg-orange-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <div className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full shrink-0 ${
                paymentMethod === "MOBILE_MONEY" ? "bg-orange-100" : "bg-gray-100"
              }`}>
                <Smartphone className={`h-4 w-4 ${paymentMethod === "MOBILE_MONEY" ? "text-orange-600" : "text-gray-500"}`} />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">Mobile Money</p>
                <p className="text-xs text-gray-500 mt-0.5">Orange Money · Airtel Money</p>
                <p className="text-xs text-orange-600 font-semibold mt-1">Payer maintenant</p>
              </div>
              {paymentMethod === "MOBILE_MONEY" && (
                <CheckCircle2 className="h-4 w-4 text-orange-500 shrink-0 ml-auto" />
              )}
            </button>

            {/* Cash agence */}
            <button
              type="button"
              onClick={() => setPaymentMethod("CASH")}
              className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                paymentMethod === "CASH"
                  ? "border-brand-500 bg-brand-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <div className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full shrink-0 ${
                paymentMethod === "CASH" ? "bg-brand-100" : "bg-gray-100"
              }`}>
                <Banknote className={`h-4 w-4 ${paymentMethod === "CASH" ? "text-brand-600" : "text-gray-500"}`} />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">Espèces à l'agence</p>
                <p className="text-xs text-gray-500 mt-0.5">Payer à la gare TransBus</p>
                <p className="text-xs text-brand-600 font-semibold mt-1">Place bloquée 2h</p>
              </div>
              {paymentMethod === "CASH" && (
                <CheckCircle2 className="h-4 w-4 text-brand-500 shrink-0 ml-auto" />
              )}
            </button>
          </div>

          {/* FedaPay Mobile Money info */}
          {paymentMethod === "MOBILE_MONEY" && (
            <div className="rounded-xl bg-orange-50 border border-orange-100 p-4 space-y-2">
              <div className="flex items-start gap-2">
                <ExternalLink className="h-4 w-4 text-orange-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-orange-800">Paiement sécurisé via FedaPay</p>
                  <p className="text-xs text-orange-600 mt-0.5">
                    Vous serez redirigé vers la page FedaPay pour payer {formatPrice(finalPrice)} par Orange Money, Airtel Money ou MTN Mobile Money.
                  </p>
                  <p className="text-xs text-orange-500 mt-1">
                    Votre billet sera émis automatiquement après confirmation du paiement.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Instructions Cash */}
          {paymentMethod === "CASH" && (
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-4">
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 text-brand-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-brand-800">Votre place sera bloquée 2 heures.</p>
                  <p className="text-xs text-brand-600 mt-0.5">
                    Présentez-vous à la Gare Routière TransBus, N'Djamena, et payez {formatPrice(finalPrice)} en espèces auprès de la secrétaire.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Erreur */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={isPending || !passengerName.trim() || !passengerPhone.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Traitement en cours…</>
          ) : paymentMethod === "MOBILE_MONEY" ? (
            <><ExternalLink className="h-4 w-4" /> Payer par Mobile Money (FedaPay)</>
          ) : (
            <><Banknote className="h-4 w-4" /> Réserver et payer à l'agence</>
          )}
        </button>
      </form>
    );
  }

  // ── Step: seat selection ─────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-3 divide-x divide-gray-100 rounded-2xl border border-gray-200 bg-white">
        <div className="px-4 py-3 text-center">
          <p className="text-xl font-extrabold text-gray-900">{total}</p>
          <p className="text-xs text-gray-500">Total</p>
        </div>
        <div className="px-4 py-3 text-center">
          <p className="text-xl font-extrabold text-red-600">{reserved}</p>
          <p className="text-xs text-gray-500">Réservées</p>
        </div>
        <div className="px-4 py-3 text-center">
          <p className="text-xl font-extrabold text-green-700">{available}</p>
          <p className="text-xs text-gray-500">Disponibles</p>
        </div>
      </div>

      {/* Légende */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-600">
        {(["VIP", "PREMIUM", "STANDARD"] as SeatClass[]).map((cls) => (
          <span key={cls} className="flex items-center gap-1.5">
            <span className={`inline-block h-4 w-4 rounded border-2 ${CLASS_CONFIG[cls].legendDot}`} />
            {CLASS_CONFIG[cls].label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border-2 border-gray-200 bg-gray-100" />
          Réservée
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-4 w-4 rounded border-2 border-brand-700 bg-brand-700" />
          Votre choix
        </span>
      </div>

      {/* Plan du bus */}
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-gray-50 p-4">
        <div className="mx-auto w-fit min-w-[240px]">
          <div className="mb-4 flex justify-center">
            <div className="rounded-xl border border-dashed border-gray-300 bg-white px-8 py-2 text-center text-[11px] font-semibold text-gray-400 tracking-wide uppercase">
              ✦ Conducteur
            </div>
          </div>

          <div className="rounded-2xl border-2 border-gray-300 bg-white p-3 shadow-inner">
            <div className="space-y-2.5">
              {rows.map(([rowLetter, rowSeats]) => {
                const cls = getSeatClass(rowSeats[0]?.seatClass ?? "STANDARD");
                const config = CLASS_CONFIG[cls];
                const leftSeats = rowSeats.filter((s) => parseInt(s.seatNumber.replace(/\D/g, ""), 10) <= 2);
                const rightSeats = rowSeats.filter((s) => parseInt(s.seatNumber.replace(/\D/g, ""), 10) > 2);

                return (
                  <div key={rowLetter} className="flex items-center gap-2">
                    <span className="w-5 shrink-0 text-center text-[10px] font-bold text-gray-400">
                      {rowLetter}
                    </span>
                    <div className="flex gap-1.5">
                      {leftSeats.map((seat) => {
                        const colNum = seat.seatNumber.replace(/\D/g, "");
                        const isSelected = seat.id === selectedId;
                        return (
                          <button
                            key={seat.id}
                            type="button"
                            disabled={seat.isReserved}
                            onClick={() => handleSeatClick(seat)}
                            title={`${seat.seatNumber} — ${config.label}${seat.isReserved ? " (réservée)" : ""}`}
                            className={[
                              "flex h-9 w-9 items-center justify-center rounded-lg border-2 text-xs font-bold transition-all duration-150 select-none",
                              seat.isReserved ? config.reserved : isSelected ? config.selected : config.available,
                            ].join(" ")}
                          >
                            {seat.isReserved ? <X className="h-3.5 w-3.5" /> : colNum}
                          </button>
                        );
                      })}
                    </div>
                    <div className="w-4 shrink-0" />
                    <div className="flex gap-1.5">
                      {rightSeats.map((seat) => {
                        const colNum = seat.seatNumber.replace(/\D/g, "");
                        const isSelected = seat.id === selectedId;
                        return (
                          <button
                            key={seat.id}
                            type="button"
                            disabled={seat.isReserved}
                            onClick={() => handleSeatClick(seat)}
                            title={`${seat.seatNumber} — ${config.label}${seat.isReserved ? " (réservée)" : ""}`}
                            className={[
                              "flex h-9 w-9 items-center justify-center rounded-lg border-2 text-xs font-bold transition-all duration-150 select-none",
                              seat.isReserved ? config.reserved : isSelected ? config.selected : config.available,
                            ].join(" ")}
                          >
                            {seat.isReserved ? <X className="h-3.5 w-3.5" /> : colNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex justify-center">
            <div className="text-center text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
              ↓ Sortie
            </div>
          </div>
        </div>
      </div>

      {!selectedSeat && (
        <p className="text-center text-sm text-gray-400">
          Cliquez sur une place disponible pour la sélectionner
        </p>
      )}

      {/* Panneau de confirmation de siège */}
      {selectedSeat && (
        <div className="rounded-2xl border-2 border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Place sélectionnée</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-3xl font-extrabold text-gray-900 leading-none">
                  {selectedSeat.seatNumber}
                </span>
                <span className={["rounded-full border px-2 py-0.5 text-xs font-semibold", CLASS_CONFIG[getSeatClass(selectedSeat.seatClass)].badge].join(" ")}>
                  {CLASS_CONFIG[getSeatClass(selectedSeat.seatClass)].label}
                </span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-gray-500">Prix</p>
              {discountPrice && discountPrice < price ? (
                <>
                  <p className="text-2xl font-extrabold text-green-700">{formatPrice(finalPrice)}</p>
                  <p className="text-xs text-gray-400 line-through">{formatPrice(price)}</p>
                </>
              ) : (
                <p className="text-2xl font-extrabold text-gray-900">{formatPrice(finalPrice)}</p>
              )}
            </div>
          </div>

          {isLoggedIn ? (
            <button
              type="button"
              onClick={handleGoCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-800"
            >
              Choisir le mode de paiement
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <a
              href={`/auth/signin?callbackUrl=${encodeURIComponent(`/voyages/${tripId}`)}`}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-800"
            >
              <LogIn className="h-4 w-4" />
              Se connecter pour réserver
            </a>
          )}

          <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs text-gray-400">
            <span className="flex items-center gap-1"><Smartphone className="h-3 w-3 text-orange-400" /> Mobile Money</span>
            <span className="flex items-center gap-1"><Banknote className="h-3 w-3 text-brand-400" /> Espèces à l'agence</span>
          </div>
        </div>
      )}
    </div>
  );
}
