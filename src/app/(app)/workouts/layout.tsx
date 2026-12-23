import type { Metadata } from "next";
import { workoutsMetadata } from "@/lib/page-metadata";
import { WorkoutSubpageBack } from "@/components/workout/workout-subpage-back";

export const metadata: Metadata = workoutsMetadata;

export default function WorkoutsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-0.5">
      <WorkoutSubpageBack />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
