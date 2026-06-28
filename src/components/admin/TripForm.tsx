"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createTrip, updateTrip, type AdminTripWithDetails } from "@/actions/trip.actions";
import { formatPrice } from "@/lib/utils";
import type { Route, Bus, DriverProfile, User } from "@prisma/client";

type DriverOption = DriverProfile & { user: Pick<User, "id" | "name" | "email"> };

interface Props {
  routes: Route[];
  buses: Bus[];
  drivers: DriverOption[];
  trip?: AdminTripWithDetails;
}

function toDateInput(d: Date | string | null | undefined): string {
  if (!d) return "";
  return new Date(d).toISOString().split("T")[0];
}

function toTimeInput(d: Date | string | null | undefined): string {
  if (!d) return "";
  const dt = new Date(d);
  return `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
}

const STATUS_OPTIONS = [
  { value: "SCHEDULED", label: "Programmé" },
  { value: "BOARDING", label: "Embarquement" },
  { value: "ONGOING", label: "En cours" },
  { value: "COMPLETED", label: "Terminé" },
  { value: "CANCELLED", label: "Annulé" },
] as const;

export function TripForm({ routes, buses, drivers, trip }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [price, setPrice] = useState<string>(trip ? String(trip.price) : "");
  const [discountPrice, setDiscountPrice] = useState<string>(
    trip?.discountPrice ? String(trip.discountPrice) : ""
  );

  const isEdit = !!trip;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = isEdit
        ? await updateTrip(trip.id, formData)
        : await createTrip(formData);

      if (result.success) {
        setSuccess(result.message ?? "Succès !");
        if (!isEdit) router.push("/admin/voyages");
        else router.refresh();
      } else {
        setError(result.error ?? "Erreur inconnue.");
      }
    });
  }

  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <Link
          href="/admin/voyages"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">
            {isEdit ? "Modifier le voyage" : "Programmer un voyage"}
          </h1>
          <p className="text-sm text-gray-500">
            {isEdit
              ? `${trip.route.origin} → ${trip.route.destination}`
              : "Sélectionnez le trajet, le bus, le chauffeur et les horaires."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Feedback */}
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2.5 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {success}
          </div>
        )}

        {/* Section 1 — Trajet */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Trajet</h2>
          <div className="space-y-1.5">
            <label htmlFor="routeId" className="block text-sm font-medium text-gray-700">
              Trajet <span className="text-red-500">*</span>
            </label>
            {routes.length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg border border-orange-100 bg-orange-50 px-3 py-2.5 text-sm text-orange-700">
                <Info className="h-4 w-4 shrink-0" />
                Aucun trajet actif. Créez d'abord un trajet dans{" "}
                <Link href="/admin/trajets" className="underline font-medium">
                  Gestion des trajets
                </Link>.
              </div>
            ) : (
              <select
                id="routeId"
                name="routeId"
                required
                defaultValue={trip?.routeId ?? ""}
                className="input-field cursor-pointer"
              >
                <option value="">— Sélectionner un trajet —</option>
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.origin} → {r.destination}
                    {r.distance ? ` (${r.distance} km)` : ""}
                    {r.duration ? ` · ${Math.floor(r.duration / 60)}h${String(r.duration % 60).padStart(2, "0")}` : ""}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Section 2 — Ressources */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
            Bus &amp; Chauffeur
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Bus */}
            <div className="space-y-1.5">
              <label htmlFor="busId" className="block text-sm font-medium text-gray-700">
                Bus <span className="text-red-500">*</span>
              </label>
              {buses.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-orange-100 bg-orange-50 px-3 py-2.5 text-sm text-orange-700">
                  <Info className="h-4 w-4 shrink-0" />
                  Aucun bus disponible.
                </div>
              ) : (
                <select
                  id="busId"
                  name="busId"
                  required
                  defaultValue={trip?.busId ?? ""}
                  className="input-field cursor-pointer"
                >
                  <option value="">— Sélectionner un bus —</option>
                  {buses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.plateNumber} — {b.brand ? `${b.brand} ` : ""}{b.model} ({b.capacity} pl.)
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Chauffeur */}
            <div className="space-y-1.5">
              <label htmlFor="driverProfileId" className="block text-sm font-medium text-gray-700">
                Chauffeur
                <span className="ml-1.5 text-xs text-gray-400">(optionnel)</span>
              </label>
              <select
                id="driverProfileId"
                name="driverProfileId"
                defaultValue={trip?.driverProfileId ?? ""}
                className="input-field cursor-pointer"
              >
                <option value="">— Sans chauffeur assigné —</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.user.name}
                    {d.licenseNumber ? ` · Permis ${d.licenseNumber}` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-blue-50 px-3 py-2.5 text-xs text-blue-700">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Seuls les bus disponibles et les chauffeurs disponibles sans conflit horaire sont affichés.
            Les conflits de planning sont vérifiés lors de la validation.
          </div>
        </div>

        {/* Section 3 — Horaires */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Horaires</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">
                Date de départ <span className="text-red-500">*</span>
              </label>
              <input
                name="departureDate"
                type="date"
                required
                defaultValue={toDateInput(trip?.departureTime)}
                min={!isEdit ? new Date().toISOString().split("T")[0] : undefined}
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">
                Heure de départ <span className="text-red-500">*</span>
              </label>
              <input
                name="departureTime"
                type="time"
                required
                defaultValue={toTimeInput(trip?.departureTime)}
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">
                Date d'arrivée estimée
                <span className="ml-1.5 text-xs text-gray-400">(optionnel)</span>
              </label>
              <input
                name="arrivalDate"
                type="date"
                defaultValue={toDateInput(trip?.arrivalTime)}
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-gray-700">
                Heure d'arrivée estimée
                <span className="ml-1.5 text-xs text-gray-400">(optionnel)</span>
              </label>
              <input
                name="arrivalTime"
                type="time"
                defaultValue={toTimeInput(trip?.arrivalTime)}
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Section 4 — Tarification */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">Tarification</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                Prix du ticket (FCFA) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="price"
                  name="price"
                  type="number"
                  min={1}
                  step={0.01}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Ex : 1500"
                  className="input-field pr-14"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">
                  FCFA
                </span>
              </div>
              {price && Number(price) > 0 && (
                <p className="text-xs text-gray-500">{formatPrice(Number(price))}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="discountPrice" className="block text-sm font-medium text-gray-700">
                Prix réduit (FCFA)
                <span className="ml-1.5 text-xs text-gray-400">(optionnel)</span>
              </label>
              <div className="relative">
                <input
                  id="discountPrice"
                  name="discountPrice"
                  type="number"
                  min={1}
                  step={0.01}
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  placeholder="Ex : 1200"
                  className="input-field pr-14"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">
                  FCFA
                </span>
              </div>
              {discountPrice && Number(discountPrice) > 0 && (
                <p className="text-xs text-gray-500">{formatPrice(Number(discountPrice))}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 5 — Statut & Notes */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
            Statut &amp; Notes
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                Statut <span className="text-red-500">*</span>
              </label>
              <select
                id="status"
                name="status"
                required
                defaultValue={trip?.status ?? "SCHEDULED"}
                className="input-field cursor-pointer"
              >
                {STATUS_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
              Notes internes
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              defaultValue={trip?.notes ?? ""}
              placeholder="Informations spécifiques à ce voyage..."
              className="input-field resize-none"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button type="submit" loading={isPending} className="gap-2">
            <Save className="h-4 w-4" />
            {isEdit ? "Enregistrer les modifications" : "Programmer le voyage"}
          </Button>
          <Button type="button" variant="secondary" asChild>
            <Link href="/admin/voyages">Annuler</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}
