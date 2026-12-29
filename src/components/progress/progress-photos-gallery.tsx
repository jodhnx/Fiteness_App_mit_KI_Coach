"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import {
  Camera,
  ImagePlus,
  Trash2,
  X,
  Columns2,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { compressImageForUpload } from "@/lib/compress-image-client";
import { parsePhotoCaption } from "@/lib/progress-photo-meta";
import { cn } from "@/lib/utils";

export type ProgressPhotoItem = {
  id: string;
  imageUrl: string;
  caption?: string | null;
  takenAt?: string | null;
  aiProgress?: string | null;
};

type Props = {
  photos: ProgressPhotoItem[];
  defaultWeightKg?: number | null;
  onChanged: (photo?: ProgressPhotoItem) => void;
};

function monthKey(iso: string) {
  const d = parseISO(iso);
  if (Number.isNaN(d.getTime())) return "Unbekannt";
  return format(d, "MMMM yyyy", { locale: de });
}

export function ProgressPhotosGallery({
  photos,
  defaultWeightKg,
  onChanged,
}: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [takenAt, setTakenAt] = useState(() =>
    format(new Date(), "yyyy-MM-dd")
  );
  const [weightKg, setWeightKg] = useState(
    defaultWeightKg != null ? String(defaultWeightKg) : ""
  );
  const [note, setNote] = useState("");
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [compareA, setCompareA] = useState<string | null>(null);
  const [compareB, setCompareB] = useState<string | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const uploadLock = useRef(false);
  const uploadIdRef = useRef<string | null>(null);
  const scrollYRef = useRef(0);
  const [zoom, setZoom] = useState(1);
  const [justSaved, setJustSaved] = useState<ProgressPhotoItem[]>([]);
  const touchX = useRef<number | null>(null);

  const mergedPhotos = useMemo(() => {
    const seen = new Set(photos.map((photo) => photo.id));
    return [...justSaved.filter((photo) => !seen.has(photo.id)), ...photos];
  }, [justSaved, photos]);

  const sorted = useMemo(
    () =>
      [...mergedPhotos].sort((a, b) => {
        const ta = a.takenAt ? new Date(a.takenAt).getTime() : 0;
        const tb = b.takenAt ? new Date(b.takenAt).getTime() : 0;
        return tb - ta;
      }),
    [mergedPhotos]
  );

  const groups = useMemo(() => {
    const map = new Map<string, ProgressPhotoItem[]>();
    for (const p of sorted) {
      const key = p.takenAt ? monthKey(p.takenAt) : "Ohne Datum";
      const list = map.get(key) ?? [];
      list.push(p);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [sorted]);

  const viewer = sorted.find((p) => p.id === viewerId) ?? null;
  const viewerIndex = viewer ? sorted.findIndex((p) => p.id === viewer.id) : -1;

  useEffect(() => {
    if (!viewerId) return;
    scrollYRef.current = window.scrollY;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setViewerId(null);
      if (event.key === "ArrowRight" && viewerIndex >= 0 && viewerIndex < sorted.length - 1) {
        setViewerId(sorted[viewerIndex + 1]!.id);
        setZoom(1);
      }
      if (event.key === "ArrowLeft" && viewerIndex > 0) {
        setViewerId(sorted[viewerIndex - 1]!.id);
        setZoom(1);
      }
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      window.scrollTo(0, scrollYRef.current);
    };
  }, [viewerId, viewerIndex, sorted]);
  const left = sorted.find((p) => p.id === compareA) ?? sorted[sorted.length - 1];
  const right = sorted.find((p) => p.id === compareB) ?? sorted[0];

  function resetInputs() {
    if (cameraRef.current) cameraRef.current.value = "";
    if (galleryRef.current) galleryRef.current.value = "";
  }

  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPendingFile(null);
    uploadIdRef.current = null;
    resetInputs();
  }

  function onFileChosen(files: FileList | null) {
    const file = files?.[0];
    resetInputs();
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    void compressImageForUpload(file).then((ready) => {
      const readyType = (ready.type || "").toLowerCase();
      const readyName = ready.name.toLowerCase();
      if (readyType.includes("heic") || readyType.includes("heif") || /\.(heic|heif)$/.test(readyName)) {
        toast.error("Dieses Fotoformat kann nicht gespeichert werden. Bitte JPEG wählen.");
        resetInputs();
        return;
      }
      setPendingFile(ready);
      setPreviewUrl(URL.createObjectURL(ready));
      uploadIdRef.current = crypto.randomUUID();
    });
  }

  async function savePendingPhoto() {
    if (!pendingFile || uploadLock.current || uploading) return;
    uploadLock.current = true;
    setUploading(true);
    const controller = new AbortController();
    try {
      const file = await compressImageForUpload(pendingFile);
      const fd = new FormData();
      fd.append("file", file);
      if (takenAt) fd.append("takenAt", takenAt);
      const w = Number(String(weightKg).replace(",", "."));
      if (Number.isFinite(w) && w > 0) fd.append("weightKg", String(w));
      if (note.trim()) fd.append("caption", note.trim());
      fd.append("analyze", "0");
      fd.append("clientUploadId", uploadIdRef.current ?? crypto.randomUUID());

      const res = await fetch("/api/progress/photos", {
        method: "POST",
        body: fd,
        credentials: "include",
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Upload fehlgeschlagen");
        return;
      }
      const saved = data.photo as ProgressPhotoItem | undefined;
      if (!saved?.id || !saved.imageUrl) {
        toast.error("Foto wurde nicht gespeichert");
        return;
      }
      const listRes = await fetch("/api/progress/photos", {
        credentials: "include",
        cache: "no-store",
      });
      const listData = await listRes.json().catch(() => ({}));
      const listed = Array.isArray(listData.photos)
        ? (listData.photos as ProgressPhotoItem[])
        : [];
      if (!listed.some((photo) => photo.id === saved.id)) {
        toast.error("Foto wurde nicht in der Datenbank gespeichert");
        return;
      }
      const imageCheck = await fetch(saved.imageUrl, {
        credentials: "include",
        cache: "no-store",
      });
      if (!imageCheck.ok) {
        toast.error("Foto ist gespeichert, kann aber gerade nicht angezeigt werden");
        return;
      }
      setJustSaved(listed);
      toast.success("Foto gespeichert");
      setNote("");
      clearPreview();
      onChanged(saved);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        toast.error("Upload abgebrochen");
      } else {
        toast.error("Netzwerkfehler beim Upload");
      }
    } finally {
      uploadLock.current = false;
      setUploading(false);
    }
  }

  async function deletePhoto(id: string) {
    if (!window.confirm("Dieses Fortschrittsfoto unwiderruflich löschen?")) {
      return;
    }
    setDeleting(id);
    try {
      const res = await fetch(`/api/progress/photos/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error ?? "Löschen fehlgeschlagen");
        return;
      }
      toast.success("Foto gelöscht");
      if (viewerId === id) setViewerId(null);
      onChanged();
    } catch {
      toast.error("Netzwerkfehler");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-4">
      <section className="card-premium p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Fortschrittsfotos
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Privat gespeichert — nur für dich sichtbar. Keine KI-Analyse ohne
              ausdrückliche Freigabe.
            </p>
          </div>
          {sorted.length >= 2 && (
            <Button
              type="button"
              variant="secondary"
              className="h-9 rounded-xl shrink-0 text-xs"
              onClick={() => {
                setCompareMode((v) => !v);
                if (!compareA && sorted[sorted.length - 1])
                  setCompareA(sorted[sorted.length - 1]!.id);
                if (!compareB && sorted[0]) setCompareB(sorted[0]!.id);
              }}
            >
              <Columns2 className="h-3.5 w-3.5 mr-1.5" />
              Vergleich
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs">Datum</Label>
            <Input
              type="date"
              className="mt-1 h-10 rounded-xl"
              value={takenAt}
              onChange={(e) => setTakenAt(e.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs">Gewicht (optional)</Label>
            <Input
              type="text"
              inputMode="decimal"
              className="mt-1 h-10 rounded-xl"
              placeholder="z. B. 78,5"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Label className="text-xs">Notiz (optional)</Label>
          <Input
            className="mt-1 h-10 rounded-xl"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="z. B. Frontlicht, gleiche Pose"
            maxLength={200}
          />
        </div>

        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => onFileChosen(e.target.files)}
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          className="hidden"
          onChange={(e) => onFileChosen(e.target.files)}
        />

        {previewUrl && (
          <div className="space-y-2">
            <p className="text-xs text-zinc-500">Vorschau</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Vorschau"
              className="mx-auto max-h-64 w-auto max-w-full rounded-xl object-contain"
            />
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                className="h-11 rounded-xl"
                disabled={uploading}
                onClick={clearPreview}
              >
                Abbrechen
              </Button>
              <Button
                type="button"
                className="h-11 rounded-xl"
                disabled={uploading}
                onClick={() => void savePendingPhoto()}
              >
                {uploading ? "Speichert…" : "Foto speichern"}
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            className="h-12 rounded-xl"
            disabled={uploading}
            onClick={() => cameraRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Camera className="h-4 w-4 mr-2" />
            )}
            Aufnehmen
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-12 rounded-xl"
            disabled={uploading}
            onClick={() => galleryRef.current?.click()}
          >
            <ImagePlus className="h-4 w-4 mr-2" />
            Galerie
          </Button>
        </div>
      </section>

      {compareMode && sorted.length >= 2 && left && right && (
        <section className="card-premium p-3 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Vorher / Nachher
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Vorher", photo: left, set: setCompareA },
              { label: "Nachher", photo: right, set: setCompareB },
            ].map(({ label, photo, set }) => {
              const meta = parsePhotoCaption(photo.caption);
              return (
                <div key={label} className="space-y-1.5">
                  <select
                    className="w-full h-9 rounded-lg border border-zinc-200 bg-white px-2 text-xs dark:border-white/10 dark:bg-zinc-900"
                    value={photo.id}
                    onChange={(e) => set(e.target.value)}
                  >
                    {sorted.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.takenAt
                          ? format(new Date(p.takenAt), "dd.MM.yyyy")
                          : p.id.slice(0, 6)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-white/10"
                    onClick={() => setViewerId(photo.id)}
                  >
                    <p className="text-[10px] text-zinc-500 px-2 py-1 bg-zinc-50 dark:bg-zinc-900">
                      {label}
                      {photo.takenAt
                        ? ` · ${format(new Date(photo.takenAt), "dd.MM.yyyy")}`
                        : ""}
                      {meta.weightKg != null ? ` · ${meta.weightKg} kg` : ""}
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.imageUrl}
                      alt={label}
                      className="h-44 w-full object-cover"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {sorted.length === 0 ? (
        <p className="text-sm text-zinc-500 py-8 text-center">
          Noch keine Fortschrittsfotos. Nimm eines auf oder wähle aus der Galerie.
        </p>
      ) : (
        groups.map(([month, items]) => (
          <section key={month} className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500 px-0.5">
              {month}
            </h4>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {items.map((p) => {
                const meta = parsePhotoCaption(p.caption);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setViewerId(p.id)}
                    className="relative aspect-[3/4] overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-white/10 dark:bg-zinc-900"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.imageUrl}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1.5 pt-6 text-[10px] text-white tabular-nums">
                      {p.takenAt
                        ? format(new Date(p.takenAt), "dd.MM.")
                        : "—"}
                      {meta.weightKg != null ? ` · ${meta.weightKg}kg` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))
      )}

      {viewer && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[200] flex flex-col bg-black/95"
          style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
          role="dialog"
          aria-modal="true"
          onTouchStart={(event) => {
            touchX.current = event.changedTouches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            const start = touchX.current;
            const end = event.changedTouches[0]?.clientX;
            touchX.current = null;
            if (start == null || end == null || zoom > 1) return;
            const delta = end - start;
            if (Math.abs(delta) < 40) return;
            if (delta < 0 && viewerIndex < sorted.length - 1) {
              setViewerId(sorted[viewerIndex + 1]!.id);
              setZoom(1);
            }
            if (delta > 0 && viewerIndex > 0) {
              setViewerId(sorted[viewerIndex - 1]!.id);
              setZoom(1);
            }
          }}
        >
          <div className="flex items-center justify-between px-3 py-2">
            <div className="min-w-0 text-white">
              <p className="text-sm font-semibold truncate">
                {viewer.takenAt
                  ? format(new Date(viewer.takenAt), "dd. MMMM yyyy", {
                      locale: de,
                    })
                  : "Fortschrittsfoto"}
              </p>
              {(() => {
                const meta = parsePhotoCaption(viewer.caption);
                return (
                  <p className="text-xs text-zinc-400">
                    {meta.weightKg != null ? `${meta.weightKg} kg` : ""}
                    {meta.note
                      ? `${meta.weightKg != null ? " · " : ""}${meta.note}`
                      : ""}
                  </p>
                );
              })()}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className={cn(
                  "h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center text-red-300",
                  deleting === viewer.id && "opacity-50"
                )}
                aria-label="Löschen"
                disabled={deleting === viewer.id}
                onClick={() => void deletePhoto(viewer.id)}
              >
                {deleting === viewer.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                className="h-11 w-11 rounded-xl bg-white/10 flex items-center justify-center text-white"
                aria-label="Schließen"
                onClick={() => {
                  setViewerId(null);
                  setZoom(1);
                }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 relative min-h-0 overflow-hidden flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={viewer.imageUrl}
              alt="Fortschrittsfoto"
              className="max-h-full max-w-full object-contain"
              style={{ transform: `scale(${zoom})` }}
            />
          </div>
          <div className="px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="w-full accent-white"
              aria-label="Zoom"
            />
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
