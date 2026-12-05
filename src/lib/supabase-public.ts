import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { backendConfig } from "@/lib/backend-proxy";

/**
 * Server-side client with the public (publishable) key only — RLS and SECURITY DEFINER
 * functions decide what it may do. Falls back to the build-time VITE_ values so the site
 * also works on hosts (e.g. Cloudflare) where only the VITE_ variables are configured.
 * Call it inside server handlers.
 */
export function publicClient() {
  const { origin: url, key } = backendConfig();
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}
