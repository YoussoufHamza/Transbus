"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PlayCircle, CheckCircle2, Loader2, AlertTriangle } from "lucide-react";
import { driverUpdateTripStatus } from "@/actions/driver.actions";

interface Props {
  tripId: string;
  currentStatus: string;
}

export function TripStatusButton({ tripId, currentStatus }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canStart = currentStatus === "BOARDING";
  const canFinish = currentStatus === "ONGOING";

  if (!canStart && !canFinish) return null;

  const action = canStart ? "ONGOING" : "COMPLETED";
  const Icon = canStart ? PlayCircle : CheckCircle2;
  const label = canStart ? "Démarrer le voyage" : "Terminer le voyage";
  const confirmText = canStart
    ? "Confirmer le démarrage du voyage ? Le bus sera marqué « En route »."
    : "Confirmer la fin du voyage ? Les réservations confirmées seront marquées utilisées.";
  const btnColor = canStart
    ? "bg-green-600 hover:bg-green-700"
    : "bg-brand-700 hover:bg-brand-800";

  function handleAction() {
    setError(null);
    startTransition(async () => {
      const result = await driverUpdateTripStatus(tripId, action);
      if (result.success) {
        setSuccessMsg(result.message ?? "Statut mis à jour.");
        setShowConfirm(false);
        router.refresh();
      } else {
        setError(result.error ?? null);
        setShowConfirm(false);
      }
    });
  }

  if (successMsg) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 px-5 py-4 text-green-700">
        <CheckCircle2 className="h-5 w-5 shrink-0" />
        <p className="font-semibold">{successMsg}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {!showConfirm ? (
        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          className={`flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white transition-colors ${btnColor}`}
        >
          <Icon className="h-5 w-5" />
          {label}
        </button>
      ) : (
        <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-5">
          <div className="mb-4 flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-sm text-amber-800">{confirmText}</p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleAction}
              disabled={isPending}
              className={`flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-70 ${btnColor}`}
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirmer
            </button>
            <button
              type="button"
              onClick={() => setShowConfirm(false)}
              disabled={isPending}
              className="flex-1 rounded-full border border-gray-200 bg-white py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
