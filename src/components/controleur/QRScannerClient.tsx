"use client";

import { useState, useRef, useTransition } from "react";
import { validateTicketByQR, trackColisByQR } from "@/actions/controleur.actions";
import { formatDate, formatPrice } from "@/lib/utils";
import { ScanQrCode, CheckCircle2, XCircle, AlertTriangle, Loader2, RotateCcw, Package, Ticket } from "lucide-react";

type ScanMode = "ticket" | "colis";
type ScanResult =
  | { kind: "ticket"; data: Awaited<ReturnType<typeof validateTicketByQR>> }
  | { kind: "colis"; data: Awaited<ReturnType<typeof trackColisByQR>> };

export function QRScannerClient() {
  const [mode, setMode] = useState<ScanMode>("ticket");
  const [manualCode, setManualCode] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleScan(code: string) {
    if (!code.trim()) return;
    startTransition(async () => {
      if (mode === "ticket") {
        const r = await validateTicketByQR(code.trim());
        setResult({ kind: "ticket", data: r });
      } else {
        const r = await trackColisByQR(code.trim());
        setResult({ kind: "colis", data: r });
      }
    });
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    handleScan(manualCode);
  }

  function reset() {
    setResult(null);
    setManualCode("");
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  return (
    <div className="space-y-5">
      {/* Mode toggle */}
      <div className="flex gap-2 p-1 bg-gray-100 rounded-full">
        <button
          onClick={() => { setMode("ticket"); reset(); }}
          className={`flex-1 flex items-center justify-center gap-2 rounded-full py-2 text-sm font-bold transition-all ${
            mode === "ticket" ? "bg-white text-emerald-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          <Ticket className="h-4 w-4" />
          Billet passager
        </button>
        <button
          onClick={() => { setMode("colis"); reset(); }}
          className={`flex-1 flex items-center justify-center gap-2 rounded-full py-2 text-sm font-bold transition-all ${
            mode === "colis" ? "bg-white text-amber-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          <Package className="h-4 w-4" />
          Colis
        </button>
      </div>

      {/* Manual input */}
      {!result && (
        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-600">
            <ScanQrCode className="h-4 w-4" />
            Saisir le code manuellement
          </div>
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={mode === "ticket" ? "N° de ticket ou contenu QR…" : "Code tracking ou QR colis…"}
              className="input-field flex-1"
              autoFocus
              disabled={isPending}
            />
            <button
              type="submit"
              disabled={isPending || !manualCode.trim()}
              className={`rounded-full px-5 py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50 ${
                mode === "ticket" ? "bg-emerald-700 hover:bg-emerald-800" : "bg-amber-600 hover:bg-amber-700"
              }`}
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Valider"}
            </button>
          </form>
          <p className="text-xs text-gray-400">
            Scannez le QR avec une douchette USB (le résultat s'insère automatiquement) puis appuyez sur Entrée.
          </p>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="space-y-4">
          {result.kind === "ticket" && <TicketResult data={result.data} />}
          {result.kind === "colis" && <ColisResult data={result.data} />}
          <button
            onClick={reset}
            className="w-full flex items-center justify-center gap-2 rounded-full border border-gray-200 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Scanner un autre code
          </button>
        </div>
      )}
    </div>
  );
}

function TicketResult({
  data,
}: {
  data: Awaited<ReturnType<typeof validateTicketByQR>>;
}) {
  if (!data.success || !data.data) {
    return (
      <div className="card p-6 text-center space-y-3">
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
            <XCircle className="h-7 w-7 text-red-600" />
          </div>
        </div>
        <p className="font-bold text-red-700">Billet invalide</p>
        <p className="text-sm text-red-500">{data.error}</p>
      </div>
    );
  }

  const d = data.data;
  const alreadyValidated = d.wasAlreadyValidated;

  return (
    <div className={`card overflow-hidden ${alreadyValidated ? "border-orange-200" : "border-emerald-200"}`}>
      <div className={`flex items-center gap-3 px-5 py-4 ${alreadyValidated ? "bg-orange-50" : "bg-emerald-50"}`}>
        <div className={`flex h-12 w-12 items-center justify-center rounded-full ${alreadyValidated ? "bg-orange-100" : "bg-emerald-100"}`}>
          {alreadyValidated
            ? <AlertTriangle className="h-6 w-6 text-orange-600" />
            : <CheckCircle2 className="h-6 w-6 text-emerald-600" />
          }
        </div>
        <div>
          <p className={`font-extrabold text-lg ${alreadyValidated ? "text-orange-700" : "text-emerald-700"}`}>
            {alreadyValidated ? "Déjà validé" : "Billet valide !"}
          </p>
          <p className="font-mono text-sm text-gray-500">{d.ticketNumber}</p>
        </div>
      </div>
      <div className="px-5 py-4 space-y-2 text-sm">
        <Row label="Passager">{d.passengerName}</Row>
        <Row label="Téléphone">{d.passengerPhone ?? "—"}</Row>
        <Row label="Siège">{d.seatNumber} ({d.seatClass})</Row>
        <Row label="Trajet">{d.route.origin} → {d.route.destination}</Row>
        <Row label="Départ">{formatDate(d.departureTime)}</Row>
        <Row label="Bus">{d.busPlate}</Row>
      </div>
    </div>
  );
}

function ColisResult({
  data,
}: {
  data: Awaited<ReturnType<typeof trackColisByQR>>;
}) {
  if (!data.success || !data.data) {
    return (
      <div className="card p-6 text-center space-y-3">
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
            <XCircle className="h-7 w-7 text-red-600" />
          </div>
        </div>
        <p className="font-bold text-red-700">Colis introuvable</p>
        <p className="text-sm text-red-500">{data.error}</p>
      </div>
    );
  }

  const d = data.data;
  const STATUS_COLORS: Record<string, string> = {
    ENREGISTRE: "bg-gray-100 text-gray-700",
    EN_TRANSIT: "bg-amber-100 text-amber-700",
    ARRIVE: "bg-blue-100 text-blue-700",
    LIVRE: "bg-emerald-100 text-emerald-700",
    ANNULE: "bg-red-100 text-red-700",
  };
  const STATUS_LABELS: Record<string, string> = {
    ENREGISTRE: "Enregistré",
    EN_TRANSIT: "En transit",
    ARRIVE: "Arrivé",
    LIVRE: "Livré",
    ANNULE: "Annulé",
  };

  return (
    <div className="card overflow-hidden border-amber-200">
      <div className="flex items-center gap-3 px-5 py-4 bg-amber-50">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
          <Package className="h-6 w-6 text-amber-700" />
        </div>
        <div>
          <p className="font-extrabold text-lg text-amber-800">Colis trouvé</p>
          <p className="font-mono text-sm text-gray-500">{d.codeTracking}</p>
        </div>
        <span className={`ml-auto rounded-full px-3 py-1 text-xs font-bold ${STATUS_COLORS[d.status] ?? "bg-gray-100 text-gray-700"}`}>
          {STATUS_LABELS[d.status] ?? d.status}
        </span>
      </div>
      <div className="px-5 py-4 space-y-2 text-sm">
        <Row label="Expéditeur">{d.expediteurNom}</Row>
        <Row label="Destinataire">{d.destinataireNom}</Row>
        {d.description && <Row label="Description">{d.description}</Row>}
        {d.poids && <Row label="Poids">{d.poids} kg</Row>}
        <Row label="Prix">{formatPrice(d.prix)}</Row>
        <Row label="Trajet">{d.route.origin} → {d.route.destination}</Row>
        <Row label="Départ">{formatDate(d.departureTime)}</Row>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</span>
      <span className="text-gray-900 font-medium">{children}</span>
    </div>
  );
}
