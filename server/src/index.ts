import path from "node:path";
import { getAirQuality } from "./actions";
import { SERVER_CONFIG } from "./config";

const DEFAULT_PORT = 3000;
const DIST_DIR = path.resolve(import.meta.dir, "../../client/dist");

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

function withSecurityHeaders(response: Response): Response {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

function statusForErrorCode(code: string | undefined): number {
  if (code === "UNKNOWN_CITY") return 400;
  if (code === "UPSTREAM_UNREACHABLE" || code === "EMPTY_READING") return 502;
  return 500;
}

async function serveStatic(pathname: string): Promise<Response> {
  const cleanPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/u, "");
  const resolved = path.resolve(DIST_DIR, cleanPath);

  if (resolved !== DIST_DIR && !resolved.startsWith(`${DIST_DIR}${path.sep}`)) {
    return withSecurityHeaders(new Response("Forbidden", { status: 403 }));
  }

  const file = Bun.file(resolved);
  if (await file.exists()) {
    const response = new Response(file);
    if (cleanPath !== "index.html") {
      response.headers.set("Cache-Control", "public, max-age=31536000, immutable");
    }
    return withSecurityHeaders(response);
  }

  const indexFile = Bun.file(path.join(DIST_DIR, "index.html"));
  if (await indexFile.exists()) {
    return withSecurityHeaders(new Response(indexFile));
  }
  return withSecurityHeaders(new Response("Client bundle not built.", { status: 404 }));
}

const parsedPort = Number(process.env.PORT ?? DEFAULT_PORT);
const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : DEFAULT_PORT;

const server = Bun.serve({
  port,
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return withSecurityHeaders(Response.json({ ok: true }));
    }

    if (url.pathname === "/api/aqi") {
      if (request.method !== "GET") {
        return withSecurityHeaders(Response.json({ ok: false, error: "Method not allowed" }, { status: 405 }));
      }
      const city = url.searchParams.get("city") ?? "";
      const result = await getAirQuality({ city });
      const status = result.ok ? 200 : statusForErrorCode(result.code);
      // Live readings are cacheable for the same 10 minutes the service
      // layer caches them (hourly data only changes hourly); errors are
      // never cached, so a failed feed is retried on the next request.
      // The seconds value is derived from the single config TTL, never
      // hard-coded, so the three 10-minute values cannot drift apart.
      const cacheControl = result.ok
        ? `public, max-age=${Math.round(SERVER_CONFIG.cacheTtlMs / 1000)}`
        : "no-store";
      return withSecurityHeaders(
        Response.json(result, {
          status,
          headers: { "Cache-Control": cacheControl },
        }),
      );
    }

    return serveStatic(url.pathname);
  },
});

console.info(`Urban Air Quality Assistant listening on http://localhost:${server.port}`);
