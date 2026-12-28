/** Cookie-aware client for the isolated local test app. Refuses every non-local target. */
export const BASE = process.env.NEXFORM_TEST_BASE ?? "http://localhost:3456";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) {
  console.error("REFUSED: only a local test app is allowed");
  process.exit(1);
}

export function createClient() {
  const jar = new Map();

  async function request(path, { method = "GET", body, headers = {}, cookies = true } = {}) {
    const started = performance.now();
    const res = await fetch(`${BASE}${path}`, {
      method,
      redirect: "manual",
      headers: {
        ...(body !== undefined && !headers["Content-Type"]
          ? { "Content-Type": "application/json" }
          : {}),
        ...(cookies && jar.size
          ? { cookie: [...jar].map(([key, value]) => `${key}=${value}`).join("; ") }
          : {}),
        ...headers,
      },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    });
    if (cookies) {
      for (const line of res.headers.getSetCookie()) {
        const [pair] = line.split(";");
        const at = pair.indexOf("=");
        jar.set(pair.slice(0, at), pair.slice(at + 1));
      }
    }
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* HTML or empty */
    }
    return { status: res.status, json, text, ms: Math.round(performance.now() - started) };
  }

  async function login(email, password) {
    const csrf = await request("/api/auth/csrf");
    await request("/api/auth/callback/credentials", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        csrfToken: csrf.json.csrfToken,
        email,
        password,
        callbackUrl: `${BASE}/home`,
      }).toString(),
    });
    const session = await request("/api/auth/session");
    return session.json?.user?.id ?? null;
  }

  return { request, login, jar };
}

export function createReporter(title) {
  let failed = 0;
  let passed = 0;
  console.log(`\n== ${title}`);
  return {
    check(name, condition, detail) {
      if (condition) {
        passed += 1;
        console.log("OK  ", name);
      } else {
        failed += 1;
        console.error("FAIL", name, detail === undefined ? "" : JSON.stringify(detail).slice(0, 400));
      }
    },
    finish() {
      console.log(`\n${passed} bestanden, ${failed} fehlgeschlagen`);
      process.exit(failed ? 1 : 0);
    },
  };
}
