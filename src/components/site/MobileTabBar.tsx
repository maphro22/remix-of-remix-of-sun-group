import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Briefcase, Building2, ChevronLeft, FileText, Info, Menu, Newspaper, PackageSearch, Phone, X } from "lucide-react";
import { content, type Lang } from "@/lib/sungroup-content";
import type { SitePath } from "@/components/site/SiteShell";
import { cn } from "@/lib/utils";

/** One slot of the bottom bar: icon on top, short label below. */
const tabClass = (active: boolean) =>
  cn(
    "flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[10px] leading-none transition-colors",
    active ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-secondary/60",
  );

/** Row inside the "all sections" sheet. */
const sheetClass = (active: boolean) =>
  cn(
    "flex min-h-12 min-w-0 items-center gap-3 rounded-2xl px-3 text-sm transition-colors hover:bg-secondary animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300",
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
    moreOpen || current === "/group" || current === "/about" || current === "/track";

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
    <>
    {/* Spacer so page ends never hide behind the fixed bar. */}
    <div aria-hidden className="h-20 md:hidden" />
    <div className="fixed inset-x-0 bottom-0 z-50 md:hidden">
      {moreOpen && (
        <button
          type="button"
          aria-label={t.mobileNav.close}
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 -z-10 bg-inverse/40 animate-in fade-in duration-300"
        />
      )}
      <div className="mx-auto max-w-7xl px-3 pb-safe">
        {moreOpen && (
          <nav
            aria-label={t.mobileNav.moreTitle}
            className="mb-2 flex flex-col gap-0.5 rounded-3xl border border-border bg-card p-2 shadow-soft animate-in fade-in slide-in-from-bottom-4 zoom-in-95 duration-300 ease-out"
          >
            {(
              [
                { to: "/group", label: t.nav[1], Icon: Building2 },
                { to: "/about", label: t.nav[2], Icon: Info },
                { to: "/track", label: t.footerLinks.track, Icon: PackageSearch },
              ] as const
            ).map(({ to, label, Icon }, i) => (
              <Link
                key={to}
                to={to}
                search={search}
                onClick={() => setMoreOpen(false)}
                style={{ animationDelay: `${60 + i * 60}ms` }}
                className={sheetClass(current === to)}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <ChevronLeft className="size-4 shrink-0 text-muted-foreground ltr:rotate-180" />
              </Link>
            ))}
          </nav>
        )}

        <nav
          aria-label={t.mobileNav.bar}
          className="grid grid-cols-5 items-end gap-0.5 rounded-3xl border border-border bg-card/95 p-1 shadow-soft backdrop-blur-md"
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
            className="-mt-7 flex min-w-0 flex-col items-center gap-0.5 pb-1 text-[10px] leading-none"
          >
            <span
              className={cn(
                "grid size-13 shrink-0 place-items-center rounded-full shadow-lg ring-4 ring-background transition-colors",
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
    </>
  );
}
