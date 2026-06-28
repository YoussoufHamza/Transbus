import Link from "next/link";
import { ArrowRight, Bus, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SearchForm } from "./SearchForm";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800">
      {/* Background pattern */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <div className="container-app relative py-20 md:py-28 lg:py-32">
        <div className="mx-auto max-w-4xl text-center">
          {/* Trust badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/80 backdrop-blur-sm">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-3 w-3 fill-accent-400 text-accent-400" />
              ))}
            </div>
            <span>+50 000 voyageurs satisfaits</span>
          </div>

          {/* Heading */}
          <h1 className="mb-6 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
            Voyagez partout
            <br />
            <span className="text-accent-400">en Algérie</span>
            <br />
            en toute sérénité
          </h1>

          <p className="mx-auto mb-10 max-w-xl text-base text-white/70 sm:text-lg">
            Réservez votre ticket de bus en quelques clics. Départs réguliers,
            prix transparents et confort garanti sur tous nos trajets.
          </p>

          {/* CTAs */}
          <div className="mb-12 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button size="lg" asChild>
              <Link href="/voyages" className="gap-2">
                Voir les voyages
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link href="/trajets">Nos trajets</Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="mb-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { value: "48", label: "Wilayas desservies" },
              { value: "200+", label: "Départs par jour" },
              { value: "50K+", label: "Clients satisfaits" },
              { value: "99%", label: "Ponctualité" },
            ].map(({ value, label }) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/5 py-4 backdrop-blur-sm">
                <div className="text-2xl font-bold text-white sm:text-3xl">{value}</div>
                <div className="mt-0.5 text-xs text-white/60">{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Search form */}
        <div className="mx-auto max-w-3xl">
          <SearchForm />
        </div>
      </div>

      {/* Bottom wave */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
          <path d="M0 60L1440 60L1440 30C1200 0 960 60 720 30C480 0 240 60 0 30L0 60Z" fill="white" />
        </svg>
      </div>
    </section>
  );
}
