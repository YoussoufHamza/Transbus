"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { confirmReservationPayment } from "@/actions/reservation.actions";
import { useToast } from "@/lib/toast";
import { CheckCircle2, Loader2 } from "lucide-react";

export function ConfirmPaymentButton({ reservationId }: { reservationId: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function handleConfirm() {
    startTransition(async () => {
      const result = await confirmReservationPayment(reservationId);
      if (result.success && result.data) {
        toast.success(`Ticket émis : ${result.data.ticketNumber}`);
        router.refresh();
      } else {
        toast.error(result.error ?? "Erreur lors de la confirmation.");
      }
    });
  }

  return (
    <button
      onClick={handleConfirm}
      disabled={isPending}
      className="flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
    >
      {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
      Confirmer
    </button>
  );
}
