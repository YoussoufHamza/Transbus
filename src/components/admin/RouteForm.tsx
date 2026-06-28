"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createRoute, updateRoute } from "@/actions/route.actions";
import { ALGERIAN_WILAYAS } from "@/lib/constants";
import type { Route } from "@prisma/client";

interface Props {
  route?: Route;
}

export function RouteForm({ route }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = route
        ? await updateRoute(route.id, formData)
        : await createRoute(formData);

      if (result.success) {
        setSuccess(result.message ?? "Succès !");
        if (!route) {
          router.push("/admin/trajets");
        } else {
          router.refresh();
        }
      } else {
        setError(result.error ?? "Erreur inconnue.");
      }
    });
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <Link
          href="/admin/trajets"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">
            {route ? "Modifier le trajet" : "Nouveau trajet"}
          </h1>
          <p className="text-sm text-gray-500">
            {route
              ? `${route.origin} → ${route.destination}`
              : "Définissez une nouvelle liaison entre deux villes."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-6 p-6">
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

        {/* Origin / Destination */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="origin" className="block text-sm font-medium text-gray-700">
              Ville de départ <span className="text-red-500">*</span>
            </label>
            <select
              id="origin"
              name="origin"
              required
              defaultValue={route?.origin ?? ""}
              className="input-field cursor-pointer"
            >
              <option value="" disabled>Sélectionner...</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="destination" className="block text-sm font-medium text-gray-700">
              Ville d'arrivée <span className="text-red-500">*</span>
            </label>
            <select
              id="destination"
              name="destination"
              required
              defaultValue={route?.destination ?? ""}
              className="input-field cursor-pointer"
            >
              <option value="" disabled>Sélectionner...</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Distance / Duration */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="distance" className="block text-sm font-medium text-gray-700">
              Distance (km) <span className="text-gray-400 font-normal">optionnel</span>
            </label>
            <input
              id="distance"
              name="distance"
              type="number"
              min="1"
              step="0.1"
              defaultValue={route?.distance ?? ""}
              placeholder="Ex : 355"
              className="input-field"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="duration" className="block text-sm font-medium text-gray-700">
              Durée (minutes) <span className="text-gray-400 font-normal">optionnel</span>
            </label>
            <input
              id="duration"
              name="duration"
              type="number"
              min="1"
              defaultValue={route?.duration ?? ""}
              placeholder="Ex : 270"
              className="input-field"
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">
            Description <span className="text-gray-400 font-normal">optionnel</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={route?.description ?? ""}
            placeholder="Informations supplémentaires sur ce trajet..."
            className="input-field resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 border-t border-gray-100 pt-4">
          <Button type="submit" loading={isPending} className="gap-2">
            <Save className="h-4 w-4" />
            {route ? "Enregistrer les modifications" : "Créer le trajet"}
          </Button>
          <Button type="button" variant="secondary" asChild>
            <Link href="/admin/trajets">Annuler</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}
