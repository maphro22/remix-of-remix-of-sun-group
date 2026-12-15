import { createFileRoute } from "@tanstack/react-router";
import { articleCoverUrl, fetchArticleCover, safeCoverSource } from "@/lib/article-media";
import { INDEPENDENT_BACKEND } from "@/lib/backend-settings";

async function handle({ request, params }: { request: Request; params: { slug: string } }) {
  const fail = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  if (!/^[a-zA-Z0-9-]{1,120}$/.test(params.slug)) return fail(404);
  const widthValue = new URL(request.url).searchParams.get("width") ?? "1200";
  if (!["600", "1200"].includes(widthValue)) return fail(400);
  try {
    const { publicClient } = await import("@/lib/supabase-public");
    const { backendConfig } = await import("@/lib/backend-proxy");
    const { data: article, error } = await publicClient().from("articles").select("cover_url,cover_link,updated_at").eq("slug", params.slug).eq("status", "published").maybeSingle();
    if (error) { console.error("Article image lookup failed", error.code); return fail(503); }
    if (!article?.cover_url || !article.cover_link) return fail(404);
    const source = safeCoverSource(article.cover_link, backendConfig().origin, INDEPENDENT_BACKEND.origin, process.env['LEGACY_ARTICLE_STORAGE_ORIGIN']);
    if (!source) return fail(404);
    const width = Number(widthValue);
    const key = new Request(new URL(articleCoverUrl(params.slug, article.updated_at, width), request.url));
    // Standard Cache API when available; otherwise browser/CDN cache headers still apply.
    const cacheStorage = (globalThis as typeof globalThis & { caches?: CacheStorage }).caches;
    const cache = cacheStorage ? await cacheStorage.open("published-article-covers-v1").catch(() => undefined) : undefined;
    const cached = await cache?.match(key).catch(() => undefined);
    if (cached) return request.method === "HEAD" ? new Response(null, { headers: cached.headers }) : cached;
    const image = await fetchArticleCover(source, width);
    let mime = image.headers.get("content-type") ?? "";
    if (!image.ok) { await image.body?.cancel(); return fail(image.status === 404 ? 404 : 502); }
    let body: BodyInit | null = image.body;
    // Files saved with an unusual extension (e.g. .JFI) come back as octet-stream: detect the real type from the first bytes.
    if (!/^image\//.test(mime)) {
      const bytes = new Uint8Array(await image.arrayBuffer());
      const hex = (n: number) => Array.from(bytes.slice(0, n)).map((b) => b.toString(16).padStart(2, "0")).join("");
      if (hex(3) === "ffd8ff") mime = "image/jpeg";
      else if (hex(4) === "89504e47") mime = "image/png";
      else if (hex(4) === "52494646" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP") mime = "image/webp";
      else if (new TextDecoder().decode(bytes.slice(0, 3)) === "GIF") mime = "image/gif";
      else return fail(502);
      body = bytes;
    }
    if (!/^image\/(jpeg|png|webp|avif|gif)(;|$)/.test(mime)) { await (body instanceof ReadableStream ? body.cancel() : undefined); return fail(502); }
    const response = new Response(body, { headers: {
      "Content-Type": mime, "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400", "X-Content-Type-Options": "nosniff",
    } });
    if (cache) await cache.put(key, response.clone()).catch(() => undefined);
    return request.method === "HEAD" ? new Response(null, { headers: response.headers }) : response;
  } catch (error) { console.error("Article image request failed", error instanceof Error ? error.name : "UnknownError"); return fail(503); }
}

export const Route = createFileRoute("/media/articles/$slug")({
  staticData: { sitemap: false },
  server: { handlers: { GET: handle, HEAD: handle } },
});