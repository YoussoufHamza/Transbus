"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { createDriver, updateDriver, type DriverWithDetails } from "@/actions/driver.actions";

interface Props {
  driver?: DriverWithDetails;
}

export function DriverForm({ driver }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const isEdit = !!driver;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = isEdit
        ? await updateDriver(driver.id, formData)
        : await createDriver(formData);

      if (result.success) {
        setSuccess(result.message ?? "Succès !");
        if (!isEdit) router.push("/admin/chauffeurs");
        else router.refresh();
      } else {
        setError(result.error ?? "Erreur inconnue.");
      }
    });
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <Link
          href="/admin/chauffeurs"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">
            {isEdit ? "Modifier le chauffeur" : "Nouveau chauffeur"}
          </h1>
          <p className="text-sm text-gray-500">
            {isEdit ? driver.user.name : "Créer un compte chauffeur avec ses informations."}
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

        {/* Informations personnelles */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
            Informations personnelles
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Nom complet <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                defaultValue={driver?.user.name ?? ""}
                placeholder="Ex : Mohamed Benali"
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                disabled={isEdit}
                defaultValue={driver?.user.email ?? ""}
                placeholder="chauffeur@email.com"
                className={`input-field ${isEdit ? "bg-gray-50 text-gray-400 cursor-not-allowed" : ""}`}
              />
              {isEdit && (
                <p className="text-xs text-gray-400">L'email ne peut pas être modifié.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                Téléphone
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                defaultValue={driver?.user.phone ?? ""}
                placeholder="+213 6XX XX XX XX"
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Permis de conduire */}
        <div className="card p-6 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
            Permis de conduire
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="licenseNumber" className="block text-sm font-medium text-gray-700">
                Numéro de permis <span className="text-red-500">*</span>
              </label>
              <input
                id="licenseNumber"
                name="licenseNumber"
                type="text"
                required
                defaultValue={driver?.licenseNumber ?? ""}
                placeholder="Ex : DZ-2019-12345"
                className="input-field font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="licenseExpiry" className="block text-sm font-medium text-gray-700">
                Date d'expiration
              </label>
              <input
                id="licenseExpiry"
                name="licenseExpiry"
                type="date"
                defaultValue={
                  driver?.licenseExpiry
                    ? new Date(driver.licenseExpiry).toISOString().split("T")[0]
                    : ""
                }
                className="input-field"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="experience" className="block text-sm font-medium text-gray-700">
                Années d'expérience
              </label>
              <input
                id="experience"
                name="experience"
                type="number"
                min={0}
                max={50}
                defaultValue={driver?.experience ?? 0}
                className="input-field"
              />
            </div>
          </div>
        </div>

        {/* Mot de passe (uniquement création) */}
        {!isEdit && (
          <div className="card p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500">
              Accès au compte
            </h2>
            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Mot de passe <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Min. 8 caractères, 1 majuscule, 1 chiffre"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-gray-400">
                Le chauffeur pourra modifier son mot de passe depuis son espace.
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button type="submit" loading={isPending} className="gap-2">
            <Save className="h-4 w-4" />
            {isEdit ? "Enregistrer les modifications" : "Créer le compte chauffeur"}
          </Button>
          <Button type="button" variant="secondary" asChild>
            <Link href="/admin/chauffeurs">Annuler</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}
