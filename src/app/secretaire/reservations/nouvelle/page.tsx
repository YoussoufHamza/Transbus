import { requireRole } from "@/lib/auth-helpers";
import { getAvailableTripsForBooking } from "@/actions/secretaire.actions";
import { NewReservationForm } from "@/components/secretaire/NewReservationForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nouvelle réservation | Secrétariat" };

export default async function NouvelleReservationPage({
  searchParams,
}: {
  searchParams: { tripId?: string };
}) {
  await requireRole("SECRETAIRE");

  const result = await getAvailableTripsForBooking();
  if (!result.success) return <p className="text-red-500">{result.error}</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">Nouvelle réservation</h1>
        <p className="text-sm text-gray-500">Enregistrer un passager sur un voyage</p>
      </div>
      <NewReservationForm trips={result.data} defaultTripId={searchParams.tripId} />
    </div>
  );
}
