import type { Metadata } from "next";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { PopularRoutes } from "@/components/home/PopularRoutes";
import { APP_NAME, APP_DESCRIPTION } from "@/lib/constants";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: `${APP_NAME} — Réservez votre bus en ligne`,
  description: APP_DESCRIPTION,
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FeaturesSection />
      <PopularRoutes />
      <HowItWorksSection />
      <CtaSection />
    </>
  );
}

function HowItWorksSection() {
  const STEPS = [
    {
      step: "01",
      title: "Choisissez votre trajet",
      desc: "Sélectionnez votre ville de départ, d'arrivée et la date souhaitée.",
    },
    {
      step: "02",
      title: "Sélectionnez votre place",
      desc: "Choisissez votre siège parmi les places disponibles sur le plan du bus.",
    },
    {
      step: "03",
      title: "Payez et recevez votre ticket",
      desc: "Réglez en ligne ou en agence. Votre ticket QR est généré instantanément.",
    },
    {
      step: "04",
      title: "Voyagez sereinement",
      desc: "Présentez votre ticket QR à l'agent et profitez de votre voyage.",
    },
  ];

  return (
    <section className="section-padding bg-white">
      <div className="container-app">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <div className="mb-3 inline-block rounded-full bg-green-50 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-green-700">
            Comment ça marche
          </div>
          <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Réservez en 4 étapes simples
          </h2>
        </div>

        <div className="relative">
          {/* Connecting line on desktop */}
          <div
            aria-hidden="true"
            className="absolute left-0 right-0 top-8 hidden h-0.5 bg-gradient-to-r from-transparent via-brand-200 to-transparent lg:block"
          />
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ step, title, desc }) => (
              <div key={step} className="relative flex flex-col items-center text-center">
                <div className="relative z-10 mb-5 flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-brand-700 shadow-lg shadow-brand-700/30">
                  <span className="text-lg font-extrabold text-white">{step}</span>
                </div>
                <h3 className="mb-2 text-base font-bold text-gray-900">{title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CtaSection() {
  return (
    <section className="section-padding bg-gradient-to-br from-brand-700 to-brand-900">
      <div className="container-app">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Prêt pour votre prochain voyage ?
          </h2>
          <p className="mb-8 text-base text-white/70 sm:text-lg">
            Rejoignez des milliers de voyageurs qui font confiance à ABOU HAMAMA TRANS
            pour leurs déplacements à travers l'Algérie.
          </p>

          <ul className="mb-10 flex flex-wrap justify-center gap-4 text-sm text-white/80">
            {[
              "Paiement sécurisé",
              "Annulation flexible",
              "Support 24h/24",
              "Prix garantis",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-accent-400 shrink-0" />
                {item}
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/voyages"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-base font-bold text-brand-700 hover:bg-gray-50 transition-colors"
            >
              Réserver maintenant
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-8 py-3.5 text-base font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Nous contacter
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
