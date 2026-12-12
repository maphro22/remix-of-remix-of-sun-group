import { lazy, Suspense } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Instagram, FileSignature, Globe2, Handshake, MapPin, PackageCheck, SearchCheck, Truck } from "lucide-react";
import hero from "@/assets/hero-shipping.jpg";
import { IntroSplash, useIntroState } from "@/components/site/IntroSplash";
import { langSearch, SiteShell } from "@/components/site/SiteShell";
import { listArticles } from "@/lib/articles.functions";
import { pageHead } from "@/lib/seo";
import { content, parseLang, type Lang } from "@/lib/sungroup-content";

const ArticleCard = lazy(() => import("@/components/site/ArticleCard").then((m) => ({ default: m.ArticleCard })));
const ContactBlock = lazy(() => import("@/components/site/ContactBlock").then((m) => ({ default: m.ContactBlock })));
// The home page must never fail because of the articles block: on error it simply hides.
const latestArticlesQuery = (lang: Lang) =>
  queryOptions({
    queryKey: ["articles", lang, "home"],
    queryFn: () => listArticles({ data: { lang, limit: 3 } }).catch(() => []),
  });

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  validateSearch: parseLang,
  loaderDeps: ({ search }) => ({ lang: search.lang ?? "fa" }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(latestArticlesQuery(deps.lang)),
  head: ({ match }) => {
    const lang = match.search.lang ?? "fa";
    return pageHead("home", "/", lang);
  },
  component: HomePage,
});

const icons = [Handshake, SearchCheck, Globe2, PackageCheck, Truck, FileSignature];

// Stat cell borders: 2x2 grid on phones, one row of four from tablet up.
const statBorders = [
  "",
  "border-s",
  "border-t sm:border-t-0 sm:border-s",
  "border-s border-t sm:border-t-0",
];

