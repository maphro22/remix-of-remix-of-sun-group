import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { ArrowRight, Instagram, Languages } from "lucide-react";
import { SiteShell, langSearch } from "@/components/site/SiteShell";
import { getArticle } from "@/lib/articles.functions";
import { breadcrumbJsonLd, jsonLdScript, OG_LOCALE, ORG_ID, pageUrl } from "@/lib/seo";
import { content, parseLang, type Lang } from "@/lib/sungroup-content";

export const Route = createFileRoute("/insights/$slug")({
  staticData: { sitemap: true },
  validateSearch: parseLang,
  loaderDeps: ({ search }) => ({ lang: search.lang }),
  loader: async ({ params, deps }) => {
    const a = await getArticle({ data: { slug: params.slug } });
    if (!a) throw notFound();
    // The article decides the page language: fix a missing or wrong ?lang.
    const want = a.lang === "en" ? "en" : undefined;
    if (deps.lang !== want) throw redirect({ to: "/insights/$slug", params, search: want ? { lang: "en" } : {}, replace: true });
    return a;
  },
  head: ({ loaderData: a }) => {
    if (!a) return { meta: [{ title: "SUNGROUP" }, { name: "robots", content: "noindex" }] };
    const lang: Lang = a.lang === "en" ? "en" : "fa";
    const t = content[lang];
    const url = pageUrl(`/insights/${encodeURIComponent(a.slug)}`, lang);
    const title = `${a.title} | SUNGROUP`;
    return {
      meta: [
        { title },
        { name: "description", content: a.excerpt },
        { property: "og:title", content: a.title },
        { property: "og:description", content: a.excerpt },
        { property: "og:url", content: url },
        { property: "og:type", content: "article" },
        { property: "og:locale", content: OG_LOCALE[lang] },
        { property: "article:section", content: t.insights.categories[a.category] },
        ...(a.publishedAt ? [{ property: "article:published_time", content: a.publishedAt }] : []),
        { property: "article:modified_time", content: a.updatedAt },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: a.title },
        { name: "twitter:description", content: a.excerpt },
      ],
      links: [
        { rel: "canonical", href: url },
        { rel: "alternate", hrefLang: lang, href: url },
        ...(a.translation
          ? [{ rel: "alternate", hrefLang: a.translation.lang, href: pageUrl(`/insights/${encodeURIComponent(a.translation.slug)}`, a.translation.lang) }]
          : []),
        {
          rel: "alternate",
          hrefLang: "x-default",
          href: lang === "fa" || !a.translation ? url : pageUrl(`/insights/${encodeURIComponent(a.translation.slug)}`, "fa"),
        },
      ],
      scripts: [
        jsonLdScript({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: a.title,
          description: a.excerpt,
          inLanguage: lang,
          articleSection: t.insights.categories[a.category],
          ...(a.coverUrl ? { image: [a.coverUrl] } : {}),
          ...(a.publishedAt ? { datePublished: a.publishedAt } : {}),
          dateModified: a.updatedAt,
          author: { "@id": ORG_ID },
          publisher: { "@id": ORG_ID },
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          url,
        }),
        jsonLdScript(
          breadcrumbJsonLd(lang, [
            { name: t.seo.pages.insights.title, url: pageUrl("/insights", lang) },
            { name: a.title, url },
          ]),
        ),
      ],
    };
  },
  errorComponent: () => <p role="alert" className="p-10">{content.fa.insights.loadError}</p>,
  notFoundComponent: () => <p className="p-10">{content.fa.insights.notFound}</p>,
  component: ArticlePage,
});

function ArticlePage() {
  const a = Route.useLoaderData();
  const lang: Lang = a.lang === "en" ? "en" : "fa";
  const t = content[lang];
  const alt = a.translation;
  return (
    <SiteShell lang={lang} current="/insights" altArticle={alt?.slug ?? null}>
      <article className="mx-auto max-w-3xl px-6 py-12">
        <Link to="/insights" search={langSearch(lang)} className="text-sm text-primary">{t.insights.back}</Link>
        <p className="mt-6 text-sm font-semibold text-primary">{t.insights.categories[a.category]}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{a.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{a.excerpt}</p>
        {alt && (
          <aside
            lang={alt.lang}
            dir={alt.lang === "en" ? "ltr" : "rtl"}
            className="mt-6 flex flex-col gap-4 rounded-3xl border border-border bg-secondary/60 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-primary">
                <Languages className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{t.insights.altTitle}</p>
                <p className="mt-1 font-semibold">{alt.title}</p>
              </div>
            </div>
            <Link
              to="/insights/$slug"
              params={{ slug: alt.slug }}
              search={langSearch(alt.lang)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              {t.insights.altCta}
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          </aside>
        )}
        {a.coverUrl && <img src={a.coverUrl} alt="" decoding="async" className="mt-8 w-full rounded-3xl object-cover" />}
        <div className="mt-8 space-y-4 leading-loose">
          {a.body.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <div className="mt-12 rounded-3xl bg-inverse p-8 text-inverse-foreground">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><Instagram className="size-5" />{t.insights.igTitle}</h2>
          <p className="mt-2 opacity-80">{t.insights.igSub}</p>
          <a href={a.instagramUrl ?? t.instagram.url} target="_blank" rel="noreferrer" className="mt-5 inline-flex rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground">
            {a.instagramUrl ? t.insights.igCta : t.insights.igFollow}
          </a>
        </div>
      </article>
    </SiteShell>
  );
}
