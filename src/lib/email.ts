import { Resend } from "resend";
import nodemailer from "nodemailer";

function buildVerificationHtml(name: string, code: string): string {
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0a0a0a; color: #fafafa; border-radius: 12px;">
      <h1 style="color: #22d3ee; margin-bottom: 8px;">NEXFORM</h1>
      <p>Hallo ${name},</p>
      <p>dein Bestätigungscode lautet:</p>
      <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #22d3ee; text-align: center; margin: 24px 0;">${code}</p>
      <p style="color: #a1a1aa; font-size: 14px;">Der Code ist 15 Minuten gültig. Gib ihn auf der Seite zur E-Mail-Bestätigung ein.</p>
    </div>
  `;
}

export function isEmailConfigured(): boolean {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  return Boolean(resendKey || smtpHost);
}

export async function sendVerificationEmail(
  to: string,
  name: string,
  code: string
): Promise<void> {
  const subject = "Dein Bestätigungscode – NEXFORM";
  const html = buildVerificationHtml(name, code);
  const from =
    process.env.EMAIL_FROM?.trim() ??
    "NEXFORM <onboarding@resend.dev>";

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const resend = new Resend(resendKey);
    const { error } = await resend.emails.send({ from, to, subject, html });
    if (error) {
      throw new Error(`Resend: ${error.message}`);
    }
    return;
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  if (smtpHost) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({ from, to, subject, html });
    return;
  }

  throw new Error(
    "E-Mail-Versand nicht konfiguriert. Setze RESEND_API_KEY oder SMTP_HOST in der .env Datei."
  );
}

function buildPasswordResetHtml(name: string, resetUrl: string): string {
  const greeting = name.trim() ? `Hallo ${name.trim()},` : "Hallo,";
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0a0a0a; color: #fafafa; border-radius: 12px;">
      <h1 style="color: #22d3ee; margin-bottom: 8px;">NEXFORM</h1>
      <p>${greeting}</p>
      <p>du kannst dein Passwort über diesen Link zurücksetzen:</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="display: inline-block; background: #22d3ee; color: #0a0a0a; text-decoration: none; font-weight: 700; padding: 12px 18px; border-radius: 10px;">Neues Passwort festlegen</a>
      </p>
      <p style="color: #a1a1aa; font-size: 14px;">Der Link ist 60 Minuten gültig und kann nur einmal verwendet werden. Wenn du das nicht angefordert hast, ignoriere diese E-Mail.</p>
    </div>
  `;
}

async function dispatchHtmlEmail(to: string, subject: string, html: string): Promise<void> {
  const from =
    process.env.EMAIL_FROM?.trim() ??
    "NEXFORM <onboarding@resend.dev>";

  const captureDir = process.env.NEXFORM_MAIL_CAPTURE_DIR?.trim();
  if (captureDir) {
    const { mkdir, writeFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    await mkdir(captureDir, { recursive: true });
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await writeFile(
      join(captureDir, `${stamp}.json`),
      JSON.stringify({ to, subject, html, capturedAt: new Date().toISOString() }),
      "utf8"
    );
    return;
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const resend = new Resend(resendKey);
    const { error } = await resend.emails.send({ from, to, subject, html });
    if (error) {
      throw new Error(`Resend: ${error.message}`);
    }
    return;
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  if (smtpHost) {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({ from, to, subject, html });
    return;
  }

  throw new Error(
    "E-Mail-Versand nicht konfiguriert. Setze RESEND_API_KEY oder SMTP_HOST in der .env Datei."
  );
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetUrl: string
): Promise<void> {
  await dispatchHtmlEmail(
    to,
    "Passwort zurücksetzen – NEXFORM",
    buildPasswordResetHtml(name, resetUrl)
  );
}
