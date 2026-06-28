"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  getTripAvailableSeats,
  createReservationBySecretaire,
} from "@/actions/secretaire.actions";
import { formatPrice, formatDate } from "@/lib/utils";
import { useToast } from "@/lib/toast";
import { Loader2, CheckCircle2, Bus, Users, MapPin, Clock } from "lucide-react";

type Trip = {
  id: string;
  departureTime: Date;
  arrivalTime: Date | null;
  price: number;
  status: string;
  route: { origin: string; destination: string; duration: number | null };
  bus: { id: string; capacity: number; plateNumber: string; model: string; brand: string | null };
  _count: { reservations: number };
};

type Seat = {
  id: string;
  seatNumber: string;
  seatClass: string;
};

interface Props {
  trips: Trip[];
  defaultTripId?: string;
}

const SEAT_CLASS_COLORS: Record<string, string> = {
  VIP:      "border-purple-300 bg-purple-50 text-purple-800",
  PREMIUM:  "border-blue-300 bg-blue-50 text-blue-800",
  STANDARD: "border-gray-200 bg-white text-gray-700",
};

export function NewReservationForm({ trips, defaultTripId }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [tripId, setTripId] = useState(defaultTripId ?? "");
  const [seats, setSeats] = useState<Seat[]>([]);
  const [seatsLoading, setSeatsLoading] = useState(false);
  const [seatId, setSeatId] = useState("");
  const [passengerName, setPassengerName] = useState("");
  const [passengerPhone, setPassengerPhone] = useState("");
  const [passengerEmail, setPassengerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MOBILE_MONEY" | "BANK_TRANSFER">("CASH");
  const [done, setDone] = useState<{ ticketNumber: string } | null>(null);

  const selectedTrip = trips.find((t) => t.id === tripId);

  useEffect(() => {
    if (!tripId) { setSeats([]); setSeatId(""); return; }
    setSeatsLoading(true);
    getTripAvailableSeats(tripId).then((r) => {
      setSeatsLoading(false);
      if (r.success) setSeats(r.data);
    });
  }, [tripId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tripId || !seatId || !passengerName || !passengerPhone) return;

    startTransition(async () => {
      const result = await createReservationBySecretaire({
        tripId, seatId, passengerName, passengerPhone,
        passengerEmail: passengerEmail || undefined,
        paymentMethod,
      });
      if (result.success && result.data) {
        toast.success(`Réservation créée ! Ticket : ${result.data.ticketNumber}`);
        setDone({ ticketNumber: result.data.ticketNumber });
      } else {
        toast.error(result.error ?? "Erreur lors de la création.");
      }
    });
  }

  if (done) {
    return (
      <div className="card p-8 text-center space-y-4">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-8 w-8 text-green-600" />
          </div>
        </div>
        <h2 className="text-xl font-extrabold text-gray-900">Réservation confirmée !</h2>
        <p className="text-sm text-gray-500">
          Ticket : <span className="font-mono font-bold text-gray-900">{done.ticketNumber}</span>
        </p>
        <div className="flex gap-3 justify-center pt-2">
          <button
            onClick={() => { setDone(null); setTripId(""); setSeatId(""); setPassengerName(""); setPassengerPhone(""); }}
            className="btn-secondary text-sm"
          >
            Nouvelle réservation
          </button>
          <button
            onClick={() => router.push("/secretaire/reservations")}
            className="btn-primary text-sm"
          >
            Voir mes réservations
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Choix du voyage */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">1. Choisir le voyage</h2>
        <select
          value={tripId}
          onChange={(e) => { setTripId(e.target.value); setSeatId(""); }}
          className="input-field"
          required
        >
          <option value="">Sélectionner un voyage…</option>
          {trips.map((t) => {
            const remaining = t.bus.capacity - t._count.reservations;
            return (
              <option key={t.id} value={t.id}>
                {t.route.origin} → {t.route.destination} — {formatDate(t.departureTime)} — {formatPrice(t.price)} ({remaining} pl.)
              </option>
            );
          })}
        </select>

        {selectedTrip && (
          <div className="flex flex-wrap gap-4 rounded-xl bg-violet-50 border border-violet-100 p-4 text-sm">
            <span className="flex items-center gap-1.5 text-violet-800">
              <MapPin className="h-3.5 w-3.5" />
              {selectedTrip.route.origin} → {selectedTrip.route.destination}
            </span>
            <span className="flex items-center gap-1.5 text-violet-800">
              <Clock className="h-3.5 w-3.5" />
              {formatDate(selectedTrip.departureTime)}
            </span>
            <span className="flex items-center gap-1.5 text-violet-800">
              <Bus className="h-3.5 w-3.5" />
              {selectedTrip.bus.brand} {selectedTrip.bus.model}
            </span>
            <span className="flex items-center gap-1.5 text-violet-800">
              <Users className="h-3.5 w-3.5" />
              {selectedTrip.bus.capacity - selectedTrip._count.reservations} place(s) disponible(s)
            </span>
          </div>
        )}
      </div>

      {/* Choix du siège */}
      {tripId && (
        <div className="card p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">2. Choisir le siège</h2>
          {seatsLoading ? (
            <div className="flex items-center gap-2 text-sm text-gray-500 py-4">
              <Loader2 className="h-4 w-4 animate-spin" />
              Chargement des places…
            </div>
          ) : seats.length === 0 ? (
            <p className="text-sm text-red-500 py-2">Aucune place disponible sur ce voyage.</p>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {seats.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSeatId(seatId === s.id ? "" : s.id)}
                  className={`flex flex-col items-center justify-center rounded-lg border p-2 text-xs font-bold transition-all ${
                    seatId === s.id
                      ? "border-violet-500 bg-violet-600 text-white shadow-md"
                      : SEAT_CLASS_COLORS[s.seatClass] ?? "border-gray-200 bg-white text-gray-700"
                  }`}
                >
                  <span>{s.seatNumber}</span>
                  {s.seatClass !== "STANDARD" && (
                    <span className="text-[9px] font-normal opacity-75">{s.seatClass}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Infos passager */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">3. Informations passager</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Nom complet *</label>
            <input
              type="text"
              value={passengerName}
              onChange={(e) => setPassengerName(e.target.value)}
              placeholder="Nom et prénom"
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
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Email (optionnel)</label>
            <input
              type="email"
              value={passengerEmail}
              onChange={(e) => setPassengerEmail(e.target.value)}
              placeholder="email@exemple.com"
              className="input-field"
            />
          </div>
        </div>
      </div>

      {/* Paiement */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">4. Mode de paiement</h2>
        <div className="flex flex-wrap gap-2">
          {(["CASH", "MOBILE_MONEY", "BANK_TRANSFER"] as const).map((m) => {
            const labels = { CASH: "Espèces", MOBILE_MONEY: "Mobile Money", BANK_TRANSFER: "Virement" };
            return (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentMethod(m)}
                className={`rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${
                  paymentMethod === m
                    ? "border-violet-600 bg-violet-600 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {labels[m]}
              </button>
            );
          })}
        </div>
        {selectedTrip && (
          <div className="mt-2 rounded-lg bg-gray-50 border border-gray-200 px-4 py-3">
            <span className="text-sm text-gray-600">Montant à encaisser : </span>
            <span className="text-lg font-extrabold text-gray-900">{formatPrice(selectedTrip.price)}</span>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending || !tripId || !seatId || !passengerName || !passengerPhone}
        className="btn-primary w-full"
      >
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Confirmer la réservation
      </button>
    </form>
  );
}
