import { Shield, Clock, MapPin, Headphones } from "lucide-react";

const FEATURES = [
  {
    Icon: Shield,
    title: "Sécurisé & Fiable",
    description:
      "Paiements sécurisés et tickets QR vérifiables. Voyagez en toute tranquillité d'esprit.",
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    Icon: Clock,
    title: "Réservation rapide",
    description:
      "Réservez votre place en moins de 2 minutes depuis n'importe où, à n'importe quelle heure.",
    color: "text-green-600",
    bg: "bg-green-50",
  },
  {
    Icon: MapPin,
    title: "Vaste réseau",
    description:
      "Réseau couvrant les principales villes d'Algérie avec des départs réguliers chaque jour.",
    color: "text-orange-600",
    bg: "bg-orange-50",
  },
  {
    Icon: Headphones,
    title: "Support 24/7",
    description:
      "Notre équipe est disponible pour vous aider avant, pendant et après votre voyage.",
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
];

export function FeaturesSection() {
  return (
    <section className="section-padding bg-white">
      <div className="container-app">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <div className="mb-3 inline-block rounded-full bg-brand-50 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-brand-700">
            Pourquoi nous choisir
          </div>
          <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Le voyage simplifié, du début à la fin
          </h2>
          <p className="text-base text-gray-500 sm:text-lg">
            ABOU HAMAMA TRANS vous offre une expérience de voyage moderne et confortable.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ Icon, title, description, color, bg }) => (
            <div key={title} className="card group p-6 hover:border-brand-100 transition-all">
              <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${bg}`}>
                <Icon className={`h-6 w-6 ${color}`} />
              </div>
              <h3 className="mb-2 text-base font-bold text-gray-900">{title}</h3>
              <p className="text-sm leading-relaxed text-gray-500">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
