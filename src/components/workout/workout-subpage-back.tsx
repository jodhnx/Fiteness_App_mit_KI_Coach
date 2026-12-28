"use client";

import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useLocaleUnits } from "@/components/providers/locale-units-provider";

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
  if (pathname.startsWith("/workouts/catalog/")) return "/workouts/discover?tab=templates";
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
  const { t } = useLocaleUnits();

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
    <button
      type="button"
      onClick={goBack}
      aria-label={t("common.back")}
      className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-zinc-700 active:opacity-70 dark:text-zinc-200"
    >
      <ArrowLeft className="h-[17px] w-[17px]" />
      {t("common.back")}
    </button>
  );
}
