import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { RouteForm } from "@/components/admin/RouteForm";

export const metadata: Metadata = { title: "Modifier le trajet" };

interface Props {
  params: { id: string };
}

export default async function ModifierTrajetPage({ params }: Props) {
  const route = await db.route.findUnique({ where: { id: params.id } });

  if (!route) notFound();

  return <RouteForm route={route} />;
}
