"use client";

import { useEffect } from "react";

export default function AppSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
      <p className="text-lg font-semibold text-zinc-900 dark:text-white">Bereich konnte nicht geladen werden</p>
      <p className="text-sm text-zinc-500 leading-relaxed dark:text-zinc-400">
        Navigation und andere Menüs bleiben nutzbar. Bitte erneut versuchen.
      </p>
      <button
        type="button"
        className="w-full h-12 rounded-2xl bg-accent text-white font-semibold"
        onClick={reset}
      >
        Erneut versuchen
      </button>
      <button
        type="button"
        className="w-full h-11 rounded-2xl border border-zinc-200 text-zinc-700 dark:border-zinc-700 dark:text-zinc-200"
        onClick={() => {
          window.location.href = "/home";
        }}
      >
        Zur Startseite
      </button>
    </div>
  );
}
