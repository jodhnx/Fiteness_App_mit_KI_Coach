import fs from "node:fs";
import path from "node:path";

const manifest = JSON.parse(
  fs.readFileSync("node_modules/@bryllim/workout-guide/manifest.json", "utf8")
);
const namesDe = JSON.parse(fs.readFileSync("src/data/workout-guide-names-de.json", "utf8"));
const legacy = JSON.parse(fs.readFileSync("src/data/exercise-legacy-slugs.json", "utf8"));

const MUSCLE_GROUP = {
  Chest: "CHEST",
  Back: "BACK",
  Lats: "BACK",
  "Upper Back": "BACK",
  "Lower Back": "BACK",
  "Posterior Chain": "BACK",
  Shoulders: "SHOULDERS",
  "Rear Delts": "SHOULDERS",
  Biceps: "BICEPS",
  Triceps: "TRICEPS",
  Forearms: "FOREARMS",
  Core: "ABS",
  Quads: "LEGS",
  Hamstrings: "LEGS",
  Glutes: "LEGS",
  Adductors: "LEGS",
  Hips: "LEGS",
  Legs: "LEGS",
  Calves: "CALVES",
  Mobility: "CARDIO",
};

const MUSCLE_DE = {
  Chest: "Brust",
  Back: "Rücken",
  Lats: "Latissimus",
  "Upper Back": "Oberer Rücken",
  "Lower Back": "Unterer Rücken",
  "Posterior Chain": "Hintere Kette",
  Shoulders: "Schultern",
  "Rear Delts": "Hintere Schulter",
  Biceps: "Bizeps",
  Triceps: "Trizeps",
  Forearms: "Unterarme",
  Core: "Bauch",
  Quads: "Quadrizeps",
  Hamstrings: "Beinbeuger",
  Glutes: "Gesäß",
  Adductors: "Adduktoren",
  Hips: "Hüfte",
  Legs: "Beine",
  Calves: "Waden",
  Mobility: "Mobilität",
  Cardio: "Ausdauer",
  Grip: "Griffkraft",
  Groin: "Leiste",
};

const EQUIPMENT = {
  Barbell: "BARBELL",
  Dumbbell: "DUMBBELL",
  Cable: "CABLE",
  Machine: "MACHINE",
  Bodyweight: "BODYWEIGHT",
  Kettlebell: "KETTLEBELL",
  "Resistance Band": "BAND",
  Bench: "OTHER",
  Box: "OTHER",
  Cardio: "OTHER",
  Chair: "OTHER",
  Doorway: "OTHER",
  Plate: "OTHER",
  "Pull-up Bar": "BODYWEIGHT",
  "Stability Ball": "OTHER",
  Towel: "OTHER",
  Wall: "BODYWEIGHT",
};

const EQUIPMENT_DE = {
  Barbell: "Langhantel",
  Dumbbell: "Kurzhantel",
  Cable: "Kabelzug",
  Machine: "Maschine",
  Bodyweight: "Körpergewicht",
  Kettlebell: "Kettlebell",
  "Resistance Band": "Widerstandsband",
  Bench: "Bank",
  Box: "Box",
  Cardio: "Cardio-Gerät",
  Chair: "Stuhl",
  Doorway: "Türrahmen",
  Plate: "Gewichtsscheibe",
  "Pull-up Bar": "Klimmzugstange",
  "Stability Ball": "Gymnastikball",
  Towel: "Handtuch",
  Wall: "Wand",
};

const ADVANCED = new Set([
  "pistol-squat",
  "shrimp-squat",
  "handstand-push-up",
  "wall-handstand-push-up",
  "dragon-flag",
  "nordic-hamstring-curl",
  "l-sit-pull-up",
  "commando-pull-up",
  "archer-push-up",
  "typewriter-push-up",
  "copenhagen-plank",
  "hip-airplane",
]);

const BEGINNER = new Set([
  "wall-push-up",
  "knee-push-up",
  "incline-push-up",
  "assisted-pull-up",
  "assisted-chin-up",
  "assisted-dip",
  "assisted-pistol-squat",
  "bodyweight-squat",
  "glute-bridge",
  "plank",
  "dead-bug",
  "bird-dog",
  "walking",
  "cat-cow-stretch",
  "childs-pose",
]);

function difficultyFor(ex) {
  if (ex.isStretch || BEGINNER.has(ex.slug)) return "BEGINNER";
  if (ADVANCED.has(ex.slug) || ex.slug.includes("weighted-") || ex.slug.includes("pistol")) {
    return "ADVANCED";
  }
  if (ex.exerciseType === "duration" || ex.exerciseType === "distance_duration") return "BEGINNER";
  return "INTERMEDIATE";
}

function locationsFor(equipment) {
  if (["Barbell", "Machine", "Cable", "Cardio"].includes(equipment)) return ["GYM"];
  if (["Dumbbell", "Kettlebell", "Plate", "Bench", "Box"].includes(equipment)) return ["GYM", "HOME"];
  return ["HOME", "GYM"];
}

