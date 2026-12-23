import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { z } from "zod";
import type { AccentId, ColorMode, UiDensity } from "@/lib/themes";
import type { Prisma } from "@prisma/client";
import {
  UI_DENSITY_OPTIONS,
  DEFAULT_DENSITY,
  DEFAULT_COLOR_MODE,
  isValidThemeId,
  isAccentId,
  normalizeThemeId,
  parseStoredTheme,
  formatStoredTheme,
  themeDefaultColorMode,
} from "@/lib/themes";

const patchSchema = z.object({
  theme: z.string().optional(),
  accent: z.string().optional(),
  uiDensity: z.enum(["compact", "standard", "large"]).optional(),
  colorMode: z.enum(["dark", "light"]).optional(),
  locale: z.enum(["de", "en"]).optional(),
  unitPrefs: z.record(z.string(), z.unknown()).optional(),
});

const THEME_SELECT = {
  theme: true,
  uiDensity: true,
  colorMode: true,
} as const;

function resolvePrefs(rawTheme: string | null | undefined, rawAccent?: unknown) {
  const parsed = parseStoredTheme(rawTheme);
  const theme = normalizeThemeId(rawTheme);
  const accent: AccentId = isAccentId(rawAccent) ? rawAccent : parsed.accent;
  return { theme, accent };
}

async function readThemeProfile(userId: string) {
  return prisma.profile.findUnique({
    where: { userId },
    select: THEME_SELECT,
  });
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);

    let profile = await readThemeProfile(session.user.id);
    if (!profile) {
      profile = await prisma.profile.create({
        data: { userId: session.user.id },
        select: THEME_SELECT,
      });
    }

    const { theme, accent } = resolvePrefs(profile.theme);
    const uiDensity = (profile.uiDensity as UiDensity) || DEFAULT_DENSITY;
    const colorMode: ColorMode =
      profile.colorMode === "light" || profile.colorMode === "dark"
        ? profile.colorMode
        : themeDefaultColorMode(theme);

    let locale: "de" | "en" = "de";
    let unitPrefs: unknown = null;
    try {
      const extras = await prisma.profile.findUnique({
        where: { userId: session.user.id },
        select: { locale: true, unitPrefs: true },
      });
      locale = extras?.locale === "en" ? "en" : "de";
      unitPrefs = extras?.unitPrefs ?? null;
    } catch {
      locale = "de";
      unitPrefs = null;
    }

    return jsonOk({
      theme,
      accent,
      uiDensity: UI_DENSITY_OPTIONS.some((d) => d.id === uiDensity)
        ? uiDensity
        : DEFAULT_DENSITY,
      colorMode: colorMode ?? DEFAULT_COLOR_MODE,
      locale,
      unitPrefs,
    });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) return jsonError("Ungültige Eingabe", 400);

    if (parsed.data.theme != null && !isValidThemeId(parsed.data.theme)) {
      return jsonError("Ungültiges Theme", 400);
    }
    if (parsed.data.accent != null && !isAccentId(parsed.data.accent)) {
      return jsonError("Ungültiger Akzent", 400);
    }

    const userId = session.user.id;
    const existing = await readThemeProfile(userId);
    const current = resolvePrefs(existing?.theme);

    const nextAppearance = parsed.data.theme
      ? normalizeThemeId(parsed.data.theme)
      : current.theme;
    const fromCompound = parsed.data.theme
      ? parseStoredTheme(parsed.data.theme).accent
      : current.accent;
    const nextAccent: AccentId = isAccentId(parsed.data.accent)
      ? parsed.data.accent
      : parsed.data.theme?.includes(":")
        ? fromCompound
        : current.accent;

    const storedTheme = formatStoredTheme(nextAppearance, nextAccent);
    const themeChanged =
      parsed.data.theme != null || parsed.data.accent != null;

    const colorMode =
      parsed.data.colorMode ??
      (parsed.data.theme ? themeDefaultColorMode(nextAppearance) : undefined);

    const themeData = {
      ...(themeChanged ? { theme: storedTheme } : {}),
      ...(parsed.data.uiDensity ? { uiDensity: parsed.data.uiDensity } : {}),
      ...(colorMode ? { colorMode } : {}),
    };

    const profile = existing
      ? await prisma.profile.update({
          where: { userId },
          data: themeData,
          select: THEME_SELECT,
        })
      : await prisma.profile.create({
          data: {
            userId,
            theme: storedTheme,
            uiDensity: parsed.data.uiDensity ?? DEFAULT_DENSITY,
            colorMode: colorMode ?? DEFAULT_COLOR_MODE,
          },
          select: THEME_SELECT,
        });

    if (parsed.data.locale || parsed.data.unitPrefs) {
      try {
        await prisma.profile.update({
          where: { userId },
          data: {
            ...(parsed.data.locale ? { locale: parsed.data.locale } : {}),
            ...(parsed.data.unitPrefs
              ? { unitPrefs: parsed.data.unitPrefs as Prisma.InputJsonValue }
              : {}),
          },
        });
      } catch {
        // Locale/units are optional if those columns are not migrated yet.
      }
    }

    const resolved = resolvePrefs(profile.theme);
    return jsonOk({
      theme: resolved.theme,
      accent: resolved.accent,
      uiDensity: profile.uiDensity,
      colorMode: profile.colorMode,
    });
  } catch (e) {
    return handleApiError(e);
  }
}
