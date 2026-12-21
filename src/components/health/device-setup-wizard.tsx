"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

type WatchChoice =
  | "amazfit-iphone"
  | "apple-watch"
  | "pixel-watch"
  | "galaxy-watch"
  | "amazfit-android";

const CHOICES: { id: WatchChoice; title: string; path: string }[] = [
  {
    id: "amazfit-iphone",
    title: "Amazfit am iPhone",
    path: "Zepp → Apple Health → Health Auto Export → NEXFORM",
  },
  {
    id: "apple-watch",
    title: "Apple Watch",
    path: "Apple Health → Health Auto Export → NEXFORM",
  },
  {
    id: "pixel-watch",
    title: "Google Pixel Watch",
    path: "Google-Konto → Google Health API, eigene Anbieterfreigabe",
  },
  {
    id: "galaxy-watch",
    title: "Samsung Galaxy Watch",
    path: "Samsung Health → Health Connect. Der Browser liest das nicht.",
  },
  {
    id: "amazfit-android",
    title: "Amazfit am Android-Telefon",
    path: "Nur wenn die konkrete Zepp-Version den Export belegt.",
  },
];

function stepsFor(choice: WatchChoice): string[] {
  if (choice === "amazfit-iphone" || choice === "apple-watch") {
    return [
      "Uhr mit dem iPhone koppeln und in der Hersteller-App die Apple-Health-Freigabe prüfen.",
      "In Apple Health die Kategorien erlauben, die NEXFORM später importieren darf.",
      "Health Auto Export installieren. Automatische Exporte können kostenpflichtig sein.",
      "Unten die Health-Auto-Export-Verbindung vorbereiten, Kategorien speichern und das Token einmal kopieren.",
      "In Health Auto Export eine REST-Automation anlegen: HTTPS-URL, Header Authorization: Bearer TOKEN, JSON Version 2.",
      "Ersten Export am iPhone starten. NEXFORM lädt danach nur den Status. Verbunden gilt erst nach gespeichertem Import.",
    ];
  }
  if (choice === "pixel-watch") {
    return [
      "Pixel Watch mit einem privaten Google-Konto nutzen. Workspace-Konten sind für die Google Health API nicht unterstützt.",
      "Die Google Health API braucht einen eigenen OAuth-Client, Restricted Scopes und eine Anbieterprüfung. Das ist nicht der NEXFORM-Login.",
      "Solange Client, Tokenablage und Freigabe fehlen, bleibt die Verbindung aus. Es gibt keinen Verbinden-Button.",
    ];
  }
  if (choice === "galaxy-watch") {
    return [
      "Galaxy Watch mit Samsung Health koppeln und Health Connect ab Samsung Health 6.22.5 verknüpfen.",
      "Health Connect ist eine Android-Schnittstelle. Diese Web-App kann sie nicht aus dem Browser lesen.",
      "Ein manueller Dateiimport bleibt aus, solange kein dokumentiertes Exportformat belegt ist. Beliebiges JSON wird nicht angenommen.",
    ];
  }
  return [
    "Für Amazfit am Android-Telefon ist kein Exportweg belegt.",
    "NEXFORM bietet deshalb keinen Verbindungsschritt an, bis die konkrete Zepp-Version und der Export nachgewiesen sind.",
  ];
}

export function DeviceSetupWizard() {
  const [choice, setChoice] = useState<WatchChoice>("amazfit-iphone");
  const [step, setStep] = useState(0);
  const steps = useMemo(() => stepsFor(choice), [choice]);
  const current = steps[Math.min(step, steps.length - 1)] ?? "";

  return (
    <section className="card-premium space-y-3 p-4">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Gerät hinzufügen</h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          Die Auswahl allein verbindet keine Uhr. Verbunden gilt erst nach einem authentifizierten,
          gespeicherten Import.
        </p>
      </div>
      <div className="grid gap-2">
        {CHOICES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setChoice(item.id);
              setStep(0);
            }}
            className={`rounded-xl border px-3 py-2 text-left ${
              choice === item.id
                ? "border-accent/40 bg-accent/10"
                : "border-white/10 bg-transparent"
            }`}
          >
            <p className="text-sm font-medium text-zinc-900 dark:text-white">{item.title}</p>
            <p className="text-xs text-zinc-500">{item.path}</p>
          </button>
        ))}
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
        Schritt {Math.min(step, steps.length - 1) + 1} von {steps.length}
      </p>
      <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">{current}</p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={step === 0}
          onClick={() => setStep((value) => Math.max(0, value - 1))}
        >
          Zurück
        </Button>
        <Button
          type="button"
          disabled={step >= steps.length - 1}
          onClick={() => setStep((value) => Math.min(steps.length - 1, value + 1))}
        >
          Weiter
        </Button>
      </div>
    </section>
  );
}
