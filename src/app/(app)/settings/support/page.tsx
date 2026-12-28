"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { SupportCategory } from "@prisma/client";
import { ArrowLeft, Send, CheckCircle2, Copy, Mail } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  SUPPORT_CATEGORIES,
  SUPPORT_QUICK_TOPICS,
  DEFAULT_SUPPORT_EMAIL,
} from "@/lib/support-config";
import { useCachedFetch } from "@/hooks/use-cached-fetch";
import { PROFILE_CACHE_KEY } from "@/lib/nutrition-sync";
import { cn } from "@/lib/utils";

type ProfileCache = {
  user?: { name?: string; email?: string; image?: string | null };
};

const FAQ = [
  {
    title: "Account Hilfe",
    body: "Passwort ändern und Account löschen findest du unter Einstellungen → Konto bzw. Datenschutz.",
  },
  {
    title: "Nutrition Hilfe",
    body: "Kalorienziel und Makros werden aus deinem Profil berechnet. Manuelle Overrides bleiben erhalten, bis du Körperdaten änderst und speicherst.",
  },
  {
    title: "Training Hilfe",
    body: "Pläne und Workouts findest du unter Training. Live-Sessions speichern Fortschritt serverseitig.",
  },
  {
    title: "Privacy",
    body: "Unter Datenschutz siehst du, welche Daten gespeichert werden und kannst deinen Account dauerhaft löschen.",
  },
] as const;

