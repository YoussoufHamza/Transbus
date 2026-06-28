import { notFound } from "next/navigation";
import { DriverForm } from "@/components/admin/DriverForm";
import { getDriverById } from "@/actions/driver.actions";

export const metadata = { title: "Modifier le chauffeur | Admin" };

interface Props {
  params: { id: string };
}

export default async function ModifierChauffeurPage({ params }: Props) {
  const result = await getDriverById(params.id);
  if (!result.success || !result.data) notFound();

  return (
    <div className="section-padding">
      <DriverForm driver={result.data} />
    </div>
  );
}
