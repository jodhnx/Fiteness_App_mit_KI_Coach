export type BodyMuscle =
  | "trapezius"
  | "upper-back"
  | "lower-back"
  | "chest"
  | "biceps"
  | "triceps"
  | "forearm"
  | "back-deltoids"
  | "front-deltoids"
  | "abs"
  | "obliques"
  | "adductor"
  | "abductors"
  | "hamstring"
  | "quadriceps"
  | "calves"
  | "gluteal"
  | "head"
  | "neck";

export const BODY_MUSCLE_DE: Record<BodyMuscle, string> = {
  trapezius: "Trapezmuskel",
  "upper-back": "Oberer Rücken / Latissimus",
  "lower-back": "Unterer Rücken",
  chest: "Brust",
  biceps: "Bizeps",
  triceps: "Trizeps",
  forearm: "Unterarme",
  "back-deltoids": "Hintere Schulter",
  "front-deltoids": "Vordere Schulter",
  abs: "Bauch",
  obliques: "Seitliche Bauchmuskeln",
  adductor: "Adduktoren",
  abductors: "Abduktoren",
  hamstring: "Beinbeuger",
  quadriceps: "Quadrizeps",
  calves: "Waden",
  gluteal: "Gesäß",
  head: "Kopf",
  neck: "Nacken",
};

const SOURCE_TO_BODY: Record<string, BodyMuscle[]> = {
  Chest: ["chest"],
  Brust: ["chest"],
  CHEST: ["chest"],
  Back: ["upper-back", "lower-back"],
  Rücken: ["upper-back", "lower-back"],
  BACK: ["upper-back", "lower-back"],
  Lats: ["upper-back"],
  Latissimus: ["upper-back"],
  "Upper Back": ["upper-back", "trapezius"],
  "Oberer Rücken": ["upper-back", "trapezius"],
  "Lower Back": ["lower-back"],
  "Unterer Rücken": ["lower-back"],
  "Posterior Chain": ["hamstring", "gluteal", "lower-back"],
  "Hintere Kette": ["hamstring", "gluteal", "lower-back"],
  Shoulders: ["front-deltoids", "back-deltoids"],
  Schultern: ["front-deltoids", "back-deltoids"],
  SHOULDERS: ["front-deltoids", "back-deltoids"],
  Neck: ["neck", "trapezius"],
  Nacken: ["neck", "trapezius"],
  NECK: ["neck", "trapezius"],
  Trapezius: ["trapezius", "neck"],
  Trapez: ["trapezius", "neck"],
  Trapezmuskel: ["trapezius", "neck"],
  "Rear Delts": ["back-deltoids"],
  "Hintere Schulter": ["back-deltoids"],
  Biceps: ["biceps"],
  Bizeps: ["biceps"],
  BICEPS: ["biceps"],
  Triceps: ["triceps"],
  Trizeps: ["triceps"],
  TRICEPS: ["triceps"],
  Forearms: ["forearm"],
  Unterarme: ["forearm"],
  FOREARMS: ["forearm"],
  Grip: ["forearm"],
  Griffkraft: ["forearm"],
  Core: ["abs", "obliques"],
  Bauch: ["abs", "obliques"],
  ABS: ["abs", "obliques"],
  Quads: ["quadriceps"],
  Quadrizeps: ["quadriceps"],
  Hamstrings: ["hamstring"],
  Beinbeuger: ["hamstring"],
  Glutes: ["gluteal"],
  Gesäß: ["gluteal"],
  Adductors: ["adductor"],
  Adduktoren: ["adductor"],
  Groin: ["adductor"],
  Leiste: ["adductor"],
  Hips: ["abductors", "gluteal"],
  Hüfte: ["abductors", "gluteal"],
  Legs: ["quadriceps", "hamstring", "gluteal"],
  Beine: ["quadriceps", "hamstring", "gluteal"],
  LEGS: ["quadriceps", "hamstring", "gluteal"],
  Calves: ["calves"],
  Waden: ["calves"],
  CALVES: ["calves"],
  Cardio: ["quadriceps", "calves"],
  Ausdauer: ["quadriceps", "calves"],
  CARDIO: ["quadriceps", "calves"],
  Mobility: [],
  Mobilität: [],
};

export const FILTER_MUSCLE_TO_GROUP: Record<string, string> = {
  Brust: "CHEST",
  Rücken: "BACK",
  Schultern: "SHOULDERS",
  Bizeps: "BICEPS",
  Trizeps: "TRICEPS",
  Unterarme: "FOREARMS",
  Bauch: "ABS",
  Quadrizeps: "LEGS",
  Beinbeuger: "LEGS",
  Gesäß: "LEGS",
  Waden: "CALVES",
  Ganzkörper: "CARDIO",
};

export function mapMusclesToBody(labels: string[]): BodyMuscle[] {
  const out = new Set<BodyMuscle>();
  for (const label of labels) {
    const mapped = SOURCE_TO_BODY[label] ?? SOURCE_TO_BODY[label.trim()];
    if (!mapped) continue;
    for (const muscle of mapped) out.add(muscle);
  }
  return [...out];
}

export function recoveryColor(percent: number | null): string {
  if (percent == null) return "#94A3B8";
  if (percent >= 85) return "#22C55E";
  if (percent >= 65) return "#EAB308";
  if (percent >= 40) return "#FB923C";
  return "#EF4444";
}
