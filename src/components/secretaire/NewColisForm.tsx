"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { registerColis } from "@/actions/secretaire.actions";
import { formatPrice, formatDate } from "@/lib/utils";
import { useToast } from "@/lib/toast";
import { Loader2, CheckCircle2, QrCode } from "lucide-react";
import QRCode from "react-qr-code";

type Trip = {
  id: string;
  departureTime: Date;
  price: number;
  status: string;
  route: { origin: string; destination: string };
  bus: { capacity: number; plateNumber: string };
  _count: { reservations: number };
};

interface Props {
  trips: Trip[];
}

export function NewColisForm({ trips }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [tripId, setTripId] = useState("");
  const [expediteurNom, setExpediteurNom] = useState("");
  const [expediteurPhone, setExpediteurPhone] = useState("");
  const [destinataireNom, setDestinatairenom] = useState("");
  const [destinatairePhone, setDestinatairePhone] = useState("");
  const [description, setDescription] = useState("");
  const [poids, setPoids] = useState("");
  const [prix, setPrix] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MOBILE_MONEY" | "BANK_TRANSFER">("CASH");
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState<{ codeTracking: string; qrCode: string } | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tripId || !expediteurNom || !expediteurPhone || !destinataireNom || !prix) return;

    startTransition(async () => {
      const result = await registerColis({
        tripId,
        expediteurNom,
        expediteurPhone,
        destinataireNom,
        destinatairePhone: destinatairePhone || undefined,
        description: description || undefined,
        poids: poids ? parseFloat(poids) : undefined,
        prix: parseFloat(prix),
        paymentMethod,
        notes: notes || undefined,
      });

      if (result.success && result.data) {
        toast.success(`Colis enregistré ! Code : ${result.data.codeTracking}`);
        setDone({ codeTracking: result.data.codeTracking, qrCode: result.data.qrCode });
      } else {
        toast.error(result.error ?? "Erreur lors de l'enregistrement.");
      }
    });
  }

  if (done) {
    return (
      <div className="card p-8 text-center space-y-6">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
            <CheckCircle2 className="h-8 w-8 text-amber-600" />
          </div>
        </div>
        <h2 className="text-xl font-extrabold text-gray-900">Colis enregistré !</h2>
        <p className="text-sm font-mono font-bold text-gray-700">{done.codeTracking}</p>
        {/* QR Code imprimable */}
        <div className="flex justify-center">
          <div className="rounded-2xl border-2 border-gray-100 bg-white p-4 inline-block">
            <QRCode
              value={done.qrCode}
              size={160}
              level="H"
              style={{ height: "auto", width: "160px" }}
              viewBox="0 0 256 256"
            />
          </div>
        </div>
        <p className="text-xs text-gray-400 flex items-center justify-center gap-1">
          <QrCode className="h-3.5 w-3.5" />
          Scanner pour suivre ce colis
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => {
              setDone(null);
              setExpediteurNom(""); setExpediteurPhone(""); setDestinatairenom("");
              setDestinatairePhone(""); setDescription(""); setPoids(""); setPrix("");
            }}
            className="btn-secondary text-sm"
          >
            Nouveau colis
          </button>
          <button
            onClick={() => window.print()}
            className="btn-primary text-sm"
          >
            Imprimer
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Voyage */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">1. Voyage</h2>
        <select
          value={tripId}
          onChange={(e) => setTripId(e.target.value)}
          className="input-field"
          required
        >
          <option value="">Sélectionner un voyage…</option>
          {trips.map((t) => (
            <option key={t.id} value={t.id}>
              {t.route.origin} → {t.route.destination} — {formatDate(t.departureTime)}
            </option>
          ))}
        </select>
      </div>

      {/* Expéditeur */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">2. Expéditeur</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Nom complet *</label>
            <input type="text" value={expediteurNom} onChange={(e) => setExpediteurNom(e.target.value)}
              placeholder="Nom de l'expéditeur" className="input-field" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Téléphone *</label>
            <input type="tel" value={expediteurPhone} onChange={(e) => setExpediteurPhone(e.target.value)}
              placeholder="+235 66 ..." className="input-field" required />
          </div>
        </div>
      </div>

      {/* Destinataire */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">3. Destinataire</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Nom complet *</label>
            <input type="text" value={destinataireNom} onChange={(e) => setDestinatairenom(e.target.value)}
              placeholder="Nom du destinataire" className="input-field" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Téléphone</label>
            <input type="tel" value={destinatairePhone} onChange={(e) => setDestinatairePhone(e.target.value)}
              placeholder="+235 66 ..." className="input-field" />
          </div>
        </div>
      </div>

      {/* Détails colis */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">4. Détails du colis</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="Vêtements, électronique…" className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Poids (kg)</label>
            <input type="number" value={poids} onChange={(e) => setPoids(e.target.value)}
              placeholder="0.0" step="0.1" min="0" className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Prix de transport (FCFA) *</label>
            <input type="number" value={prix} onChange={(e) => setPrix(e.target.value)}
              placeholder="0" min="0" className="input-field" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Notes</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="Fragile, urgent…" className="input-field" />
          </div>
        </div>
      </div>

      {/* Paiement */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">5. Mode de paiement</h2>
        <div className="flex flex-wrap gap-2">
          {(["CASH", "MOBILE_MONEY", "BANK_TRANSFER"] as const).map((m) => {
            const labels = { CASH: "Espèces", MOBILE_MONEY: "Mobile Money", BANK_TRANSFER: "Virement" };
            return (
              <button key={m} type="button" onClick={() => setPaymentMethod(m)}
                className={`rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${
                  paymentMethod === m
                    ? "border-amber-600 bg-amber-600 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {labels[m]}
              </button>
            );
          })}
        </div>
        {prix && (
          <div className="rounded-lg bg-amber-50 border border-amber-100 px-4 py-3">
            <span className="text-sm text-amber-800">À encaisser : </span>
            <span className="text-lg font-extrabold text-amber-900">{formatPrice(parseFloat(prix) || 0)}</span>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending || !tripId || !expediteurNom || !expediteurPhone || !destinataireNom || !prix}
        className="btn-primary w-full"
        style={{ background: isPending ? undefined : "#d97706" }}
      >
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Enregistrer le colis
      </button>
    </form>
  );
}
