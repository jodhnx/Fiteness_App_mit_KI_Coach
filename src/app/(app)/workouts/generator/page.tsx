import { redirect } from "next/navigation";

export default function PlanGeneratorRedirectPage() {
  redirect("/workouts/discover?tab=ai");
}
