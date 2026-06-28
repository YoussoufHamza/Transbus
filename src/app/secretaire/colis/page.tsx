import { requireRole } from "@/lib/auth-helpers";
import { getMyColis } from "@/actions/secretaire.actions";
import { formatPrice, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { COLIS_STATUS_LABELS } from "@/lib/constants";
import Link from "next/link";
import { Plus, Package } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Colis | Secrétariat" };

export default async function SecretaireColisPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  await requireRole("SECRETAIRE");
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10));
  const result = await getMyColis(page, 20);
  if (!result.success) return <p className="text-red-500">{result.error}</p>;

  const { items, total, perPage } = result.data;
  const totalPages = Math.ceil(total / perPage);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Mes colis</h1>
          <p className="text-sm text-gray-500">{total} colis enregistré(s)</p>
        </div>
        <Link href="/secretaire/colis/nouveau" className="btn-primary text-sm px-4 py-2">
          <Plus className="h-4 w-4" />
          Nouveau colis
        </Link>
      </div>

      <div className="card overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50">
              <tr>
                {["Code", "Expéditeur → Destinataire", "Trajet", "Poids", "Prix", "Départ", "Statut"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map((c) => {
                const s = COLIS_STATUS_LABELS[c.status];
                return (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-xs font-bold text-gray-600">{c.codeTracking}</td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-gray-900">{c.expediteurNom}</p>
                      <p className="text-xs text-gray-500">→ {c.destinataireNom}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-700 text-xs">
                      {c.trip.route.origin} → {c.trip.route.destination}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {c.poids ? `${c.poids} kg` : "—"}
                    </td>
                    <td className="px-5 py-3 font-semibold text-gray-900">{formatPrice(c.prix)}</td>
                    <td className="px-5 py-3 whitespace-nowrap text-xs text-gray-500">
                      {formatDate(c.trip.departureTime)}
                    </td>
                    <td className="px-5 py-3">
                      <Badge color={s?.color as never ?? "gray"}>{s?.label ?? c.status}</Badge>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center text-sm text-gray-400">
                    <Package className="h-8 w-8 mx-auto mb-2 text-gray-200" />
                    Aucun colis enregistré.{" "}
                    <Link href="/secretaire/colis/nouveau" className="text-amber-600 underline">
                      Enregistrer un colis
                    </Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile */}
        <div className="divide-y divide-gray-100 md:hidden">
          {items.map((c) => {
            const s = COLIS_STATUS_LABELS[c.status];
            return (
              <div key={c.id} className="p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-gray-500">{c.codeTracking}</p>
                    <p className="font-semibold text-gray-900">{c.expediteurNom} → {c.destinataireNom}</p>
                    <p className="text-xs text-gray-500">{c.trip.route.origin} → {c.trip.route.destination}</p>
                  </div>
                  <Badge color={s?.color as never ?? "gray"}>{s?.label ?? c.status}</Badge>
                </div>
                <p className="text-xs text-gray-500">{formatPrice(c.prix)}{c.poids ? ` · ${c.poids} kg` : ""}</p>
              </div>
            );
          })}
          {items.length === 0 && (
            <p className="p-6 text-center text-sm text-gray-400">Aucun colis enregistré.</p>
          )}
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Page {page} sur {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={`?page=${page - 1}`} className="rounded-full border border-gray-200 px-4 py-1.5 font-semibold hover:bg-gray-50">
                ← Précédent
              </Link>
            )}
            {page < totalPages && (
              <Link href={`?page=${page + 1}`} className="rounded-full bg-amber-600 px-4 py-1.5 font-semibold text-white hover:bg-amber-700">
                Suivant →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
