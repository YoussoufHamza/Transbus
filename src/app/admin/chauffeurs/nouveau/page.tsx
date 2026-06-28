import { DriverForm } from "@/components/admin/DriverForm";

export const metadata = { title: "Nouveau chauffeur | Admin" };

export default function NouveauChauffeurPage() {
  return (
    <div className="section-padding">
      <DriverForm />
    </div>
  );
}
