import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { twinSlugs } from "@/lib/article-slug";
import { articleCoverUrl } from "@/lib/article-media";

export type ArticleCategory = "guide" | "news" | "market";
export type PublicArticle = {
  slug: string;
  lang: string;
  category: ArticleCategory;
  title: string;
  excerpt: string;
  body: string;
  coverUrl: string | null;
  instagramUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
};

type Row = Database["public"]["Tables"]["articles"]["Row"];

/** Covers are served via the long-lived private link the team creates on save; the folder itself is team-only. */
function toPublic(rows: Row[]): PublicArticle[] {
  return rows.map((r) => ({
    slug: r.slug,
    lang: r.lang,
    category: r.category,
    title: r.title,
    excerpt: r.excerpt,
    body: r.body,
    coverUrl: r.cover_url && r.cover_link ? articleCoverUrl(r.slug, r.updated_at) : null,
    instagramUrl: r.instagram_url,
    publishedAt: r.published_at,
    updatedAt: r.updated_at,
  }));
}

export const listArticles = createServerFn({ method: "GET" })
  .inputValidator(z.object({ lang: z.enum(["fa", "en"]), limit: z.number().int().min(1).max(60).default(30) }))
  .handler(async ({ data }) => {
    const { publicClient } = await import("@/lib/supabase-public");
    const { data: rows, error } = await publicClient()
      .from("articles")
      .select("*")
      .eq("status", "published")
      .eq("lang", data.lang)
      .order("published_at", { ascending: false })
      .limit(data.limit);
    if (error) { console.error("listArticles failed:", error); throw new Error("Could not load articles"); }
    return toPublic(rows ?? []);
  });

export const getArticle = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().min(1).max(120) }))
  .handler(async ({ data }) => {
    const { publicClient } = await import("@/lib/supabase-public");
    const { data: row, error } = await publicClient().from("articles").select("*").eq("status", "published").eq("slug", data.slug).maybeSingle();
    if (error) throw new Error("Could not load article");
    if (!row) return null;
    const article = toPublic([row])[0];
    if (!article) return null;
    // The same article in the other language, found by the slug pairing rule.
    const other = row.lang === "en" ? "fa" : "en";
    const candidates = twinSlugs(row.slug, row.lang);
    const { data: twins } = await publicClient().from("articles").select("slug, title").eq("status", "published").eq("lang", other).in("slug", candidates);
    const twin = candidates.map((s) => twins?.find((t) => t.slug === s)).find(Boolean);
    return { ...article, translation: twin ? { slug: twin.slug, title: twin.title, lang: other as "fa" | "en" } : null };
  });
