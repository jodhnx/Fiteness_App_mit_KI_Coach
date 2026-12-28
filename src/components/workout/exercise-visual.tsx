"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { getExerciseImages } from "@/lib/exercise-images";

type ExerciseVisualProps = {
  name: string;
  muscleGroup: string;
  imageUrl?: string | null;
  equipment?: string | null;
  slug?: string | null;
  className?: string;
  compact?: boolean;
  variant?: "thumb" | "hero" | "detail";
};

export function ExerciseVisual({
  name,
  muscleGroup,
  imageUrl,
  equipment,
  slug,
  className,
  compact,
  variant,
}: ExerciseVisualProps) {
  const images = getExerciseImages({ slug, name });
  const mode = variant ?? (compact ? "thumb" : "hero");
  const [phase, setPhase] = useState<"start" | "end">("start");
  const [failed, setFailed] = useState(false);

  const src = useMemo(() => {
    if (failed) return images?.thumb ?? null;
    if (mode === "detail") return phase === "end" ? images?.end ?? images?.thumb : images?.start ?? images?.thumb;
    return images?.thumb ?? (imageUrl?.startsWith("/exercises/images/") ? imageUrl : null);
  }, [failed, images, imageUrl, mode, phase]);

  if (mode === "thumb") {
    return (
      <span
        className={cn(
          "relative inline-flex h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-[#f4f6f8] dark:border-white/10 dark:bg-zinc-800",
          className
        )}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            width={64}
            height={64}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-0.5"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
            {muscleGroup.slice(0, 3)}
          </span>
        )}
      </span>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-[#f4f6f8] dark:border-white/10 dark:bg-zinc-900">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={`${name} – ${phase === "start" ? "Startposition" : "Endposition"}`}
            loading="lazy"
            decoding="async"
            className="mx-auto h-56 w-full object-contain p-3"
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="flex h-56 items-center justify-center text-sm text-zinc-500">{name}</div>
        )}
      </div>
      {mode === "detail" && images?.start && images?.end ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className={cn(
              "h-11 rounded-xl text-sm font-semibold",
              phase === "start"
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            )}
            onClick={() => setPhase("start")}
          >
            Start
          </button>
          <button
            type="button"
            className={cn(
              "h-11 rounded-xl text-sm font-semibold",
              phase === "end"
                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            )}
            onClick={() => setPhase("end")}
          >
            Ende
          </button>
        </div>
      ) : null}
      {equipment ? <p className="sr-only">{equipment}</p> : null}
    </div>
  );
}
