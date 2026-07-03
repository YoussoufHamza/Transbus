"use client";

import { useState, useTransition } from "react";
import {
  ScanLine, Search, CheckCircle2, XCircle, Clock, MapPin, Bus, Tag,
  User, Phone, Mail, Loader2, AlertTriangle, BadgeCheck,
} from "lucide-react";
import { verifyTicket, validateTicketByAgent } from "@/actions/agent.actions";
import type { TicketVerification } from "@/actions/agent.actions";
import { formatDate, formatPrice } from "@/lib/utils";

const TICKET_STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  ISSUED:    { label: "Valide",     color: "text-green-700 bg-green-100 border-green-200",  icon: CheckCircle2 },
  VALIDATED: { label: "Validé",    color: "text-blue-700 bg-blue-100 border-blue-200",     icon: BadgeCheck },
  CANCELLED: { label: "Annulé",    color: "text-red-700 bg-red-100 border-red-200",         icon: XCircle },
  REFUNDED:  { label: "Remboursé", color: "text-gray-600 bg-gray-100 border-gray-200",     icon: AlertTriangle },
};

const SEAT_CLASS_LABEL: Record<string, string> = {
  VIP: "VIP",
  PREMIUM: "Premium",
  STANDARD: "Standard",
};

export default function AgentVerifierPage() {
  const [isPending, startTransition] = useTransition();
  const [isValidating, startValidating] = useTransition();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<TicketVerification | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setValidationMsg(null);

    startTransition(async () => {
      const res = await verifyTicket(query);
      if (res.success) {
        setResult(res.data ?? null);
      } else {
        setError(res.error ?? null);
      }
    });
  }

  function handleValidate() {
    if (!result) return;
    setValidationMsg(null);
    startValidating(async () => {
      const res = await validateTicketByAgent(result.ticketNumber);
      if (res.success) {
        setResult((prev) => prev ? { ...prev, ticketStatus: "VALIDATED", validatedAt: new Date() } : prev);
        setValidationMsg("Ticket validé avec succès !");
      } else {
        setValidationMsg(res.error ?? null);
      }
    });
  }

  const statusCfg = result ? (TICKET_STATUS_CONFIG[result.ticketStatus] ?? TICKET_STATUS_CONFIG.ISSUED) : null;
  const StatusIcon = statusCfg?.icon ?? CheckCircle2;

  const dep = result ? new Date(result.trip.departureTime) : null;
  const arr = result?.trip.arrivalTime ? new Date(result.trip.arrivalTime) : null;
  const isPastTrip = dep ? dep < new Date() : false;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Vérifier un ticket</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Saisissez le numéro de ticket ou collez le contenu du QR code.
        </p>
      </div>

      {/* Formulaire de recherche */}
      <form onSubmit={handleSearch} className="card p-6">
        <label className="mb-2 block text-sm font-bold text-gray-700">
          Numéro de ticket ou contenu QR
        </label>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <ScanLine className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="AHT-abc123-x9k2 ou coller le JSON du QR…"
              className="input-field pl-9 font-mono"
              autoComplete="off"
            />
          </div>
          <button
            type="submit"
            disabled={isPending || !query.trim()}
            className="flex items-center gap-2 rounded-full bg-amber-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors disabled:opacity-60"
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Vérifier
          </button>
        </div>
        <p className="mt-2 text-xs text-gray-400">
          Format ticket : AHT-xxxxxxxx-xxxx · Format QR : collez le texte lu par le scanner
        </p>
      </form>

      {/* Erreur */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-5 py-4 text-red-700">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Ticket introuvable</p>
            <p className="text-sm text-red-600">{error}</p>
          </div>
        </div>
      )}

      {/* Résultat */}
      {result && statusCfg && dep && (
        <div className="space-y-4">
          {/* Header statut */}
          <div className={`flex items-center gap-4 rounded-xl border px-5 py-4 ${statusCfg.color}`}>
            <StatusIcon className="h-8 w-8 shrink-0" />
            <div>
              <p className="text-sm font-bold uppercase tracking-wide opacity-70">Ticket {statusCfg.label}</p>
              <p className="text-xl font-extrabold font-mono">{result.ticketNumber}</p>
              <p className="text-xs opacity-60">Émis le {formatDate(result.issuedAt, { dateStyle: "long", timeStyle: "short" })}</p>
              {result.validatedAt && (
                <p className="text-xs opacity-60">Validé le {formatDate(result.validatedAt, { dateStyle: "long", timeStyle: "short" })}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Passager */}
            <div className="card p-5 space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Passager</p>
              <InfoRow icon={User} label="Nom">{result.passenger.name}</InfoRow>
              {result.passenger.phone && (
                <InfoRow icon={Phone} label="Téléphone">{result.passenger.phone}</InfoRow>
              )}
              {result.passenger.email && (
                <InfoRow icon={Mail} label="Email">{result.passenger.email}</InfoRow>
              )}
              <InfoRow icon={Tag} label="Place">
                {result.seat.seatNumber}{" "}
                <span className="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">
                  {SEAT_CLASS_LABEL[result.seat.seatClass] ?? result.seat.seatClass}
                </span>
              </InfoRow>
              <InfoRow icon={Tag} label="Montant">
                <span className="font-bold text-gray-900">{formatPrice(result.reservation.totalPrice)}</span>
              </InfoRow>
            </div>

            {/* Voyage */}
            <div className="card p-5 space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Voyage</p>
              <InfoRow icon={MapPin} label="Trajet">
                <span className="font-bold">{result.trip.route.origin} → {result.trip.route.destination}</span>
              </InfoRow>
              <InfoRow icon={Clock} label="Départ">
                {formatDate(dep, { weekday: "short", day: "numeric", month: "short" })}
                {" à "}
                {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(dep)}
              </InfoRow>
              {arr && (
                <InfoRow icon={Clock} label="Arrivée">
                  {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(arr)}
                </InfoRow>
              )}
              <InfoRow icon={Bus} label="Bus">
                {result.trip.bus.brand ? `${result.trip.bus.brand} ` : ""}{result.trip.bus.model}
                <span className="ml-1 font-mono text-xs text-gray-400">{result.trip.bus.plateNumber}</span>
              </InfoRow>
              {isPastTrip && (
                <div className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                  ⚠️ Ce voyage est déjà passé.
                </div>
              )}
            </div>
          </div>

          {/* Action validation */}
          {result.ticketStatus === "ISSUED" && (
            <div className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-gray-900">Valider ce ticket ?</p>
                  <p className="text-sm text-gray-500">
                    Marquez le ticket comme utilisé lors de l'embarquement.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={isValidating}
                  className="flex items-center gap-2 rounded-full bg-green-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-green-700 transition-colors disabled:opacity-60"
                >
                  {isValidating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <BadgeCheck className="h-4 w-4" />
                  )}
                  Valider le ticket
                </button>
              </div>
              {validationMsg && (
                <p className={`mt-3 text-sm font-semibold ${validationMsg.includes("succès") ? "text-green-600" : "text-red-600"}`}>
                  {validationMsg}
                </p>
              )}
            </div>
          )}

          {result.ticketStatus === "VALIDATED" && validationMsg && (
            <div className="flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 px-5 py-4 text-green-700">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <p className="font-semibold">{validationMsg}</p>
            </div>
          )}
        </div>
      )}

      {/* Aide */}
      {!result && !error && (
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-6">
          <h3 className="font-bold text-gray-700 mb-3">Comment vérifier un ticket ?</h3>
          <ul className="space-y-2 text-sm text-gray-500">
            <li className="flex items-start gap-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-700">1</span>
              Demandez au passager son numéro de ticket (format : AHT-xxxxxxxx-xxxx) ou son billet imprimé.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-700">2</span>
              Si vous avez un lecteur QR code, scannez le QR et collez le texte ici.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-700">3</span>
              Cliquez sur «Vérifier» pour afficher les détails et valider l'embarquement.
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ElementType;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">{label}</p>
        <p className="text-sm text-gray-900">{children}</p>
      </div>
    </div>
  );
}
