import { requireRole } from "@/lib/auth-helpers";
import { getAvailableTripsForBooking } from "@/actions/secretaire.actions";
import { NewColisForm } from "@/components/secretaire/NewColisForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Nouveau colis | Secrétariat" };

export default async function NouveauColisPage() {
  await requireRole("SECRETAIRE");

  const result = await getAvailableTripsForBooking();
  if (!result.success) return <p className="text-red-500">{result.error}</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-gray-900">Enregistrer un colis</h1>
        <p className="text-sm text-gray-500">Créer un bon de transport pour un colis</p>
      </div>
      <NewColisForm trips={result.data} />
    </div>
  );
}
