import type { EquipmentType, ExerciseDifficulty, MuscleGroup } from "@prisma/client";

const MUSCLES: MuscleGroup[] = [
  "CHEST",
  "BACK",
  "SHOULDERS",
  "BICEPS",
  "TRICEPS",
  "LEGS",
  "ABS",
  "FOREARMS",
  "CALVES",
  "CARDIO",
];

const EQUIPMENT: EquipmentType[] = [
  "BARBELL",
  "DUMBBELL",
  "CABLE",
  "MACHINE",
  "BODYWEIGHT",
  "KETTLEBELL",
  "BAND",
  "SMITH_MACHINE",
  "OTHER",
  "NONE",
];

const DIFFICULTY: ExerciseDifficulty[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

export function asMuscleGroup(value: string): MuscleGroup {
  return MUSCLES.includes(value as MuscleGroup) ? (value as MuscleGroup) : "LEGS";
}

export function asEquipment(value: string): EquipmentType {
  return EQUIPMENT.includes(value as EquipmentType) ? (value as EquipmentType) : "OTHER";
}

export function asDifficulty(value: string): ExerciseDifficulty {
  return DIFFICULTY.includes(value as ExerciseDifficulty)
    ? (value as ExerciseDifficulty)
    : "INTERMEDIATE";
}
