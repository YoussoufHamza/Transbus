import type { Metadata } from "next";
import { RouteForm } from "@/components/admin/RouteForm";

export const metadata: Metadata = { title: "Nouveau trajet" };

export default function NouveauTrajetPage() {
  return <RouteForm />;
}
