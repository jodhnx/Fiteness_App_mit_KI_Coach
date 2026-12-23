"use client";

import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

function fallbackHref(pathname: string): string {
  if (pathname.startsWith("/workouts/plans/") && pathname.includes("/days/")) {
    const planId = pathname.split("/")[3];
    return planId ? `/workouts/plans/${planId}/days` : "/workouts/my-plans";
  }
  if (pathname.startsWith("/workouts/plans/") && pathname.endsWith("/days")) {
    return "/workouts/my-plans";
  }
  if (pathname.startsWith("/workouts/plans/")) return "/workouts/my-plans";
  if (pathname.startsWith("/workouts/exercises/") && pathname !== "/workouts/exercises/pick") {
    return "/workouts/exercises";
  }
  if (pathname.startsWith("/workouts/cardio/")) return "/workouts/cardio";
  if (pathname.startsWith("/workouts/catalog/")) return "/workouts/catalog";
  if (pathname.startsWith("/workouts/summary/")) return "/workouts/history";
  if (pathname.startsWith("/workouts/journey/") && pathname.endsWith("/edit")) {
    return "/workouts/journey";
  }
  if (pathname.startsWith("/workouts/live/")) return "/workouts";
  return "/workouts";
}

export function WorkoutSubpageBack() {
  const pathname = usePathname();
  const router = useRouter();

  if (
    !pathname ||
    pathname === "/workouts" ||
    pathname.startsWith("/workouts/live/") ||
    pathname === "/workouts/exercises/pick"
  ) {
    return null;
  }

  function goBack() {
    const fallback = fallbackHref(pathname);
    try {
      const referrer = document.referrer;
      if (referrer) {
        const url = new URL(referrer);
        if (url.origin === window.location.origin && window.history.length > 1) {
          router.back();
          return;
        }
      }
    } catch {
      /* use fallback */
    }
    router.push(fallback);
  }

  return (
    <div className="sticky top-0 z-20 -mx-1 mb-2 flex justify-end pt-[max(0.15rem,env(safe-area-inset-top))]">
      <button
        type="button"
        onClick={goBack}
        aria-label="Zurück"
        className="flex h-11 w-11 items-center justify-center rounded-2xl border border-zinc-200 bg-white text-zinc-800 shadow-sm active:scale-95 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
    </div>
  );
}
