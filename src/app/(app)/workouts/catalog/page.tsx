import { redirect } from "next/navigation";

export default function PlanCatalogRedirectPage() {
  redirect("/workouts/discover?tab=templates");
}
