"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Calendar, ArrowLeftRight, Search, RotateCcw } from "lucide-react";
import { ALGERIAN_WILAYAS } from "@/lib/constants";

interface Props {
  defaultOrigin?: string;
  defaultDestination?: string;
  defaultDate?: string;
}

export function TripSearchForm({ defaultOrigin = "", defaultDestination = "", defaultDate = "" }: Props) {
  const router = useRouter();
  const today = new Date().toISOString().split("T")[0];

  const [origin, setOrigin] = useState(defaultOrigin);
  const [destination, setDestination] = useState(defaultDestination);
  const [date, setDate] = useState(defaultDate || today);

  function handleSwap() {
    setOrigin(destination);
    setDestination(origin);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!origin || !destination || !date) return;
    const params = new URLSearchParams({ origin, destination, date });
    router.push(`/voyages?${params.toString()}`);
  }

  function handleReset() {
    setOrigin("");
    setDestination("");
    setDate(today);
    router.push("/voyages");
  }

  const isActive = !!(defaultOrigin && defaultDestination && defaultDate);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <form onSubmit={handleSubmit}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          {/* Départ */}
          <div className="flex-1 space-y-1">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Départ
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600 pointer-events-none" />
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
          </div>

          {/* Swap button */}
          <button
            type="button"
            onClick={handleSwap}
            title="Inverser départ / arrivée"
            className="flex h-10 w-10 shrink-0 items-center justify-center self-end rounded-full border border-gray-200 bg-white text-gray-500 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 transition-colors mb-0.5"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          {/* Arrivée */}
          <div className="flex-1 space-y-1">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Arrivée
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent-500 pointer-events-none" />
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

          {/* Date */}
          <div className="sm:w-48 space-y-1">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Date
            </label>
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
          </div>

          {/* Submit */}
          <div className="flex gap-2 sm:shrink-0">
            <button
              type="submit"
              className="flex h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-semibold text-white hover:bg-brand-800 transition-colors sm:flex-none"
            >
              <Search className="h-4 w-4" />
              Rechercher
            </button>
            {isActive && (
              <button
                type="button"
                onClick={handleReset}
                title="Effacer la recherche"
                className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
