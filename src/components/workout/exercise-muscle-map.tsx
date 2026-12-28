"use client";

import { MuscleMap } from "@/components/workout/muscle-map";

type Props = {
  muscleGroup: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
};

export function ExerciseMuscleMap({ muscleGroup, primaryMuscles = [], secondaryMuscles = [] }: Props) {
  return (
    <MuscleMap
      muscleGroup={muscleGroup}
      primaryMuscles={primaryMuscles}
      secondaryMuscles={secondaryMuscles}
    />
  );
}
