"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (token) {
      const password = String(form.get("password") ?? "");
      const confirm = String(form.get("confirm") ?? "");
      if (password !== confirm) {
        toast.error("Die Passwörter stimmen nicht überein.");
        return;
      }
    }
    setLoading(true);
    const body = token
      ? { token, password: form.get("password") }
      : { email: form.get("email") };
    const res = await fetch("/api/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      toast.error(data.error ?? "Fehler");
      return;
    }
    toast.success(
      data.message ??
        (token
          ? "Passwort aktualisiert"
          : "Falls die E-Mail existiert, wurde ein Link gesendet")
    );
    if (token) router.push("/login");
  }

  return (
    <div className="auth-screen-root gradient-mesh">
      <div className="auth-screen-scroll flex items-center justify-center p-6">
      <Card className="w-full max-w-md shrink-0">
        <CardHeader>
          <CardTitle>{token ? "Neues Passwort" : "Passwort zurücksetzen"}</CardTitle>
          <CardDescription>
            {token
              ? "Gib dein neues Passwort ein"
              : "Wir senden dir einen Link zum Zurücksetzen per E-Mail."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            {token ? (
              <>
                <div>
                  <Label htmlFor="password">Neues Passwort</Label>
                  <Input id="password" name="password" type="password" minLength={8} required className="keyboard-stable-input" />
                </div>
                <div>
                  <Label htmlFor="confirm">Passwort wiederholen</Label>
                  <Input id="confirm" name="confirm" type="password" minLength={8} required className="keyboard-stable-input" />
                </div>
              </>
            ) : (
              <div>
                <Label htmlFor="email">E-Mail</Label>
                <Input id="email" name="email" type="email" required className="keyboard-stable-input" />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "..." : token ? "Passwort speichern" : "Link anfordern"}
            </Button>
          </form>
          <Link href="/login" className="text-sm text-cyan-400 block text-center mt-4">
            Zurück zur Anmeldung
          </Link>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
