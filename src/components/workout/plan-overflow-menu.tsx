"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Archive,
  Copy,
  MoreHorizontal,
  Pencil,
  Play,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { wMenu } from "@/lib/workout-ui";

type Action = {
  id: string;
  label: string;
  icon: typeof Play;
  danger?: boolean;
  onSelect: () => void;
};

type Props = {
  archived?: boolean;
  onStart: () => void;
  onActivate: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
};

export function PlanOverflowMenu({
  archived = false,
  onStart,
  onActivate,
  onEdit,
  onDuplicate,
  onArchive,
  onRestore,
  onDelete,
}: Props) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  const actions: Action[] = archived
    ? [
        { id: "restore", label: "Wiederherstellen", icon: RotateCcw, onSelect: onRestore },
        { id: "edit", label: "Bearbeiten", icon: Pencil, onSelect: onEdit },
        { id: "duplicate", label: "Duplizieren", icon: Copy, onSelect: onDuplicate },
        { id: "delete", label: "Löschen", icon: Trash2, danger: true, onSelect: onDelete },
      ]
    : [
        { id: "start", label: "Plan starten", icon: Play, onSelect: onStart },
        { id: "activate", label: "Aktivieren", icon: Star, onSelect: onActivate },
        { id: "edit", label: "Bearbeiten", icon: Pencil, onSelect: onEdit },
        { id: "duplicate", label: "Duplizieren", icon: Copy, onSelect: onDuplicate },
        { id: "archive", label: "Archivieren", icon: Archive, onSelect: onArchive },
        { id: "delete", label: "Löschen", icon: Trash2, danger: true, onSelect: onDelete },
      ];

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = 196;
    const menuHeight = actions.length * 44 + 8;
    const gap = 6;
    const left = Math.min(
      Math.max(8, rect.right - menuWidth),
      window.innerWidth - menuWidth - 8
    );
    const opensUp = rect.bottom + gap + menuHeight > window.innerHeight - 8;
    const top = opensUp
      ? Math.max(8, rect.top - gap - menuHeight)
      : rect.bottom + gap;
    setCoords({ top, left });
  }, [open, actions.length]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onScroll() {
      setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/5"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Weitere Optionen"
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            className={cn(wMenu, "fixed z-[80] w-[196px]")}
            style={{ top: coords.top, left: coords.left }}
          >
            {actions.map((action) => (
              <button
                key={action.id}
                type="button"
                role="menuitem"
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm",
                  action.danger
                    ? "text-red-500 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                    : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/5"
                )}
                onClick={() => {
                  setOpen(false);
                  action.onSelect();
                }}
              >
                <action.icon className="h-3.5 w-3.5 shrink-0" />
                {action.label}
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
