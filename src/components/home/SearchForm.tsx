"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Calendar, Users, Search, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ALGERIAN_WILAYAS } from "@/lib/constants";

export function SearchForm() {
  const router = useRouter();
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [passengers, setPassengers] = useState(1);

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!origin || !destination || !date) return;
    const params = new URLSearchParams({ origin, destination, date, passengers: String(passengers) });
    router.push(`/voyages?${params.toString()}`);
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-xl shadow-brand-950/20 p-6">
      <h2 className="mb-5 text-center text-lg font-bold text-gray-900">
        Trouver un voyage
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Origin / Destination */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600" />
            <select
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              required
              className="input-field pl-9 cursor-pointer"
            >
              <option value="" disabled>Ville de départ</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w} disabled={w === destination}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            title="Échanger départ / arrivée"
            className="flex h-10 w-10 shrink-0 items-center justify-center self-center rounded-full border border-gray-200 bg-white text-gray-500 hover:border-brand-300 hover:text-brand-600 hover:bg-brand-50 transition-colors"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-500" />
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              required
              className="input-field pl-9 cursor-pointer"
            >
              <option value="" disabled>Ville d'arrivée</option>
              {ALGERIAN_WILAYAS.map((w) => (
                <option key={w} value={w} disabled={w === origin}>
                  {w}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date / Passengers */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="date"
              value={date}
              min={today}
              onChange={(e) => setDate(e.target.value)}
              required
              className="input-field pl-9"
            />
          </div>

          <div className="relative">
            <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <select
              value={passengers}
              onChange={(e) => setPassengers(Number(e.target.value))}
              className="input-field pl-9 cursor-pointer"
            >
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "passager" : "passagers"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full gap-2">
          <Search className="h-5 w-5" />
          Rechercher
        </Button>
      </form>
    </div>
  );
}
