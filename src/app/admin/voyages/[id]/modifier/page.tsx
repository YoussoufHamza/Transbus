import { notFound } from "next/navigation";
import {
  getAdminTripById,
  getTripFormData,
  getTripSeats,
} from "@/actions/trip.actions";
import { TripForm } from "@/components/admin/TripForm";
import { SeatMap } from "@/components/admin/SeatMap";
import { Badge } from "@/components/ui/Badge";
import { TRIP_STATUS_LABELS } from "@/lib/constants";
import { formatDate, formatPrice } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Modifier le voyage | Admin" };

interface Props {
  params: { id: string };
}

export default async function ModifierVoyagePage({ params }: Props) {
  const [tripResult, formData, seatsResult] = await Promise.all([
    getAdminTripById(params.id),
    getTripFormData(params.id),
    getTripSeats(params.id),
  ]);

  if (!tripResult.success || !tripResult.data) notFound();

  const trip = tripResult.data;
  const seats = seatsResult.success ? seatsResult.data! : [];

  const statusCfg = TRIP_STATUS_LABELS[trip.status];
  const isTerminal = ["COMPLETED", "CANCELLED"].includes(trip.status);

  return (
    <div className="section-padding space-y-10">
      {/* Résumé rapide */}
      <div className="flex flex-wrap items-start gap-6 rounded-2xl border border-gray-100 bg-gray-50 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Trajet</p>
          <p className="mt-0.5 text-lg font-extrabold text-gray-900">
            {trip.route.origin} → {trip.route.destination}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Départ</p>
          <p className="mt-0.5 text-sm font-semibold text-gray-900">
            {formatDate(trip.departureTime)}
          </p>
        </div>
        {trip.arrivalTime && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Arrivée</p>
            <p className="mt-0.5 text-sm font-semibold text-gray-900">
              {formatDate(trip.arrivalTime)}
            </p>
          </div>
        )}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Prix</p>
          <p className="mt-0.5 text-sm font-semibold text-gray-900">{formatPrice(trip.price)}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Bus</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-gray-900">
            {trip.bus.plateNumber}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Chauffeur</p>
          <p className="mt-0.5 text-sm font-semibold text-gray-900">
            {trip.driverProfile?.user.name ?? "Non assigné"}
          </p>
        </div>
        <div className="ml-auto">
          <Badge
            color={
              trip.status === "SCHEDULED"
                ? "blue"
                : trip.status === "BOARDING"
                ? "yellow"
                : trip.status === "ONGOING"
                ? "green"
                : trip.status === "COMPLETED"
                ? "gray"
                : "red"
            }
            className="text-xs px-3 py-1"
          >
            {statusCfg?.label ?? trip.status}
          </Badge>
        </div>
      </div>

      {isTerminal && (
        <div className="rounded-xl border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-orange-700">
          Ce voyage est{" "}
          <strong>{trip.status === "COMPLETED" ? "terminé" : "annulé"}</strong> — les champs sont
          en lecture seule. Modifiez le statut depuis la liste des voyages si nécessaire.
        </div>
      )}

      <div className="grid gap-10 xl:grid-cols-[1fr_400px]">
        {/* Formulaire de modification */}
        <div>
          <TripForm
            routes={formData.routes}
            buses={formData.buses}
            drivers={formData.drivers}
            trip={trip}
          />
        </div>

        {/* Plan des places */}
        <div>
          <div className="card p-5">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-gray-500">
              Occupation des places
            </h2>
            <SeatMap
              seats={seats}
              reserved={trip._count.reservations}
              total={trip._count.totalSeats}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
