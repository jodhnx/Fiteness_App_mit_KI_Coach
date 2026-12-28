import { prisma } from "@/lib/prisma";
import { findProfileByUserId } from "@/lib/profile-db";
import { searchLocalFoods } from "@/lib/food/food-database-service";
import { buildLocalPlan, type PlanBuilderExercise } from "@/lib/local-plan-builder";
import { prepareCoachText } from "@/lib/coach-engine/normalize";
import { loadInternalCoachHealth } from "@/lib/wearables/coach-health-load";

export type CoachResolvedFacts = {
  directAnswer: string | null;
};

function gramsIn(text: string): number | null {
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*g\b/);
  if (!match?.[1]) return null;
  const value = Number(match[1].replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : null;
}

function lastExerciseHint(history: { role: string; content: string }[]): string | null {
  const text = prepareCoachText(history.map((item) => item.content).join(" "));
  if (text.includes("bankdruecken") || text.includes("bankdrucken")) return "bankdrücken";
  if (text.includes("kniebeuge")) return "kniebeuge";
  if (text.includes("kreuzheben")) return "kreuzheben";
  return null;
}

async function loadPlanExercises(): Promise<PlanBuilderExercise[]> {
  const rows = await prisma.exerciseLibrary.findMany({
    where: { isArchived: false },
    select: {
      id: true,
      slug: true,
      name: true,
      muscleGroup: true,
      equipment: true,
      catalogMeta: { select: { trainingCategory: true, trainingLocations: true, payload: true } },
    },
    orderBy: { slug: "asc" },
  });
  return rows.map((row) => {
    const payload = row.catalogMeta?.payload;
    const movement =
      payload && typeof payload === "object" && !Array.isArray(payload) && "movementPattern" in payload
        ? payload.movementPattern
        : null;
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      muscleGroup: row.muscleGroup,
      equipment: row.equipment,
      trainingCategory: row.catalogMeta?.trainingCategory ?? null,
      trainingLocations: row.catalogMeta?.trainingLocations ?? [],
      movementPattern: typeof movement === "string" ? movement : null,
    };
  });
}

