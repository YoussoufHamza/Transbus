"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, User, Phone, Mail, Search, CheckCircle2, XCircle } from "lucide-react";
import { agentBookSeat, searchClientByEmail } from "@/actions/agent.actions";
import type { SeatWithStatus } from "@/actions/trip.actions";

// ─── Seat class config ────────────────────────────────────────────────────────

const CLASS_CONFIG = {
  VIP: {
    available: "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100 cursor-pointer",
    selected:  "bg-amber-500 border-amber-600 text-white shadow-md",
    reserved:  "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60",
    label: "VIP",
  },
  PREMIUM: {
    available: "bg-blue-50 border-blue-300 text-blue-800 hover:bg-blue-100 cursor-pointer",
    selected:  "bg-blue-600 border-blue-700 text-white shadow-md",
    reserved:  "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60",
    label: "Premium",
  },
  STANDARD: {
    available: "bg-green-50 border-green-300 text-green-800 hover:bg-green-100 cursor-pointer",
    selected:  "bg-green-600 border-green-700 text-white shadow-md",
    reserved:  "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60",
    label: "Standard",
  },
} as const;

type SeatClass = keyof typeof CLASS_CONFIG;

function groupSeatsByRow(seats: SeatWithStatus[]) {
  const rows: Record<string, SeatWithStatus[]> = {};
  for (const seat of seats) {
    const row = seat.seatNumber.replace(/\d+$/, "");
    if (!rows[row]) rows[row] = [];
    rows[row].push(seat);
  }
  return Object.entries(rows).sort(([a], [b]) => a.localeCompare(b));
}

function getSeatCol(seatNumber: string): number {
  return parseInt(seatNumber.replace(/\D/g, ""), 10);
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  tripId: string;
  seats: SeatWithStatus[];
  price: number;
  discountPrice: number | null;
}