function aliasesFor(ex, nameDe) {
  const aliases = new Set([ex.name, nameDe, ex.slug.replace(/-/g, " ")]);
  for (const [oldSlug, next] of Object.entries(legacy)) {
    if (next === ex.slug) aliases.add(oldSlug.replace(/-/g, " "));
  }
  return [...aliases];
}

function instructionsFor(ex, nameDe) {
  const muscle = MUSCLE_DE[ex.primaryMuscle] ?? ex.primaryMuscle;
  const gear = EQUIPMENT_DE[ex.equipment] ?? ex.equipment;
  if (ex.isStretch) {
    return [
      `Nimm eine stabile Ausgangsposition für ${nameDe} ein.`,
      `Dehne ${muscle} langsam und kontrolliert, ohne in den Schmerz zu gehen.`,
      "Halte die Position ruhig und atme gleichmäßig.",
      "Löse die Dehnung langsam und wiederhole sie auf der anderen Seite, falls nötig.",
    ];
  }
  if (ex.exerciseType === "duration" || ex.exerciseType === "distance_duration") {
    return [
      `Starte ${nameDe} in einem ruhigen Tempo.`,
      `Halte Haltung und Atmung stabil, während ${muscle} arbeitet.`,
      "Steigere die Intensität nur so weit, dass die Technik sauber bleibt.",
      "Beende die Einheit kontrolliert und atme ruhig aus.",
    ];
  }
  return [
    `Stelle ${gear} bereit und nimm die Startposition für ${nameDe} ein.`,
    `Spanne den Rumpf an und bewege das Gewicht kontrolliert, sodass ${muscle} die Hauptarbeit leistet.`,
    "Führe die Bewegung über den vollen, schmerzfreien Bewegungsumfang aus.",
    "Kehre kontrolliert in die Startposition zurück und wiederhole die Wiederholungen ohne Schwung.",
  ];
}

function mistakesFor(ex) {
  if (ex.isStretch) {
    return ["Zu stark in die Dehnung federn", "Luft anhalten", "Schmerz statt leichter Zugspannung"];
  }
  return [
    "Schwung statt kontrollierter Muskelarbeit",
    "Unvollständiger Bewegungsumfang",
    "Rundrücken oder instabile Gelenkstellung",
  ];
}

function safetyFor(ex) {
  if (ex.isStretch) return ["Nur bis zu einer angenehmen Dehnung gehen.", "Bei stechendem Schmerz sofort abbrechen."];
  return [
    "Wärm dich vor schweren Sätzen auf.",
    "Halte die Wirbelsäule stabil und die Gelenke in einer natürlichen Bahn.",
    "Wähle ein Gewicht, mit dem die letzte Wiederholung technisch sauber bleibt.",
  ];
}

const missing = [];
const catalog = manifest.map((ex) => {
  const nameDe = namesDe[ex.slug];
  if (!nameDe) missing.push(ex.slug);
  const muscleGroup = MUSCLE_GROUP[ex.primaryMuscle] ?? "LEGS";
  const primaryMuscles = [MUSCLE_DE[ex.primaryMuscle] ?? ex.primaryMuscle];
  const secondaryMuscles = (ex.secondaryMuscles ?? []).map((m) => MUSCLE_DE[m] ?? m);
  const frames = [1, 2, 3].map((index) => `/exercises/workout-guide/${ex.slug}/frame-${index}.png`);
  const aliases = aliasesFor(ex, nameDe ?? ex.name);
  return {
    externalId: ex.id,
    slug: ex.slug,
    name: nameDe ?? ex.name,
    nameEn: ex.name,
    aliases,
    muscleGroup,
    difficulty: difficultyFor(ex),
    equipment: EQUIPMENT[ex.equipment] ?? "OTHER",
    equipmentLabel: EQUIPMENT_DE[ex.equipment] ?? ex.equipment,
    primaryMuscle: ex.primaryMuscle,
    secondaryMusclesSource: ex.secondaryMuscles ?? [],
    primaryMuscles,
    secondaryMuscles,
    isCompound: (ex.secondaryMuscles ?? []).length > 0 && !ex.isStretch,
    isStretch: Boolean(ex.isStretch),
    exerciseType: ex.exerciseType,
    trainingLocations: locationsFor(ex.equipment),
    description: `${nameDe ?? ex.name} trainiert vor allem ${primaryMuscles[0]}${
      secondaryMuscles.length ? ` und unterstützt ${secondaryMuscles.join(", ")}` : ""
    }.`,
    instructions: instructionsFor(ex, nameDe ?? ex.name),
    commonMistakes: mistakesFor(ex),
    safetyTips: safetyFor(ex),
    frames,
    thumb: frames[1],
    searchText: [nameDe, ex.name, ex.slug, ...aliases, ...primaryMuscles, ...secondaryMuscles]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  };
});

if (missing.length) {
  console.error("Missing German names:", missing.join(", "));
  process.exit(1);
}

const outDir = "src/data";
fs.writeFileSync(path.join(outDir, "workout-guide-catalog.json"), JSON.stringify(catalog, null, 2));
console.log(`catalog=${catalog.length}`);