function HomePage() {
  const lang = Route.useSearch().lang ?? "fa";
  const t = content[lang];
  const intro = useIntroState();
  const [titleBefore, titleAfter] = t.hero.title.split(t.hero.titleAccent);

  return (
    <SiteShell lang={lang} current="/">
      {intro.playing && <IntroSplash onDone={intro.done} />}

      {/* Hero: one dark photo panel holding headline, actions and key figures. */}
      <section
        style={{ ["--intro" as string]: intro.playing ? "1.35s" : "0s" }}
        className="relative isolate w-full pt-4 sm:pt-6"
      >
        <div aria-hidden className="hero-ambient-veil pointer-events-none absolute inset-x-0 top-0 bottom-[-6rem] -z-10 hidden overflow-hidden lg:block">
          <img src={hero} alt="" className="hero-ambient size-full scale-125 object-cover opacity-45 blur-3xl saturate-150" />
        </div>
        <div className="mx-auto max-w-7xl px-3 sm:px-6">
        <div className="hero-open relative isolate flex min-h-[calc(100svh-9.5rem)] flex-col overflow-hidden rounded-[2rem] bg-inverse text-inverse-foreground shadow-soft sm:min-h-[clamp(560px,calc(100svh-8rem),920px)]">
          <img
            src={hero}
            alt=""
            width={1920}
            height={1200}
            className="hero-photo absolute inset-0 -z-20 size-full object-cover object-[62%_center]"
          />
          <div className="absolute inset-0 -z-10 bg-hero-overlay" />

          <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-2 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-8 lg:px-12">
            <span
              style={{ ["--d" as string]: "0ms" }}
              className="animate-rise rounded-full border border-inverse-foreground/20 bg-inverse/35 px-3.5 py-1.5 text-xs font-medium backdrop-blur-md"
            >
              {t.hero.eyebrow}
            </span>
            <span
              style={{ ["--d" as string]: "80ms" }}
              className="animate-rise inline-flex items-center gap-1.5 text-xs font-medium text-inverse-foreground/80"
            >
              <MapPin className="size-3.5 text-highlight" />
              {t.countries.join(" · ")}
            </span>
          </div>

          <div className="mx-auto mt-auto w-full max-w-7xl px-5 pb-7 sm:px-8 sm:pb-10 lg:px-12 lg:pb-12">
            <h1
              style={{ ["--d" as string]: "120ms" }}
              className={`animate-rise hero-on-dark max-w-4xl font-display font-semibold ${
                lang === "fa"
                  ? "text-[2.1rem] leading-[1.35] sm:text-5xl sm:leading-[1.3] lg:text-6xl xl:text-[4.25rem]"
                  : "text-[2.1rem] leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl xl:text-7xl"
              }`}
            >
              {titleBefore}
              <span className="whitespace-nowrap text-highlight">{t.hero.titleAccent}</span>
              {titleAfter}
            </h1>
            <p
              style={{ ["--d" as string]: "240ms" }}
              className="animate-rise hero-on-dark mt-4 max-w-xl text-sm leading-relaxed text-inverse-foreground/80 sm:mt-6 sm:text-lg"
            >
              {t.hero.sub}
            </p>
            <div
              style={{ ["--d" as string]: "360ms" }}
              className="animate-rise mt-6 grid grid-cols-2 gap-2 sm:mt-8 sm:flex sm:gap-3"
            >
              <Link
                to="/contact"
                search={langSearch(lang)}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:-translate-y-0.5 hover:bg-accent sm:px-7 sm:py-4"
              >
                {t.hero.primary}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
              </Link>
              <Link
                to="/"
                hash="group"
                search={langSearch(lang)}
                className="inline-flex items-center justify-center rounded-full border border-inverse-foreground/30 bg-inverse-foreground/10 px-4 py-3.5 text-sm font-semibold backdrop-blur-md transition-colors hover:bg-inverse-foreground/20 sm:px-7 sm:py-4"
              >
                {t.hero.secondary}
              </Link>
            </div>
          </div>

          <dl className="relative grid grid-cols-2 border-t border-inverse-foreground/15 bg-inverse/45 backdrop-blur-md sm:grid-cols-4">
            <span className="hero-line absolute inset-x-0 -top-px h-px origin-left bg-highlight rtl:origin-right" />
            {t.stats.map((s, i) => (
              <div
                key={s.label}
                style={{ ["--d" as string]: `${480 + i * 90}ms` }}
                className={`animate-rise flex flex-col-reverse border-inverse-foreground/15 px-5 py-4 sm:px-8 sm:py-6 lg:px-12 ${statBorders[i] ?? ""}`}
              >
                <dt className="mt-1 text-xs leading-relaxed text-inverse-foreground/70 sm:text-sm">{s.label}</dt>
                <dd className="font-display text-2xl font-semibold sm:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-7xl px-6 py-16 md:py-24">
        <div className="text-center">
          <h2 className="font-display text-3xl font-semibold sm:text-4xl">{t.servicesTitle}</h2>
          <p className="mt-3 text-muted-foreground">{t.servicesSub}</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {t.services.map((s, i) => {
            const Icon = icons[i] ?? Handshake;
            return (
              <article key={s.title} className="rounded-3xl bg-card p-6 transition-shadow hover:shadow-soft sm:p-7">
                <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-4 text-lg font-semibold sm:mt-6">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </article>
            );
          })}
        </div>
        <div className="mt-10 text-center">
          <Link
            to="/services"
            search={langSearch(lang)}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-3 text-sm font-semibold transition-colors hover:bg-secondary"
          >
            {t.allServices}
            <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
      </section>

      {/* Process */}
      <section className="mx-auto max-w-7xl px-6">
        <div className="rounded-3xl bg-inverse px-6 py-10 text-inverse-foreground md:px-14 md:py-14">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">{t.processTitle}</h2>
          <ol className="mt-8 flex flex-wrap gap-2 sm:mt-10 sm:gap-3">
            {t.process.map((p, i) => (
              <li key={p} className="flex items-center gap-3 rounded-full bg-inverse-foreground/10 py-2 pe-5 ps-2">
                <span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground" dir="ltr">
                  {i + 1}
                </span>
                {p}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Group */}
      <section id="group" className="mx-auto max-w-7xl scroll-mt-6 px-6 py-16 md:py-24">
        <div className="grid items-start gap-12 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">{t.groupTitle}</h2>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">{t.about}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {t.companies.map((c) => (
              <div key={c.name} className="rounded-2xl border border-border bg-card p-5">
                <h3 className="font-semibold">{c.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{c.field}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Suspense fallback={<div className="mx-auto max-w-7xl px-6 pb-16"><div className="h-64 animate-pulse rounded-3xl bg-card" /></div>}>
        <LatestArticles lang={lang} />
      </Suspense>

      <Suspense fallback={<div className="mx-auto max-w-7xl px-6 pb-16"><div className="h-40 animate-pulse rounded-3xl bg-card" /></div>}>
        <ContactBlock lang={lang} />
      </Suspense>
    </SiteShell>
  );
}

function LatestArticles({ lang }: { lang: Lang }) {
  const t = content[lang].insights;
  const ig = content[lang].instagram;
  const { data } = useSuspenseQuery(latestArticlesQuery(lang));
  if (data.length === 0) return null;
  return (
    <section className="mx-auto max-w-7xl px-6 pb-16 md:pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">{t.eyebrow}</p>
          <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{t.homeTitle}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={ig.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold"
          >
            <Instagram className="size-4 text-primary" />
            <span dir="ltr">{ig.handle}</span>
          </a>
          <Link
            to="/insights"
            search={langSearch(lang)}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            {t.homeAll}
            <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {data.map((a) => (
          <ArticleCard key={a.slug} lang={lang} a={a} />
        ))}
      </div>
    </section>
  );
}
