import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Briefcase, FileText, Languages, Menu, Newspaper, Phone, X } from "lucide-react";
import { content, type Lang } from "@/lib/sungroup-content";
import type { SitePath } from "@/components/site/SiteShell";
import { cn } from "@/lib/utils";

/** One slot of the bottom bar: icon on top, short label below. */
const tabClass = (active: boolean) =>
  cn(
    "flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 text-[11px] leading-none transition-colors",
    active ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-secondary/60",
  );

/** Row inside the "all sections" sheet. */
const sheetClass = (active: boolean) =>
  cn(
    "flex min-h-11 min-w-0 items-center gap-2 rounded-2xl px-3 text-sm transition-colors hover:bg-secondary",
    active ? "bg-secondary font-medium text-primary" : "text-foreground",
  );

/**
 * Sticky bottom navigation for phones: the main sections, a one-tap call to the
 * Tehran office and a sheet with the remaining sections. Hidden from md up,
 * where the header pill already carries the full menu.
 */
export function MobileTabBar({ lang, current }: { lang: Lang; current: SitePath }) {
  const t = content[lang];
  const other: Lang = lang === "fa" ? "en" : "fa";
  const [moreOpen, setMoreOpen] = useState(false);
  const search = lang === "en" ? { lang: "en" as const } : {};
  const otherSearch = other === "en" ? { lang: "en" as const } : {};
  const tehran = t.offices[0];
  const moreActive =
    moreOpen || current === "/group" || current === "/about" || current === "/track" || current === "/auth";

  // Leaving the page always closes the sheet.
  useEffect(() => {
    setMoreOpen(false);
  }, [current]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  return (
    <div className="sticky bottom-0 z-50 md:hidden">
      {moreOpen && (
        <button
          type="button"
          aria-label={t.mobileNav.close}
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 -z-10 bg-inverse/40"
        />
      )}
      <div className="mx-auto max-w-7xl px-3 pb-safe">
        {moreOpen && (
          <nav
            aria-label={t.mobileNav.moreTitle}
            className="mb-2 grid grid-cols-2 gap-1 rounded-3xl border border-border bg-card p-2 shadow-soft"
          >
            <Link to="/group" search={search} onClick={() => setMoreOpen(false)} className={sheetClass(current === "/group")}>
              {t.nav[1]}
            </Link>
            <Link to="/about" search={search} onClick={() => setMoreOpen(false)} className={sheetClass(current === "/about")}>
              {t.nav[2]}
            </Link>
            <Link to="/track" search={search} onClick={() => setMoreOpen(false)} className={sheetClass(current === "/track")}>
              {t.footerLinks.track}
            </Link>
            <Link to="/auth" search={search} onClick={() => setMoreOpen(false)} className={sheetClass(current === "/auth")}>
              {t.footerLinks.team}
            </Link>
            <Link to={current} search={otherSearch} className={sheetClass(false)}>
              <Languages className="size-4 shrink-0" />
              <span dir="ltr">{other === "en" ? "EN" : "FA"}</span>
            </Link>
          </nav>
        )}

        <nav
          aria-label={t.mobileNav.bar}
          className="grid grid-cols-5 items-center gap-0.5 rounded-3xl border border-border bg-card/95 p-1.5 shadow-soft backdrop-blur-md"
        >
          <Link
            to="/services"
            search={search}
            aria-current={current === "/services" ? "page" : undefined}
            className={tabClass(current === "/services")}
          >
            <Briefcase className="size-5 shrink-0" />
            <span className="truncate">{t.mobileNav.services}</span>
          </Link>

          <Link
            to="/insights"
            search={search}
            aria-current={current === "/insights" ? "page" : undefined}
            className={tabClass(current === "/insights")}
          >
            <Newspaper className="size-5 shrink-0" />
            <span className="truncate">{t.mobileNav.news}</span>
          </Link>

          <Link
            to="/contact"
            search={search}
            aria-current={current === "/contact" ? "page" : undefined}
            className="flex min-w-0 -translate-y-2 flex-col items-center gap-1 text-[11px] leading-none"
          >
            <span
              className={cn(
                "grid size-14 shrink-0 place-items-center rounded-full shadow-soft ring-4 ring-background transition-colors",
                current === "/contact" ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground",
              )}
            >
              <FileText className="size-6" />
            </span>
            <span className="truncate">{t.mobileNav.inquiry}</span>
          </Link>

          {tehran && (
            <a href={`tel:${tehran.tel}`} className={tabClass(false)}>
              <Phone className="size-5 shrink-0" />
              <span className="truncate">{t.mobileNav.call}</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => setMoreOpen((open) => !open)}
            aria-expanded={moreOpen}
            aria-label={moreOpen ? t.mobileNav.close : t.mobileNav.moreTitle}
            className={cn(tabClass(moreActive), "border-0 bg-transparent font-sans")}
          >
            {moreOpen ? <X className="size-5 shrink-0" /> : <Menu className="size-5 shrink-0" />}
            <span className="truncate">{moreOpen ? t.mobileNav.close : t.mobileNav.more}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
