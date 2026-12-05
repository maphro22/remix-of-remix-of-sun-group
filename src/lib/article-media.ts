export const LEGACY_COVER_ORIGIN = "https://c--0e045aa4-8b83-43af-a058-d6b32630babc-prod.lovable.cloud";

export function articleCoverUrl(slug: string, version: string, width = 1200) {
  return `/media/articles/${encodeURIComponent(slug)}?v=${encodeURIComponent(version)}&width=${width}`;
}

export function safeCoverSource(value: string, backendOrigin: string, legacyOrigin = LEGACY_COVER_ORIGIN) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || ![backendOrigin, legacyOrigin].includes(url.origin)) return null;
    if (!url.pathname.startsWith("/storage/v1/object/sign/article-covers/") || !url.searchParams.get("token")) return null;
    return url;
  } catch { return null; }
}

export function optimizedCoverSource(source: URL, width: number) {
  const url = new URL(source);
  url.pathname = url.pathname.replace("/storage/v1/object/sign/", "/storage/v1/render/image/sign/");
  url.searchParams.set("width", String(width));
  url.searchParams.set("quality", "75");
  url.searchParams.set("resize", "contain");
  return url;
}

export async function fetchArticleCover(source: URL, width: number, upstreamFetch: typeof fetch = fetch) {
  const options = { redirect: "error" as const, signal: AbortSignal.timeout(25000), headers: { Accept: "image/webp,image/jpeg,image/png" } };
  // Image transforms may not be enabled on a legacy bucket. Preserve availability in that case.
  const optimized = await upstreamFetch(optimizedCoverSource(source, width), options).catch(() => null);
  if (optimized?.ok && optimized.headers.get("content-type")?.startsWith("image/")) return optimized;
  if (optimized?.body) await optimized.body.cancel();
  return upstreamFetch(source, { ...options, signal: AbortSignal.timeout(25000) });
}