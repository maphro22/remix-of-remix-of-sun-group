/** Clean a slug typed in the team panel: lowercase, single dashes, no leading/trailing dashes. */
export function cleanSlug(raw: string) {
  return raw.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

/** Shared key of a Persian article and its English twin: "x" pairs with "x-en" (legacy "x-" too). */
export function pairBase(slug: string) {
  return slug.replace(/-en$/, "").replace(/-+$/, "");
}

/** Slugs the other-language version may have, best match first. */
export function twinSlugs(slug: string, lang: string) {
  const base = pairBase(slug);
  return lang === "en" ? [base] : [`${base}-en`, `${base}-`];
}
