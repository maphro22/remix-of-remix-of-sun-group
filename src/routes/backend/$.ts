import { createFileRoute } from "@tanstack/react-router";
import { backendConfig, proxyBackend } from "@/lib/backend-proxy";

async function handle({ request }: { request: Request }) {
  try { return await proxyBackend(request, backendConfig()); }
  catch { return Response.json({ code: "backend_configuration", message: "Backend is not configured" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}

export const Route = createFileRoute("/backend/$")({
  staticData: { sitemap: false },
  server: { handlers: { GET: handle, HEAD: handle, POST: handle, PUT: handle, PATCH: handle, DELETE: handle } },
});