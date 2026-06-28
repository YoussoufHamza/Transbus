"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, LogIn, X } from "lucide-react";
import { bookSeat } from "@/actions/reservation.actions";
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

type SeatClass = keyof typeof CLASS_CONFIG;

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
}

export function SeatPicker({ tripId, seats, price, discountPrice, isLoggedIn, isBookable }: Props) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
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

  function handleConfirm() {
    if (!selectedId) return;
    setError(null);
    startTransition(async () => {
      const result = await bookSeat(tripId, selectedId);
      if (result.success && result.data) {
        router.push(`/reservation/${result.data.id}`);
      } else {
        setError(result.error ?? "Erreur inconnue.");
        if (result.error?.includes("vient d'être réservée")) setSelectedId(null);
      }
    });
  }

  if (!isBookable) return null;

  // Stats
  const total = seats.length;
  const reserved = seats.filter((s) => s.isReserved).length;
  const available = total - reserved;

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
          {/* Cabine conducteur */}
          <div className="mb-4 flex justify-center">
            <div className="rounded-xl border border-dashed border-gray-300 bg-white px-8 py-2 text-center text-[11px] font-semibold text-gray-400 tracking-wide uppercase">
              ✦ Conducteur
            </div>
          </div>

          {/* Carrosserie */}
          <div className="rounded-2xl border-2 border-gray-300 bg-white p-3 shadow-inner">
            <div className="space-y-2.5">
              {rows.map(([rowLetter, rowSeats]) => {
                const cls = getSeatClass(rowSeats[0]?.seatClass ?? "STANDARD");
                const config = CLASS_CONFIG[cls];
                const leftSeats = rowSeats.filter(
                  (s) => parseInt(s.seatNumber.replace(/\D/g, ""), 10) <= 2
                );
                const rightSeats = rowSeats.filter(
                  (s) => parseInt(s.seatNumber.replace(/\D/g, ""), 10) > 2
                );

                return (
                  <div key={rowLetter} className="flex items-center gap-2">
                    {/* Label rangée */}
                    <span className="w-5 shrink-0 text-center text-[10px] font-bold text-gray-400">
                      {rowLetter}
                    </span>

                    {/* Gauche */}
                    <div className="flex gap-1.5">
                      {leftSeats.map((seat) => {
                        const colNum = seat.seatNumber.replace(/\D/g, "");
                        const isSelected = seat.id === selectedId;
                        return (
                          <button
                            key={seat.id}
                            type="button"
                            disabled={seat.isReserved || isPending}
                            onClick={() => handleSeatClick(seat)}
                            title={`${seat.seatNumber} — ${config.label}${seat.isReserved ? " (réservée)" : ""}`}
                            className={[
                              "flex h-9 w-9 items-center justify-center rounded-lg border-2 text-xs font-bold transition-all duration-150 select-none",
                              seat.isReserved
                                ? config.reserved
                                : isSelected
                                ? config.selected
                                : config.available,
                            ].join(" ")}
                          >
                            {seat.isReserved ? (
                              <X className="h-3.5 w-3.5" />
                            ) : (
                              colNum
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Couloir */}
                    <div className="w-4 shrink-0" />

                    {/* Droite */}
                    <div className="flex gap-1.5">
                      {rightSeats.map((seat) => {
                        const colNum = seat.seatNumber.replace(/\D/g, "");
                        const isSelected = seat.id === selectedId;
                        return (
                          <button
                            key={seat.id}
                            type="button"
                            disabled={seat.isReserved || isPending}
                            onClick={() => handleSeatClick(seat)}
                            title={`${seat.seatNumber} — ${config.label}${seat.isReserved ? " (réservée)" : ""}`}
                            className={[
                              "flex h-9 w-9 items-center justify-center rounded-lg border-2 text-xs font-bold transition-all duration-150 select-none",
                              seat.isReserved
                                ? config.reserved
                                : isSelected
                                ? config.selected
                                : config.available,
                            ].join(" ")}
                          >
                            {seat.isReserved ? (
                              <X className="h-3.5 w-3.5" />
                            ) : (
                              colNum
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sortie */}
          <div className="mt-3 flex justify-center">
            <div className="text-center text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
              ↓ Sortie
            </div>
          </div>
        </div>
      </div>

      {/* Message d'aide si aucune sélection */}
      {!selectedSeat && (
        <p className="text-center text-sm text-gray-400">
          Cliquez sur une place disponible pour la sélectionner
        </p>
      )}

      {/* Erreur */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Panneau de confirmation */}
      {selectedSeat && (
        <div className="rounded-2xl border-2 border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5 shadow-sm">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Place sélectionnée
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-3xl font-extrabold text-gray-900 leading-none">
                  {selectedSeat.seatNumber}
                </span>
                <span
                  className={[
                    "rounded-full border px-2 py-0.5 text-xs font-semibold",
                    CLASS_CONFIG[getSeatClass(selectedSeat.seatClass)].badge,
                  ].join(" ")}
                >
                  {CLASS_CONFIG[getSeatClass(selectedSeat.seatClass)].label}
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-xs text-gray-500">Montant total</p>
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
              onClick={handleConfirm}
              disabled={isPending}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Confirmation en cours…
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmer la réservation
                </>
              )}
            </button>
          ) : (
            <a
              href={`/auth/signin?callbackUrl=${encodeURIComponent(`/voyages/${tripId}`)}`}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-800"
            >
              <LogIn className="h-4 w-4" />
              Se connecter pour confirmer
            </a>
          )}

          <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-gray-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
            Ticket généré instantanément après confirmation
          </div>
        </div>
      )}
    </div>
  );
}
