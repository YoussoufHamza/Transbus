import { notFound } from "next/navigation";
import { BusForm } from "@/components/admin/BusForm";
import { getBusById } from "@/actions/bus.actions";

export const metadata = { title: "Modifier le bus | Admin" };

interface Props {
  params: { id: string };
}

export default async function ModifierBusPage({ params }: Props) {
  const result = await getBusById(params.id);
  if (!result.success || !result.data) notFound();

  return (
    <div className="section-padding">
      <BusForm bus={result.data} />
    </div>
  );
}
