import { getTripFormData } from "@/actions/trip.actions";
import { TripForm } from "@/components/admin/TripForm";

export const metadata = { title: "Programmer un voyage | Admin" };

export default async function NouveauVoyagePage() {
  const { routes, buses, drivers } = await getTripFormData();

  return (
    <div className="section-padding">
      <TripForm routes={routes} buses={buses} drivers={drivers} />
    </div>
  );
}
