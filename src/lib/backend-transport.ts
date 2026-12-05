/** Keep generated clients intact: intercept only the configured backend's HTTP transport. */
import { INDEPENDENT_BACKEND, usesIndependentBackend } from "./backend-settings";

export const BACKEND_PREFIX = "/backend";

export function backendBrowserUrl(value: string, backendOrigin: string, siteOrigin: string): string {
  const url = new URL(value, siteOrigin);
  if (url.origin !== new URL(backendOrigin).origin) return value;
  if (!/^\/(auth|rest|storage)\/v1\//.test(url.pathname)) return value;
  return `${siteOrigin}${BACKEND_PREFIX}${url.pathname}${url.search}`;
}

let installed = false;
export function installBackendTransport() {
  if (typeof window === "undefined" || installed) return;
  const backend = import.meta.env['VITE_SUPABASE_URL'];
  if (!backend) return;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const original = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const activeBackend = usesIndependentBackend(window.location.hostname) ? INDEPENDENT_BACKEND.origin : backend;
    const target = backendBrowserUrl(backendBrowserUrl(original, backend, window.location.origin), activeBackend, window.location.origin);
    if (target === original) return nativeFetch(input, init);
    const request = input instanceof Request ? new Request(target, input) : target;
    return nativeFetch(request, init);
  };
  installed = true;
}

export function sameOriginStorageUrl(value: string) {
  if (typeof window === "undefined") return value;
  const backend = import.meta.env['VITE_SUPABASE_URL'];
  return backend ? backendBrowserUrl(value, backend, window.location.origin) : value;
}

/** SDK signed links use its configured origin; save the actual active storage origin instead. */
export function storageSourceUrl(value: string) {
  if (typeof window === "undefined" || !usesIndependentBackend(window.location.hostname)) return value;
  const backend = import.meta.env['VITE_SUPABASE_URL'];
  const url = new URL(value);
  if (backend && url.origin === new URL(backend).origin && url.pathname.startsWith("/storage/v1/")) return `${INDEPENDENT_BACKEND.origin}${url.pathname}${url.search}`;
  return value;
}

export function authErrorKind(error: { code?: string | undefined; status?: number | undefined; name?: string | undefined }) {
  if (error.code === "invalid_credentials") return "credentials";
  if (error.name === "AuthRetryableFetchError" || error.name === "TypeError" || error.name === "AbortError" || !error.status || error.status >= 500) return "connection";
  return "other";
}