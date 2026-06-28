"use client";

import { useEffect, useRef } from "react";
import QRCode from "react-qr-code";
import {
  Bus, MapPin, User, CreditCard, Calendar, Printer,
  CheckCircle2, XCircle, Clock, ArrowRight,
} from "lucide-react";
import { formatPrice, formatDuration } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TicketData {
  id: string;
  ticketNumber: string;
  ticketStatus: string;
  issuedAt: Date | string;
  reservationId: string;
  passengerName: string;
  passengerPhone: string | null;
  totalPrice: number;
  seat: { seatNumber: string; seatClass: string };
  trip: {
    id: string;
    departureTime: Date | string;
    arrivalTime: Date | string | null;
    route: { origin: string; destination: string; distance?: number | null; duration?: number | null };
    bus: { brand: string | null; model: string; plateNumber: string };
  };
}

// ─── Config ──────────────────────────────────────────────────────────────────

const SEAT_CLASS_LABELS: Record<string, string> = {
  VIP: "VIP",
  PREMIUM: "Premium",
  STANDARD: "Standard",
};

const TICKET_STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; className: string; bgClass: string }> = {
  ISSUED: {
    label: "VALIDE",
    icon: CheckCircle2,
    className: "text-green-700",
    bgClass: "bg-green-100 text-green-700 border-green-200",
  },
  VALIDATED: {
    label: "VALIDÉ",
    icon: CheckCircle2,
    className: "text-blue-700",
    bgClass: "bg-blue-100 text-blue-700 border-blue-200",
  },
  CANCELLED: {
    label: "ANNULÉ",
    icon: XCircle,
    className: "text-red-700",
    bgClass: "bg-red-100 text-red-700 border-red-200",
  },
  REFUNDED: {
    label: "REMBOURSÉ",
    icon: XCircle,
    className: "text-gray-600",
    bgClass: "bg-gray-100 text-gray-600 border-gray-200",
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(date: Date | string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("fr-DZ", opts).format(new Date(date));
}

function fmtTime(date: Date | string) {
  return fmt(date, { hour: "2-digit", minute: "2-digit" });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-gray-400">
        {label}
      </span>
      <span className="text-right text-sm font-semibold text-gray-900">{children}</span>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function TicketCard({ ticket }: { ticket: TicketData }) {
  const printAreaRef = useRef<HTMLDivElement>(null);

  const statusConf = TICKET_STATUS_CONFIG[ticket.ticketStatus] ?? TICKET_STATUS_CONFIG.ISSUED;
  const StatusIcon = statusConf.icon;
  const isCancelled = ticket.ticketStatus === "CANCELLED";

  const dep = new Date(ticket.trip.departureTime);
  const arr = ticket.trip.arrivalTime ? new Date(ticket.trip.arrivalTime) : null;
  const durationMins = arr
    ? Math.round((arr.getTime() - dep.getTime()) / 60000)
    : ticket.trip.route.duration ?? null;

  const qrValue = JSON.stringify({
    ticket: ticket.ticketNumber,
    reservation: ticket.reservationId,
    trip: ticket.trip.id,
    status: ticket.ticketStatus,
  });

  // Inject print styles on mount
  useEffect(() => {
    const style = document.createElement("style");
    style.setAttribute("data-ticket-print", "true");
    style.textContent = `
      @media print {
        body > * { display: none !important; }
        #ticket-print-zone {
          display: block !important;
          visibility: visible !important;
          position: fixed !important;
          inset: 0 !important;
          padding: 24px !important;
          background: white !important;
        }
        #ticket-print-zone * { visibility: visible !important; }
        .no-print { display: none !important; }
      }
    `;
    document.head.appendChild(style);
    return () => { style.remove(); };
  }, []);

  const handlePrint = () => window.print();

  return (
    <div>
      {/* Actions — masquées à l'impression */}
      <div className="no-print mb-6 flex flex-wrap items-center gap-3">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors"
        >
          <Printer className="h-4 w-4" />
          Imprimer / Télécharger PDF
        </button>
      </div>

      {/* Zone d'impression */}
      <div id="ticket-print-zone" ref={printAreaRef}>
        <div
          className={`mx-auto max-w-sm overflow-hidden rounded-3xl shadow-2xl ${
            isCancelled ? "opacity-70 grayscale" : ""
          }`}
          style={{ fontFamily: "system-ui, sans-serif" }}
        >
          {/* ── En-tête de marque ─────────────────────────── */}
          <div className="bg-gradient-to-r from-brand-950 to-brand-800 px-6 py-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                  <Bus className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.15em] text-white">
                    Abou Hamama Trans
                  </p>
                  <p className="text-[10px] uppercase tracking-widest text-white/50">
                    Billet de Voyage
                  </p>
                </div>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusConf.bgClass}`}>
                <StatusIcon className="h-3 w-3" />
                {statusConf.label}
              </span>
            </div>
          </div>

          {/* ── Trajet ────────────────────────────────────── */}
          <div className="bg-brand-900 px-6 py-5 text-white">
            <div className="flex items-center gap-2">
              {/* Départ */}
              <div className="shrink-0 text-center">
                <p className="text-3xl font-black tabular-nums leading-none">
                  {fmtTime(dep)}
                </p>
                <p className="mt-1 flex items-center justify-center gap-1 text-xs font-semibold text-white/80">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {ticket.trip.route.origin}
                </p>
              </div>

              {/* Ligne centrale */}
              <div className="flex flex-1 flex-col items-center">
                {durationMins && (
                  <span className="mb-1 text-[10px] text-white/50">
                    {formatDuration(durationMins)}
                  </span>
                )}
                <div className="flex w-full items-center gap-1 text-white/30">
                  <div className="h-px flex-1 bg-current" />
                  <ArrowRight className="h-4 w-4 shrink-0" />
                  <div className="h-px flex-1 bg-current" />
                </div>
                {ticket.trip.route.distance && (
                  <span className="mt-1 text-[10px] text-white/40">
                    {ticket.trip.route.distance} km
                  </span>
                )}
              </div>

              {/* Arrivée */}
              <div className="shrink-0 text-center">
                {arr ? (
                  <p className="text-3xl font-black tabular-nums leading-none">
                    {fmtTime(arr)}
                  </p>
                ) : (
                  <p className="text-lg font-black text-white/40">~</p>
                )}
                <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-white/80">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {ticket.trip.route.destination}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-xs text-white/60">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              {fmt(dep, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </div>
          </div>

          {/* ── Détails passager ──────────────────────────── */}
          <div className="bg-white px-6 py-5 space-y-3">
            <Row label={<><User className="inline h-3 w-3 mr-1" />Passager</>}>
              {ticket.passengerName.toUpperCase()}
            </Row>
            <Row label="Siège">
              <span className="font-mono font-black text-base tracking-wider">
                {ticket.seat.seatNumber}
              </span>
              <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                {SEAT_CLASS_LABELS[ticket.seat.seatClass] ?? ticket.seat.seatClass}
              </span>
            </Row>
            <Row label={<><Bus className="inline h-3 w-3 mr-1" />Bus</>}>
              {ticket.trip.bus.brand ? `${ticket.trip.bus.brand} ` : ""}{ticket.trip.bus.model}
            </Row>
            <Row label="Immatriculation">
              <span className="font-mono text-xs">{ticket.trip.bus.plateNumber}</span>
            </Row>
            <Row label={<><CreditCard className="inline h-3 w-3 mr-1" />Prix</>}>
              <span className="text-base font-black text-gray-900">
                {formatPrice(ticket.totalPrice)}
              </span>
            </Row>
            {ticket.passengerPhone && (
              <Row label="Téléphone">{ticket.passengerPhone}</Row>
            )}
            <Row label={<><Clock className="inline h-3 w-3 mr-1" />Émis le</>}>
              {fmt(ticket.issuedAt, { dateStyle: "short", timeStyle: "short" })}
            </Row>
          </div>

          {/* ── Ligne de découpe ──────────────────────────── */}
          <div className="relative flex items-center bg-white px-5 py-1">
            <div className="absolute -left-4 h-7 w-7 rounded-full bg-gray-100" />
            <div className="flex-1 border-t-2 border-dashed border-gray-200" />
            <div className="absolute -right-4 h-7 w-7 rounded-full bg-gray-100" />
          </div>

          {/* ── Coupon QR ─────────────────────────────────── */}
          <div className="bg-white px-6 py-5">
            <div className="flex items-start gap-5">
              {/* QR Code */}
              <div className="shrink-0">
                <div
                  className={`rounded-2xl border-2 border-gray-100 bg-white p-3 ${
                    isCancelled ? "opacity-40" : ""
                  }`}
                >
                  <QRCode
                    value={qrValue}
                    size={100}
                    level="H"
                    style={{ height: "auto", width: "100px" }}
                    viewBox="0 0 256 256"
                    bgColor="#ffffff"
                    fgColor="#1e1e2d"
                  />
                </div>
                <p className="mt-1.5 text-center text-[9px] font-bold uppercase tracking-widest text-gray-400">
                  Scanner pour valider
                </p>
              </div>

              {/* N° billet + statut */}
              <div className="flex flex-1 flex-col gap-3">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                    N° de billet
                  </p>
                  <p className="mt-0.5 font-mono text-base font-black tracking-widest text-gray-900 break-all">
                    {ticket.ticketNumber}
                  </p>
                </div>

                <div>
                  <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                    Statut
                  </p>
                  <span
                    className={`mt-1 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${statusConf.bgClass}`}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    {statusConf.label}
                  </span>
                </div>

                <p className="text-[9px] leading-relaxed text-gray-400">
                  Conservez ce billet et présentez-le à l'embarquement.
                </p>
              </div>
            </div>
          </div>

          {/* ── Pied de page ──────────────────────────────── */}
          <div className="bg-gray-50 px-6 py-3 text-center">
            <p className="text-[9px] font-medium uppercase tracking-widest text-gray-400">
              Abou Hamama Trans · Transport routier · Algérie
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
