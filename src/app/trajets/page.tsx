import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { MapPin, Clock, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nos trajets | ABOU HAMAMA Trans",
  description: "Découvrez tous nos trajets interurbains disponibles en Algérie.",
};

export default async function TrajetsPage() {
  const routes = await db.route.findMany({
    where: { isActive: true },
    orderBy: [{ origin: "asc" }, { destination: "asc" }],
    include: {
      _count: { select: { trips: { where: { status: { in: ["SCHEDULED", "BOARDING"] } } } } },
      trips: {
        where: { status: { in: ["SCHEDULED", "BOARDING"] }, departureTime: { gte: new Date() } },
        orderBy: { price: "asc" },
        take: 1,
        select: { price: true },
      },
    },
  });

  const formatDuration = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h${m > 0 ? `${m.toString().padStart(2, "0")}` : ""}` : `${m}min`;
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <div className="bg-gray-50 border-b border-gray-100">
        <div className="container-app py-12 md:py-16">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="h-5 w-5 text-brand-600" />
            <span className="text-sm font-bold uppercase tracking-wide text-brand-600">Nos destinations</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight">
            Trajets disponibles
          </h1>
          <p className="mt-3 max-w-xl text-base text-gray-500">
            Voyagez confortablement entre les grandes villes d&apos;Algérie avec ABOU HAMAMA Trans.
          </p>
        </div>
      </div>

      {/* Grille des routes */}
      <div className="container-app py-12">
        {routes.length === 0 ? (
          <div className="flex flex-col items-center py-24 text-center">
            <MapPin className="h-12 w-12 text-gray-200 mb-4" />
            <p className="text-lg font-semibold text-gray-500">Aucun trajet disponible pour le moment.</p>
            <p className="text-sm text-gray-400 mt-1">Revenez bientôt pour découvrir nos nouvelles destinations.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {routes.map((route) => {
              const minPrice = route.trips[0]?.price ?? null;
              const availableTrips = route._count.trips;
              return (
                <Link
                  key={route.id}
                  href={`/reservation?origin=${encodeURIComponent(route.origin)}&destination=${encodeURIComponent(route.destination)}`}
                  className="group card p-5 hover:border-brand-200 transition-all"
                >
                  {/* Origine → Destination */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-extrabold text-gray-900 text-lg truncate">{route.origin}</p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-brand-400 group-hover:text-brand-600 transition-colors" />
                    <div className="flex-1 min-w-0 text-right">
                      <p className="font-extrabold text-gray-900 text-lg truncate">{route.destination}</p>
                    </div>
                  </div>

                  {/* Infos */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3 text-gray-500">
                      {route.distance && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {route.distance} km
                        </span>
                      )}
                      {route.duration && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(route.duration)}
                        </span>
                      )}
                    </div>
                    {minPrice !== null ? (
                      <span className="font-bold text-brand-700">
                        Dès {formatPrice(minPrice)}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">Prix variable</span>
                    )}
                  </div>

                  {/* Disponibilité */}
                  <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs text-gray-400">
                      {availableTrips > 0
                        ? `${availableTrips} départ(s) disponible(s)`
                        : "Aucun départ prévu"}
                    </span>
                    <span className={`text-xs font-semibold rounded-full px-2.5 py-0.5 ${
                      availableTrips > 0
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-400"
                    }`}>
                      {availableTrips > 0 ? "Disponible" : "Indisponible"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