export default function SupportPage() {
  const { data: profile } = useCachedFetch<ProfileCache>(
    PROFILE_CACHE_KEY,
    "/api/profile",
    120_000,
    6_000,
    { revalidateOnMount: false, staleRatio: 0.95 }
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportCategory>("OTHER");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [emailSent, setEmailSent] = useState(true);
  const [ticketId, setTicketId] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.user?.name && !name) setName(profile.user.name);
    if (profile?.user?.email && !email) setEmail(profile.user.email ?? "");
  }, [profile, name, email]);

  const submit = useCallback(async () => {
    if (sending) return;
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Bitte alle Pflichtfelder ausfüllen.");
      return;
    }
    setSending(true);
    try {
      const composed = subject.trim()
        ? `Betreff: ${subject.trim()}\n\n${message.trim()}`
        : message.trim();
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          category,
          message: composed,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error((data as { error?: string }).error ?? "Senden fehlgeschlagen");
        return;
      }
      setSuccess(true);
      setEmailSent((data as { emailSent?: boolean }).emailSent !== false);
      setTicketId(
        typeof (data as { id?: string }).id === "string"
          ? (data as { id: string }).id
          : typeof (data as { requestId?: string }).requestId === "string"
            ? (data as { requestId: string }).requestId
            : null
      );
      setMessage("");
      setSubject("");
    } catch {
      toast.error("Verbindungsfehler. Bitte erneut versuchen.");
    } finally {
      setSending(false);
    }
  }, [sending, name, email, category, message, website, subject]);

  if (success) {
    return (
      <div className="max-w-lg mx-auto space-y-6 pb-24">
        <PageHeader title="Support Center" subtitle="Anfrage erhalten" />
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-6 text-center space-y-3">
          <CheckCircle2 className="h-11 w-11 text-emerald-400 mx-auto" aria-hidden />
          <p className="text-emerald-100 font-medium leading-relaxed">
            Deine Anfrage wurde erfolgreich gesendet.
            {emailSent
              ? " Du erhältst in Kürze eine Bestätigung."
              : " Deine Nachricht wurde gespeichert — wir melden uns."}
          </p>
          {ticketId ? (
            <p className="text-xs text-emerald-200/80 tabular-nums">
              Referenz: {ticketId}
            </p>
          ) : null}
          <div className="flex flex-col gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="w-full min-h-11"
              onClick={() => {
                setSuccess(false);
                setTicketId(null);
              }}
            >
              Weitere Anfrage senden
            </Button>
            <Link href="/settings">
              <Button type="button" variant="ghost" className="w-full min-h-11">
                Zurück zu Einstellungen
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-5 pb-28">
      <div className="flex items-center gap-2">
        <Link
          href="/settings"
          className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          aria-label="Zurück"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <PageHeader
          title="Support Center"
          subtitle="FAQ · Kontakt · Problem melden · Feature Request"
        />
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3 shadow-sm dark:border-white/[0.08] dark:bg-zinc-900/35 dark:shadow-none">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
          Support-Adresse
        </p>
        <p className="text-sm font-semibold text-zinc-900 dark:text-white break-all">
          {DEFAULT_SUPPORT_EMAIL}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-zinc-200 text-sm font-medium dark:border-white/10"
            onClick={() => {
              void navigator.clipboard.writeText(DEFAULT_SUPPORT_EMAIL).then(
                () => toast.success("Adresse kopiert"),
                () => toast.error("Kopieren fehlgeschlagen")
              );
            }}
          >
            <Copy className="h-4 w-4" />
            Kopieren
          </button>
          <a
            href={`mailto:${DEFAULT_SUPPORT_EMAIL}`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-white"
          >
            <Mail className="h-4 w-4" />
            E-Mail öffnen
          </a>
        </div>
      </section>

      <section className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500 px-0.5">
          Schnellauswahl
        </p>
        <div className="grid gap-1.5">
          {SUPPORT_QUICK_TOPICS.map((topic) => (
            <button
              key={topic.title}
              type="button"
              onClick={() => {
                setCategory(topic.category);
                setSubject(topic.title);
                document.getElementById("support-form")?.scrollIntoView({ behavior: "smooth" });
              }}
              className={cn(
                "rounded-2xl border px-4 py-3 text-left transition-colors",
                category === topic.category
                  ? "border-accent/30 bg-accent/10"
                  : "border-zinc-200 bg-white shadow-sm dark:border-white/[0.08] dark:bg-zinc-900/40 dark:shadow-none"
              )}
            >
              <p className="font-medium text-zinc-900 text-sm dark:text-white">
                {topic.title}
              </p>
              <p className="text-xs text-zinc-500 mt-0.5">{topic.description}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500 px-0.5">
          FAQ
        </p>
        <div className="space-y-2">
          {FAQ.map((item) => (
            <details
              key={item.title}
              className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 shadow-sm dark:border-white/[0.08] dark:bg-zinc-900/35 dark:shadow-none"
            >
              <summary className="cursor-pointer text-sm font-medium text-zinc-900 list-none dark:text-white">
                {item.title}
              </summary>
              <p className="text-sm text-zinc-500 mt-2 leading-relaxed dark:text-zinc-400">
                {item.body}
              </p>
            </details>
          ))}
        </div>
      </section>

      <form
        id="support-form"
        className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-4 shadow-sm dark:border-white/[0.08] dark:bg-zinc-900/35 dark:shadow-none"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <h2 className="font-semibold text-zinc-900 text-base dark:text-white">
          Support kontaktieren
        </h2>

        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="hidden"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
        />

        <div>
          <Label htmlFor="support-name">Name *</Label>
          <Input
            id="support-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={120}
            className="mt-1 h-12 text-base"
            autoComplete="name"
          />
        </div>

        <div>
          <Label htmlFor="support-email">E-Mail *</Label>
          <Input
            id="support-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={254}
            className="mt-1 h-12 text-base"
            autoComplete="email"
          />
        </div>

        <div>
          <Label htmlFor="support-subject">Betreff</Label>
          <Input
            id="support-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={160}
            className="mt-1 h-12 text-base"
            placeholder="Kurzer Betreff"
          />
        </div>

        <div>
          <Label htmlFor="support-category">Kategorie *</Label>
          <select
            id="support-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as SupportCategory)}
            required
            className="mt-1 w-full h-12 rounded-xl border border-zinc-200 bg-white px-3 text-base text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          >
            {SUPPORT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label htmlFor="support-message">Nachricht *</Label>
          <textarea
            id="support-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            minLength={10}
            maxLength={5000}
            rows={5}
            placeholder="Beschreibe dein Anliegen…"
            className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-3 text-base text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500 dark:focus:ring-white/20"
          />
          <p className="text-[10px] text-zinc-600 mt-1 text-right">{message.length}/5000</p>
        </div>

        <Button
          type="submit"
          disabled={sending}
          className="w-full min-h-12 text-base font-semibold rounded-xl bg-white text-zinc-950 hover:bg-zinc-100"
        >
          <Send className="h-4 w-4 mr-2" aria-hidden />
          {sending ? "Wird gesendet…" : "Support kontaktieren"}
        </Button>
      </form>
    </div>
  );
}