export function AgentSeatPicker({ tripId, seats, price, discountPrice }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedSeat, setSelectedSeat] = useState<SeatWithStatus | null>(null);

  // Passenger form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  // Client search
  const [searchEmail, setSearchEmail] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [foundClient, setFoundClient] = useState<{ userId: string; name: string; email: string } | null>(null);
  const [clientSearchDone, setClientSearchDone] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const finalPrice = discountPrice ?? price;
  const rows = groupSeatsByRow(seats);

  function handleSeatClick(seat: SeatWithStatus) {
    if (seat.isReserved) return;
    setSelectedSeat(seat);
    setError(null);
    setFoundClient(null);
    setClientSearchDone(false);
    setSearchEmail("");
  }

  async function handleClientSearch() {
    if (!searchEmail.trim()) return;
    setSearchLoading(true);
    setClientSearchDone(false);
    const result = await searchClientByEmail(searchEmail);
    setSearchLoading(false);
    setClientSearchDone(true);
    if (result.success && result.data) {
      setFoundClient(result.data);
      if (!name) setName(result.data.name);
      if (!phone && result.data.phone) setPhone(result.data.phone);
    } else {
      setFoundClient(null);
    }
  }

  function handleConfirm() {
    if (!selectedSeat || !name.trim()) {
      setError("Le nom du passager est requis.");
      return;
    }
    setError(null);

    startTransition(async () => {
      const result = await agentBookSeat(
        tripId,
        selectedSeat.id,
        { name: name.trim(), phone: phone.trim() || undefined, email: email.trim() || undefined },
        foundClient?.userId
      );

      if (result.success) {
        router.push(`/agent/reservation/${result.data!.id}`);
      } else {
        setError(result.error ?? null);
      }
    });
  }

  function resetSelection() {
    setSelectedSeat(null);
    setName("");
    setPhone("");
    setEmail("");
    setFoundClient(null);
    setClientSearchDone(false);
    setSearchEmail("");
    setError(null);
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Grille des places */}
      <div className="flex-1">
        {/* Légende */}
        <div className="mb-4 flex flex-wrap gap-3 text-xs">
          {(["VIP", "PREMIUM", "STANDARD"] as SeatClass[]).map((cls) => (
            <span key={cls} className="flex items-center gap-1.5 font-medium text-gray-600">
              <span className={`h-3.5 w-3.5 rounded border ${CLASS_CONFIG[cls].available}`} />
              {CLASS_CONFIG[cls].label} disponible
            </span>
          ))}
          <span className="flex items-center gap-1.5 font-medium text-gray-600">
            <span className="h-3.5 w-3.5 rounded border border-gray-200 bg-gray-100" />
            Réservée
          </span>
        </div>

        {/* Bus schéma */}
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          {/* Volant */}
          <div className="mb-4 flex items-center justify-between rounded-lg bg-gray-100 px-4 py-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Avant</span>
            <div className="h-7 w-7 rounded-full border-2 border-gray-300 bg-white" />
          </div>

          <div className="space-y-2">
            {rows.map(([row, rowSeats]) => {
              const leftSeats = rowSeats
                .filter((s) => getSeatCol(s.seatNumber) <= 2)
                .sort((a, b) => getSeatCol(a.seatNumber) - getSeatCol(b.seatNumber));
              const rightSeats = rowSeats
                .filter((s) => getSeatCol(s.seatNumber) > 2)
                .sort((a, b) => getSeatCol(a.seatNumber) - getSeatCol(b.seatNumber));
              const seatClass = (rowSeats[0]?.seatClass ?? "STANDARD") as SeatClass;
              const cfg = CLASS_CONFIG[seatClass] ?? CLASS_CONFIG.STANDARD;

              return (
                <div key={row} className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-center text-[10px] font-bold text-gray-400">{row}</span>
                  <div className="flex gap-1.5">
                    {leftSeats.map((seat) => {
                      const isSelected = selectedSeat?.id === seat.id;
                      const cls = seat.isReserved ? cfg.reserved : isSelected ? cfg.selected : cfg.available;
                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={seat.isReserved}
                          onClick={() => handleSeatClick(seat)}
                          className={`flex h-9 w-9 items-center justify-center rounded border text-[11px] font-bold transition-all ${cls}`}
                          title={seat.isReserved ? `${seat.seatNumber} — Réservée` : seat.seatNumber}
                        >
                          {seat.seatNumber.replace(/\D/g, "")}
                        </button>
                      );
                    })}
                  </div>
                  {/* Allée */}
                  <div className="flex-1" />
                  <div className="flex gap-1.5">
                    {rightSeats.map((seat) => {
                      const isSelected = selectedSeat?.id === seat.id;
                      const cls = seat.isReserved ? cfg.reserved : isSelected ? cfg.selected : cfg.available;
                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={seat.isReserved}
                          onClick={() => handleSeatClick(seat)}
                          className={`flex h-9 w-9 items-center justify-center rounded border text-[11px] font-bold transition-all ${cls}`}
                          title={seat.isReserved ? `${seat.seatNumber} — Réservée` : seat.seatNumber}
                        >
                          {seat.seatNumber.replace(/\D/g, "")}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compteurs */}
        <div className="mt-3 flex gap-4 text-xs text-gray-500">
          <span>{seats.filter((s) => !s.isReserved).length} places libres</span>
          <span>{seats.filter((s) => s.isReserved).length} réservées</span>
          <span>{seats.length} total</span>
        </div>
      </div>

      {/* Panneau réservation */}
      {selectedSeat ? (
        <div className="w-full space-y-4 lg:w-80 shrink-0">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-amber-600">Place sélectionnée</p>
                <p className="mt-0.5 text-2xl font-extrabold text-gray-900">{selectedSeat.seatNumber}</p>
                <p className="text-xs text-gray-500">
                  {CLASS_CONFIG[(selectedSeat.seatClass as SeatClass) ?? "STANDARD"].label}
                  {" · "}
                  <span className="font-bold text-gray-800">{finalPrice.toLocaleString("fr-FR")} FCFA</span>
                </p>
              </div>
              <button
                type="button"
                onClick={resetSelection}
                className="rounded-full p-1.5 text-gray-400 hover:bg-white hover:text-gray-700 transition-colors"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Formulaire passager */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
            <p className="text-sm font-bold text-gray-800">Informations passager</p>

            {/* Nom */}
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                <User className="h-3.5 w-3.5" />
                Nom complet <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Prénom Nom"
                className="input-field"
              />
            </div>

            {/* Téléphone */}
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                <Phone className="h-3.5 w-3.5" />
                Téléphone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+213 5xx xxx xxx"
                className="input-field"
              />
            </div>

            {/* Email */}
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                <Mail className="h-3.5 w-3.5" />
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@exemple.com"
                className="input-field"
              />
            </div>

            {/* Lier à un compte client */}
            <div className="border-t border-gray-100 pt-4">
              <p className="mb-2 text-xs font-semibold text-gray-500">Lier à un compte client (optionnel)</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  placeholder="Email du client"
                  className="input-field flex-1 text-xs"
                  onKeyDown={(e) => e.key === "Enter" && handleClientSearch()}
                />
                <button
                  type="button"
                  onClick={handleClientSearch}
                  disabled={searchLoading}
                  className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  {searchLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                </button>
              </div>

              {clientSearchDone && (
                foundClient ? (
                  <div className="mt-2 flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      <strong>{foundClient.name}</strong> trouvé — réservation liée.
                    </span>
                  </div>
                ) : (
                  <div className="mt-2 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                    Aucun client avec cet email.{" "}
                    <a href={`/agent/clients/nouveau?email=${encodeURIComponent(searchEmail)}`} className="underline text-amber-600">
                      Créer
                    </a>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Erreur */}
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Bouton confirmer */}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isPending || !name.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-amber-600 py-3 text-sm font-bold text-white hover:bg-amber-700 transition-colors disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            {isPending ? "Réservation en cours…" : `Confirmer — ${finalPrice.toLocaleString("fr-FR")} FCFA`}
          </button>
        </div>
      ) : (
        <div className="flex w-full items-center justify-center rounded-xl border-2 border-dashed border-gray-200 py-12 text-center lg:w-72 lg:shrink-0">
          <div>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100">
              <span className="text-2xl">💺</span>
            </div>
            <p className="text-sm font-semibold text-gray-600">Sélectionnez une place</p>
            <p className="mt-1 text-xs text-gray-400">Cliquez sur une place disponible dans le plan</p>
          </div>
        </div>
      )}
    </div>
  );
}
