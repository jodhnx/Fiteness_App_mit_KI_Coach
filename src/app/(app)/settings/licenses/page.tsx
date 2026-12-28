import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function LicensesPage() {
  return (
    <div className="mx-auto max-w-lg space-y-4 pb-24">
      <Link
        href="/settings?view=about"
        className="inline-flex h-11 items-center gap-1 text-sm text-zinc-600 dark:text-zinc-300"
      >
        <ChevronLeft className="h-4 w-4" />
        Über NEXFORM
      </Link>
      <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Lizenzen</h1>
      <section className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-white/10 dark:bg-zinc-900">
        <h2 className="font-semibold">Workout Guide</h2>
        <p>
          Übungsillustrationen von Bryl Lim, Workout Guide. Code MIT. Grafiken CC BY-SA 4.0.
          Quelle: https://github.com/bryllim/workout-guide
        </p>
      </section>
      <section className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-white/10 dark:bg-zinc-900">
        <h2 className="font-semibold">Everkinetic</h2>
        <p>
          Ein Teil der ersten Bewegungspositionen basiert auf Everkinetic-Grafiken, CC BY-SA 4.0.
          Änderungen: Rasterung auf 512 × 512 und monochrome Darstellung.
          Quelle: https://github.com/everkinetic/data
        </p>
      </section>
      <section className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-white/10 dark:bg-zinc-900">
        <h2 className="font-semibold">React Body Highlighter</h2>
        <p>
          Anatomische Muskelkarte von GV79, MIT-Lizenz.
          Quelle: https://github.com/GV79/react-body-highlighter
        </p>
      </section>
    </div>
  );
}
