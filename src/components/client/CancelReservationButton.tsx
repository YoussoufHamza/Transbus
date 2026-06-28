"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, XCircle, Loader2 } from "lucide-react";
import { cancelMyReservation } from "@/actions/client.actions";

interface Props {
  reservationId: string;
  tripLabel: string;
}

export function CancelReservationButton({ reservationId, tripLabel }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleCancel() {
    setError(null);
    startTransition(async () => {
      const result = await cancelMyReservation(reservationId);
      if (result.success) {
        setShowConfirm(false);
        router.refresh();
      } else {
        setError(result.error ?? "Erreur lors de l'annulation.");
        setShowConfirm(false);
      }
    });
  }

  if (!showConfirm) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-orange-100 bg-orange-50 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" />
            <div>
              <p className="font-semibold text-orange-800">Annuler cette réservation</p>
              <p className="mt-0.5 text-sm text-orange-600">
                Possible tant que le voyage n'a pas commencé. Votre place sera libérée et le ticket invalidé.
              </p>
              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                className="mt-3 rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
              >
                Annuler la réservation
              </button>
            </div>
          </div>
        </div>
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border-2 border-red-200 bg-white p-5 shadow-sm">
      <p className="font-bold text-gray-900">Confirmer l'annulation ?</p>
      <p className="mt-1 text-sm text-gray-600">
        Votre réservation <strong>{tripLabel}</strong> sera définitivement annulée.
      </p>
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={handleCancel}
          disabled={isPending}
          className="flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700 transition-colors disabled:opacity-70"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <XCircle className="h-4 w-4" />
          )}
          Oui, annuler
        </button>
        <button
          type="button"
          onClick={() => setShowConfirm(false)}
          disabled={isPending}
          className="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Garder la réservation
        </button>
      </div>
      {error && (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}
