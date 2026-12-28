"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play } from "lucide-react";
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

const PING_PONG = [0, 1, 2, 1] as const;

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
  const frames = useMemo(
    () => (images?.frames?.length ? images.frames : images ? [images.start, images.end] : []),
    [images]
  );
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(mode === "detail");
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (mode !== "detail" || !playing || reducedMotion || frames.length < 2) return;
    let step = 0;
    const id = window.setInterval(() => {
      step = (step + 1) % PING_PONG.length;
      setFrame(PING_PONG[step] ?? 0);
    }, 700);
    return () => window.clearInterval(id);
  }, [frames.length, mode, playing, reducedMotion]);

  const src = useMemo(() => {
    if (failed) return null;
    if (mode === "detail" && frames[frame]) return frames[frame];
    return images?.thumb ?? (imageUrl?.startsWith("/exercises/") ? imageUrl : null);
  }, [failed, frame, frames, imageUrl, images, mode]);

  if (mode === "thumb") {
    return (
      <span
        className={cn(
          compact
            ? "relative inline-flex h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-[#e8eef3] dark:bg-zinc-800"
            : "relative inline-flex h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-[#e8eef3] dark:bg-zinc-800",
          className
        )}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            width={compact ? 40 : 64}
            height={compact ? 40 : 64}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-1 invert dark:invert-0"
            onError={(event) => {
              const img = event.currentTarget;
              if (img.src.includes("frame-2.png")) {
                img.src = img.src.replace("frame-2.png", "frame-1.png");
                return;
              }
              setFailed(true);
            }}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center px-1 text-center text-[10px] font-semibold text-zinc-500">
            {name.slice(0, 12)}
          </span>
        )}
      </span>
    );
  }

  const sizeClass = mode === "detail" ? "h-[300px]" : "h-56";

  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-[#e8eef3] dark:border-white/10 dark:bg-zinc-900">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={`${name} – Position ${frame + 1}`}
            loading="lazy"
            decoding="async"
            className={cn("mx-auto w-full object-contain p-3 invert dark:invert-0", sizeClass)}
            onError={(event) => {
              const img = event.currentTarget;
              if (img.src.includes("frame-2.png")) {
                img.src = img.src.replace("frame-2.png", "frame-1.png");
                return;
              }
              setFailed(true);
            }}
          />
        ) : (
          <div className={cn("flex items-center justify-center text-sm text-zinc-500", sizeClass)}>{name}</div>
        )}
      </div>
      {mode === "detail" && frames.length >= 2 ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
            onClick={() => setPlaying((v) => !v)}
            aria-label={playing ? "Animation pausieren" : "Animation abspielen"}
          >
            {playing && !reducedMotion ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          {frames.map((_, index) => (
            <button
              key={index}
              type="button"
              className={cn(
                "h-11 min-w-11 rounded-xl px-3 text-sm font-semibold",
                frame === index
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              )}
              onClick={() => {
                setPlaying(false);
                setFrame(index);
              }}
            >
              {index + 1}
            </button>
          ))}
        </div>
      ) : null}
      {equipment ? <p className="sr-only">{equipment}</p> : null}
      <span className="sr-only">{muscleGroup}</span>
    </div>
  );
}

export { ExerciseVisual as ExerciseThumbnail };
