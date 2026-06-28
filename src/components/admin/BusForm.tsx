"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, CheckCircle2, Bus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createBus, updateBus } from "@/actions/bus.actions";
import { BUS_AMENITIES, BUS_STATUS_LABELS } from "@/lib/constants";
import type { Bus as BusModel } from "@prisma/client";

// ─── Seat Preview ─────────────────────────────────────────────────────────────

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SPR = 4; // seats per row

function SeatPreview({ capacity }: { capacity: number }) {
  if (capacity < 1 || capacity > 100) return null;
  const rows = Math.ceil(capacity / SPR);
  const displayRows = Math.min(rows, 8);
  const hidden = rows - displayRows;

  return (
    <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
        <Bus className="h-3.5 w-3.5" />
        Aperçu — {capacity} place{capacity > 1 ? "s" : ""}
      </p>

      {/* Grid: row label + 4 seat cols + aisle */}
      <div className="flex flex-col gap-1">
        {Array.from({ length: displayRows }).map((_, rowIdx) => {
          const rowLabel = rowIdx < 26 ? ALPHABET[rowIdx] : "Z+";
          const seatsInRow = Math.min(SPR, capacity - rowIdx * SPR);
          const isVip = rowIdx === 0;
          const isPremium = rowIdx === 1;

          return (
            <div key={rowIdx} className="flex items-center gap-1">
              <span className="w-5 shrink-0 text-right text-[10px] font-bold text-gray-400">
                {rowLabel}
              </span>
              {/* Left block (2 seats) */}
              <div className="flex gap-1">
                {[1, 2].map((col) => {
                  const exists = col <= seatsInRow;
                  return (
                    <div
                      key={col}
                      title={exists ? `${rowLabel}${col}` : ""}
                      className={`flex h-6 w-6 items-center justify-center rounded-sm border text-[10px] font-medium transition-colors ${
                        !exists
                          ? "invisible"
                          : isVip
                          ? "border-purple-300 bg-purple-100 text-purple-700"
                          : isPremium
                          ? "border-blue-300 bg-blue-100 text-blue-700"
                          : "border-gray-300 bg-white text-gray-500"
                      }`}
                    >
                      {exists && col}
                    </div>
                  );
                })}
              </div>
              {/* Aisle */}
              <div className="w-3" />
              {/* Right block (2 seats) */}
              <div className="flex gap-1">
                {[3, 4].map((col) => {
                  const exists = col <= seatsInRow;
                  return (
                    <div
                      key={col}
                      title={exists ? `${rowLabel}${col}` : ""}
                      className={`flex h-6 w-6 items-center justify-center rounded-sm border text-[10px] font-medium transition-colors ${
                        !exists
                          ? "invisible"
                          : isVip
                          ? "border-purple-300 bg-purple-100 text-purple-700"
                          : isPremium
                          ? "border-blue-300 bg-blue-100 text-blue-700"
                          : "border-gray-300 bg-white text-gray-500"
                      }`}
                    >
                      {exists && col}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {hidden > 0 && (
          <p className="mt-1 text-center text-[10px] text-gray-400">
            + {hidden} rangée{hidden > 1 ? "s" : ""} supplémentaire{hidden > 1 ? "s" : ""}
          </p>
        )}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-3 border-t border-gray-200 pt-3">
        {[
          { cls: "border-purple-300 bg-purple-100", label: "VIP (rang A)" },
          { cls: "border-blue-300 bg-blue-100", label: "Premium (rang B)" },
          { cls: "border-gray-300 bg-white", label: "Standard" },
        ].map(({ cls, label }) => (
          <span key={label} className="flex items-center gap-1.5 text-[10px] text-gray-500">
            <span className={`h-3 w-3 rounded-sm border ${cls}`} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  bus?: BusModel & { seats: { id: string }[] };
}

const STATUS_OPTIONS = [
  { value: "AVAILABLE", label: BUS_STATUS_LABELS.AVAILABLE.label },
  { value: "MAINTENANCE", label: BUS_STATUS_LABELS.MAINTENANCE.label },
  { value: "UNAVAILABLE", label: BUS_STATUS_LABELS.UNAVAILABLE.label },
] as const;

export function BusForm({ bus }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [capacity, setCapacity] = useState(bus?.capacity ?? 40);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = bus ? await updateBus(bus.id, formData) : await createBus(formData);
      if (result.success) {
        setSuccess(result.message ?? "Succès !");
        if (!bus) router.push("/admin/bus");
        else router.refresh();
      } else {
        setError(result.error ?? "Erreur inconnue.");
      }
    });
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/admin/bus"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">
            {bus ? "Modifier le bus" : "Nouveau bus"}
          </h1>
          <p className="text-sm text-gray-500">
            {bus ? `Matricule : ${bus.plateNumber}` : "Renseignez les informations du bus."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="flex items-center gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2.5 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {success}
          </div>
        )}

        {/* Section Identité */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Identification</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="plateNumber" className="block text-sm font-medium text-gray-700">
                Matricule <span className="text-red-500">*</span>
              </label>
              <input
                id="plateNumber"
                name="plateNumber"
                type="text"
                required
                defaultValue={bus?.plateNumber ?? ""}
                placeholder="Ex : 35427-273-16"
                className="input-field font-mono uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                Statut <span className="text-red-500">*</span>
              </label>
              <select
                id="status"
                name="status"
                required
                defaultValue={bus?.status ?? "AVAILABLE"}
                className="input-field cursor-pointer"
              >
                {STATUS_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="brand" className="block text-sm font-medium text-gray-700">
                Marque
              </label>
              <input
                id="brand"
                name="brand"
                type="text"
                defaultValue={bus?.brand ?? ""}
                placeholder="Ex : Mercedes, Yutong..."
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="model" className="block text-sm font-medium text-gray-700">
                Modèle <span className="text-red-500">*</span>
              </label>
              <input
                id="model"
                name="model"
                type="text"
                required
                defaultValue={bus?.model ?? ""}
                placeholder="Ex : Tourismo, Crossway..."
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="year" className="block text-sm font-medium text-gray-700">
                Année
              </label>
              <input
                id="year"
                name="year"
                type="number"
                min={1990}
                max={new Date().getFullYear()}
                defaultValue={bus?.year ?? ""}
                placeholder="Ex : 2021"
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Section Capacité */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
            Capacité & Places
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="capacity" className="block text-sm font-medium text-gray-700">
              Nombre de places <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-3">
              <input
                id="capacity"
                name="capacity"
                type="number"
                min={1}
                max={100}
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="input-field max-w-[140px]"
              />
              <p className="text-sm text-gray-500">
                {bus && bus.seats.length > 0 ? (
                  <>
                    {bus.seats.length} places actuelles.{" "}
                    {capacity > bus.seats.length && (
                      <span className="text-green-600">
                        +{capacity - bus.seats.length} seront ajoutées.
                      </span>
                    )}
                    {capacity < bus.seats.length && (
                      <span className="text-orange-600">
                        -{bus.seats.length - capacity} seront désactivées.
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-brand-600">
                    {capacity} places seront générées automatiquement.
                  </span>
                )}
              </p>
            </div>
          </div>

          <SeatPreview capacity={capacity} />
        </div>

        {/* Section Commodités */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Commodités</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {BUS_AMENITIES.map(({ value, label }) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5 text-sm font-medium text-gray-700 hover:border-brand-200 hover:bg-brand-50 has-[:checked]:border-brand-300 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700 transition-colors"
              >
                <input
                  type="checkbox"
                  name="amenities"
                  value={value}
                  defaultChecked={bus?.amenities?.includes(value)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-700"
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="card p-6 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Notes</h2>
          <textarea
            name="notes"
            rows={3}
            defaultValue={bus?.notes ?? ""}
            placeholder="Informations supplémentaires (entretien, particularités...)"
            className="input-field resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button type="submit" loading={isPending} className="gap-2">
            <Save className="h-4 w-4" />
            {bus ? "Enregistrer les modifications" : "Créer le bus"}
          </Button>
          <Button type="button" variant="secondary" asChild>
            <Link href="/admin/bus">Annuler</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}