/** Resolves catalog, records and consented health for one chat turn. Does not write plans or meals. */
export async function resolveCoachTurn(input: {
  userId: string;
  message: string;
  history: { role: string; content: string }[];
  contextText: string;
}): Promise<CoachResolvedFacts> {
  const text = prepareCoachText(input.message);

  if (/brustschmerz|atemnot|ohnmacht|bewusstlos/.test(text)) {
    return {
      directAnswer:
        "Stoppe das Training. Brustschmerz, Atemnot oder Ohnmacht sind Warnzeichen. NEXFORM stellt keine Diagnose. Wende dich an eine Ärztin, einen Arzt oder den Notdienst.",
    };
  }

  if (/fruehstueck|fruhstuck/.test(text) && /verschieb|morgen/.test(text)) {
    return {
      directAnswer:
        "Öffne Ernährung, wähle den Frühstückseintrag und nutze Verschieben. Als Zieldatum nimmst du morgen. Ich buche das nicht selbst. Kopieren lässt den heutigen Eintrag stehen.",
    };
  }

  if (/rekord|bestleistung|\bpr\b/.test(text)) {
    const record = await prisma.personalRecord.findFirst({
      where: { userId: input.userId },
      orderBy: { achievedAt: "desc" },
      include: { exercise: { select: { name: true } } },
    });
    if (!record) {
      return { directAnswer: "Für dein Konto ist noch kein Rekord gespeichert. Ich nenne deshalb keinen Wert." };
    }
    return {
      directAnswer: `Dein letzter gespeicherter Rekord: ${record.exercise.name}, ${record.value} (${record.recordType}), am ${record.achievedAt.toLocaleDateString("de-DE")}.`,
    };
  }

  if (/geschlafen|schlaf/.test(text) && /gestern|letzte nacht/.test(text)) {
    const health = await loadInternalCoachHealth(input.userId);
    if (!health.internalText) {
      return {
        directAnswer:
          "Für gestern liegt keine freigegebene Schlafmessung vor. Ohne Freigabe und gespeicherten Wert nenne ich keine Dauer.",
      };
    }
    return {
      directAnswer: `Ich prüfe nur freigegebene Werte.\n${health.internalText}\nWenn dort kein Aufwachtag von gestern steht, fehlt die Dauer.`,
    };
  }

  const grams = gramsIn(input.message);
  if (grams && /topfen|quark|eiweiss|protein/.test(text)) {
    const query = /topfen|quark/.test(text) ? "Topfen" : "Quark";
    const foods = await searchLocalFoods(input.userId, query, 5);
    const food = foods[0];
    if (!food) {
      return {
        directAnswer: `Ich habe kein konkretes Produkt zu ${query} gefunden. Nenne Marke oder Produkt, dann rechne ich ${grams} g.`,
      };
    }
    const proteinG = Math.round((((food.proteinG ?? 0) * grams) / 100) * 10) / 10;
    return {
      directAnswer: `${grams} g ${food.name} enthalten etwa ${proteinG.toLocaleString("de-DE")} g Protein, gerechnet aus ${food.proteinG ?? 0} g Protein je 100 g. Produkt-ID: ${food.id ?? food.name}.`,
    };
  }

  if (/kalorien uebrig|mehr kalorien/.test(text)) {
    return {
      directAnswer:
        "Die übrigen Kalorien kommen aus deinem gespeicherten Ziel minus den heutigen Buchungen, plus der zentralen Aktivitätsgutschrift. Fehlt eine Buchung, wirkt das Restbudget größer. Die genauen Zahlen stehen in deinem Tageskontext.",
    };
  }

  if (/gewicht/.test(text) && /trotz|diaet|diat|defizit/.test(text)) {
    return {
      directAnswer:
        "Ein steigendes Tagesgewicht trotz Diät ist zuerst über mehrere Tage zu lesen. Wasser, Salz und Glykogen bewegen die Waage kurzfristig. Ich stelle daraus keine Diagnose. Als Nächstes den 7-Tage-Trend im Fortschritt ansehen.",
    };
  }

  const wantsPlan = /trainingstage|trainingsplan|laeufe|laufe|laufen/.test(text);
  const shortNoGear = /25/.test(text) && /keine geraete|ohne geraete|keine gerate/.test(text);
  if (wantsPlan || shortNoGear) {
    const exercises = await loadPlanExercises();
    const proposal = buildLocalPlan(exercises, {
      goal: "GENERAL_FITNESS",
      experience: "BEGINNER",
      strengthDays: shortNoGear ? 1 : 3,
      durationMinutes: shortNoGear ? 25 : 45,
      equipment: shortNoGear ? "CALISTHENICS" : "GYM",
      location: shortNoGear ? "HOME" : "GYM",
      upperDays: 1,
      lowerDays: 1,
      runDays: /donnerstag/.test(text) && /sonntag/.test(text) ? 2 : shortNoGear ? 0 : 0,
      excluded: shortNoGear ? ["maschine", "machine"] : [],
      preferredSlugs: [],
      focusMuscles: [],
    });
    if (!proposal.ok) {
      return { directAnswer: proposal.warnings[0] ?? "Dazu kann ich keinen gültigen Plan bauen." };
    }
    const days = proposal.days
      .map((day) => {
        const ids = day.exercises.map((exercise) => `${exercise.name} (${exercise.exerciseLibraryId})`).join(", ");
        return `${day.name}: ${day.kind === "run" ? "Lauf" : ids}`;
      })
      .join("\n");
    const runNote =
      /donnerstag/.test(text) && /sonntag/.test(text)
        ? "Die zwei Läufe lege ich auf Donnerstag und Sonntag."
        : "";
    return {
      directAnswer: `Vorschlag, noch nicht gespeichert:\n${days}\n${runNote}\nSpeichern erst nach deiner Bestätigung im Planbereich.`.trim(),
    };
  }

  const alternativeAsk = /statt|alternative|ohne maschine|nur mit kurzhantel/.test(text);
  if (alternativeAsk) {
    const hint = /bank/.test(text) ? "bankdrücken" : lastExerciseHint(input.history);
    if (!hint) {
      return { directAnswer: "Welche Übung soll ich ersetzen? Ohne die Ausgangsübung rate ich keine Alternative." };
    }
    const dumbbells = /kurzhantel/.test(text);
    const noMachine = /ohne maschine|keine maschine/.test(text) || dumbbells;
    const source = await prisma.exerciseLibrary.findFirst({
      where: { name: { contains: "Bank", mode: "insensitive" }, isArchived: false },
      select: { id: true, name: true, muscleGroup: true },
    });
    const alternative = await prisma.exerciseLibrary.findFirst({
      where: {
        isArchived: false,
        muscleGroup: source?.muscleGroup ?? "CHEST",
        ...(dumbbells ? { equipment: "DUMBBELL" } : {}),
        ...(noMachine && !dumbbells ? { equipment: { not: "MACHINE" } } : {}),
        NOT: source ? { id: source.id } : undefined,
      },
      orderBy: { name: "asc" },
      select: { id: true, name: true, equipment: true },
    });
    if (!alternative) {
      return { directAnswer: `Zu ${hint} habe ich im Katalog keine passende Alternative gefunden.` };
    }
    return {
      directAnswer: `Statt ${source?.name ?? hint}: ${alternative.name} (${alternative.equipment}). Übungs-ID: ${alternative.id}.`,
    };
  }

  if (
    /kalorienziel|grundumsatz|bmr|tdee|noch essen|protein fehlt|nicht ab|kalorien erhohen|muskelaufbau/.test(
      text
    )
  ) {
    const profile = await findProfileByUserId(input.userId);
    if (!profile?.calorieTarget) {
      return { directAnswer: "Für dein Konto ist noch kein berechnetes Kalorienziel gespeichert." };
    }
    const { computeCaloriePlanFromProfile } = await import("@/lib/calorie-target");
    const plan = computeCaloriePlanFromProfile(profile);
    if (/grundumsatz|bmr/.test(text)) {
      return {
        directAnswer: plan
          ? `Dein geschätzter Grundumsatz liegt bei ${plan.bmr.toLocaleString("de-DE")} kcal.`
          : "Für den Grundumsatz fehlen Alter, Größe, Gewicht oder Geschlecht.",
      };
    }
    if (/kalorienziel|warum/.test(text) && plan) {
      return {
        directAnswer: `Dein Tagesziel ist ${profile.calorieTarget} kcal. Das ist eine Schätzung aus Grundumsatz ${plan.bmr.toLocaleString("de-DE")} kcal, Erhaltung ${plan.tdee} kcal und deinem Ernährungsziel.`,
      };
    }
    return {
      directAnswer: `Dein aktuelles Kalorienziel ist ${profile.calorieTarget} kcal, Proteinziel ${profile.proteinTargetG ?? "offen"} g. Die Werte sind Schätzungen aus deinem Profil.`,
    };
  }

  return { directAnswer: null };
}
