import { BACKEND_PREFIX } from "./backend-transport";
import { getRequest } from "@tanstack/react-start/server";
import { INDEPENDENT_BACKEND, usesIndependentBackend } from "./backend-settings";

const AUTH_PATHS = new Set(["token", "user", "logout", "signup", "recover", "verify", "resend", "settings"]);
const REQUEST_HEADERS = ["authorization", "content-type", "accept", "accept-profile", "content-profile", "prefer", "range", "range-unit", "if-match", "if-none-match", "x-upsert", "x-client-info", "x-supabase-api-version"];
const RESPONSE_HEADERS = ["content-type", "content-range", "range-unit", "accept-ranges", "etag", "retry-after", "content-disposition", "www-authenticate", "preference-applied", "x-supabase-api-version"];

export type BackendConfig = { origin: string; key: string };
export function backendConfig(): BackendConfig {
  try {
    if (usesIndependentBackend(new URL(getRequest().url).hostname)) return INDEPENDENT_BACKEND;
  } catch { /* Non-request tools use the project's managed public configuration. */ }
  const origin = process.env['SUPABASE_URL'] || import.meta.env['VITE_SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'] || import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  if (!origin || !key || key.startsWith("sb_secret_")) throw new Error("Backend public configuration is missing");
  const parsed = new URL(origin);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port || parsed.pathname !== "/") throw new Error("Invalid backend origin");
  return { origin: parsed.origin, key };
}

export function allowedBackendPath(path: string) {
  let decoded: string;
  try { decoded = decodeURIComponent(path); } catch { return false; }
  if (decoded.includes("\\") || decoded.includes("%") || decoded.split("/").some((part) => part === "." || part === "..")) return false;
  if (/^\/auth\/v1\/[^/]+$/.test(decoded)) return AUTH_PATHS.has(decoded.slice("/auth/v1/".length));
  if (/^\/rest\/v1\/(rpc\/)?[a-zA-Z_][a-zA-Z0-9_]*$/.test(decoded)) return true;
  return /^\/storage\/v1\/(object|render\/image)\/.+/.test(decoded);
}

function failure(status: number, code: string, message: string) {
  return Response.json({ code, message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function boundedBody(request: Request) {
  if (!request.body) return undefined;
  const limit = 12 * 1024 * 1024;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    length += chunk.value.byteLength;
    if (length > limit) { await reader.cancel(); throw new RangeError("Upload too large"); }
    chunks.push(chunk.value);
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return body;
}

/** Only the publishable key is used. The upstream verifies each bearer and enforces RLS. */
export async function proxyBackend(request: Request, config: BackendConfig, upstreamFetch: typeof fetch = fetch): Promise<Response> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith(`${BACKEND_PREFIX}/`)) return failure(404, "not_found", "Unknown backend path");
  const path = url.pathname.slice(BACKEND_PREFIX.length);
  if (!allowedBackendPath(path)) return failure(404, "not_found", "Unknown backend path");
  const origin = request.headers.get("origin");
  const siteHost = (request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host).split(",")[0]!.trim().toLowerCase();
  let originHost = "";
  try { originHost = origin ? new URL(origin).host.toLowerCase() : ""; } catch { originHost = "invalid"; }
  if ((origin && originHost !== siteHost && origin !== url.origin) || request.headers.get("sec-fetch-site") === "cross-site") return failure(403, "cross_origin", "Same-origin requests only");
  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  // Do not forward cookies, caller-supplied API keys, host, or any privileged credentials.
  headers.set("apikey", config.key);
  if (headers.get("authorization")?.startsWith("Bearer sb_publishable_")) headers.delete("authorization");
  try {
    const body = request.method === "GET" || request.method === "HEAD" ? undefined : await boundedBody(request);
    const upstream = await upstreamFetch(`${config.origin}${path}${url.search}`, {
      method: request.method, headers, ...(body ? { body } : {}), redirect: "manual", signal: AbortSignal.timeout(25000),
    });
    // Never redirect the browser to a backend hostname (or another arbitrary origin).
    if (upstream.status >= 300 && upstream.status < 400) return failure(502, "backend_redirect", "Unexpected backend redirect");
    const responseHeaders = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    for (const name of RESPONSE_HEADERS) {
      const value = upstream.headers.get(name);
      if (value !== null) responseHeaders.set(name, value);
    }
    return new Response(request.method === "HEAD" ? null : upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch (error) {
    if (error instanceof RangeError) return failure(413, "upload_too_large", "Upload exceeds 12 MB");
    return failure(503, "backend_unavailable", "Connection to the backend failed. Please try again.");
  }
}