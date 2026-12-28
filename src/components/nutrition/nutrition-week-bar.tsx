"use client";

import { memo, useMemo, useRef } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { nutritionDayKey } from "@/lib/nutrition-day";
import { WEEKDAY_LABELS_DE } from "@/lib/nutrition-calendar";
import { cn } from "@/lib/utils";

type Props = {
  selectedDay: string;
  onSelectDay: (ymd: string) => void;
  onOpenMonth: () => void;
};

function shiftYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return nutritionDayKey(new Date(y, m - 1, d + delta));
}

function weekDays(selectedDay: string): string[] {
  const [y, m, d] = selectedDay.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const weekday = (date.getDay() + 6) % 7;
  const monday = new Date(y, m - 1, d - weekday);
  return Array.from({ length: 7 }, (_, i) =>
    nutritionDayKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i))
  );
}

export const NutritionWeekBar = memo(function NutritionWeekBar({
  selectedDay,
  onSelectDay,
  onOpenMonth,
}: Props) {
  const today = nutritionDayKey();
  const maxDay = nutritionDayKey(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const days = useMemo(() => weekDays(selectedDay), [selectedDay]);
  const touchX = useRef<number | null>(null);

  return (
    <div
      className="space-y-2"
      onTouchStart={(event) => {
        touchX.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = touchX.current;
        const end = event.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start == null || end == null) return;
        const delta = end - start;
        if (Math.abs(delta) < 40) return;
        const next = shiftYmd(selectedDay, delta < 0 ? 1 : -1);
        if (next <= maxDay) onSelectDay(next);
      }}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500"
          aria-label="Vorherige Woche"
          onClick={() => onSelectDay(shiftYmd(selectedDay, -7) > maxDay ? maxDay : shiftYmd(selectedDay, -7))}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="grid flex-1 grid-cols-7 gap-1">
          {days.map((ymd, index) => {
            const future = ymd > maxDay;
            const selected = ymd === selectedDay;
            const isToday = ymd === today;
            const dayNum = Number(ymd.slice(8, 10));
            return (
              <button
                key={ymd}
                type="button"
                disabled={future}
                onClick={() => onSelectDay(ymd)}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center rounded-xl text-[11px] font-semibold tabular-nums",
                  future && "text-zinc-300 dark:text-zinc-700",
                  !future && !selected && "text-zinc-700 dark:text-zinc-200",
                  isToday && !selected && "ring-1 ring-accent/40",
                  selected && "bg-accent text-white"
                )}
              >
                <span className="text-[9px] uppercase tracking-wide opacity-80">
                  {WEEKDAY_LABELS_DE[index]}
                </span>
                {dayNum}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500"
          aria-label="Nächste Woche"
          onClick={() => {
            const next = shiftYmd(selectedDay, 7);
            onSelectDay(next > maxDay ? maxDay : next);
          }}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300"
          onClick={onOpenMonth}
        >
          <Calendar className="h-4 w-4" />
          Monat
        </button>
        {selectedDay !== today ? (
          <button
            type="button"
            className="h-11 rounded-xl px-3 text-xs font-semibold text-accent"
            onClick={() => onSelectDay(today)}
          >
            Heute
          </button>
        ) : (
          <span className="text-xs text-zinc-500">Heute</span>
        )}
      </div>
    </div>
  );
});
