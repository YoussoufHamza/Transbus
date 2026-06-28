import Link from "next/link";
import { ArrowRight, Clock, Ticket } from "lucide-react";
import { formatPrice, formatDuration } from "@/lib/utils";

const POPULAR_ROUTES = [
  { origin: "Alger", destination: "Oran", price: 1200, duration: 270, daily: 8 },
  { origin: "Alger", destination: "Constantine", price: 1500, duration: 300, daily: 6 },
  { origin: "Alger", destination: "Béjaïa", price: 1000, duration: 210, daily: 5 },
  { origin: "Oran", destination: "Tlemcen", price: 800, duration: 120, daily: 4 },
  { origin: "Alger", destination: "Sétif", price: 1100, duration: 240, daily: 5 },
  { origin: "Constantine", destination: "Annaba", price: 600, duration: 90, daily: 7 },
];

export function PopularRoutes() {
  return (
    <section className="section-padding bg-gray-50">
      <div className="container-app">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <div className="mb-3 inline-block rounded-full bg-accent-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-accent-600">
            Trajets populaires
          </div>
          <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Les destinations les plus demandées
          </h2>
          <p className="text-base text-gray-500 sm:text-lg">
            Découvrez nos trajets phares avec des départs fréquents et des prix compétitifs.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR_ROUTES.map((route) => {
            const params = new URLSearchParams({
              origin: route.origin,
              destination: route.destination,
              date: new Date().toISOString().split("T")[0],
            });
            return (
              <Link
                key={`${route.origin}-${route.destination}`}
                href={`/voyages?${params.toString()}`}
                className="card group flex flex-col p-5 hover:border-brand-200 hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-lg font-bold text-gray-900">
                      <span>{route.origin}</span>
                      <ArrowRight className="h-4 w-4 text-brand-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      <span>{route.destination}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">{route.daily} départs/jour</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-extrabold text-brand-700">
                      {formatPrice(route.price)}
                    </div>
                    <div className="text-xs text-gray-400">par personne</div>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-gray-50 pt-4">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDuration(route.duration)}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                    <Ticket className="h-3.5 w-3.5" />
                    Réserver
                    <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/trajets"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800 transition-colors"
          >
            Voir tous les trajets
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
