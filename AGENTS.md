<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules

- Bundle variable font files through local Fontsource CSS imports in the global stylesheet, so font assets are served by the app with all required language subsets and weights.

- All pages share one bilingual copy file (`src/lib/sungroup-content.ts`); pages never hardcode copy, so FA/EN and content edits stay in sync.
- Brand colors live as semantic tokens in `:root` of `src/styles.css`; components only use token utilities so the palette can change in one place.
- Every page wraps its content in `SiteShell` (`src/components/site/`) for the shared header, nav, language toggle and footer, so navigation stays consistent.
- Shared mobile navigation uses a width-constrained grid of visible links instead of a horizontal scroller, keeping every section accessible without overflow in either language.
- Retired sample URLs (`/sun`, `/holding`, `/global`) are kept as redirects to `/` so old shared links keep working.
- Language is carried in the `?lang=en` search param (Persian/RTL is the default); pages use logical spacing (and the `rtl:` variant follows the nearest `dir`) (`ps/pe/start/end`) so both directions work.
- The home intro (`IntroSplash`) is pure CSS on one shared timeline with the hero (`--intro` offset) and plays once per full page load, so it starts before hydration and never replays on in-app navigation.

- Article cover photos are served via a long-lived signed link saved on the article (`cover_link`) when the team saves it; the `article-covers` bucket stays team-only because public buckets are blocked in this workspace.
- Browser backend HTTP calls use a narrowly scoped same-origin transport at `/backend/*`; generated clients remain unchanged and the upstream publishable key plus caller bearer retain the existing access checks.
- Backend selection is shared by same-origin proxy and server public reads: the production custom-domain hostname selects its independent public configuration while the managed preview retains its own backend, preventing cross-project key mixing.
- Published article images use `/media/articles/:slug` with versioned, width-bounded cache keys; only published rows and explicitly trusted signed cover origins are eligible, and unsupported upstream resizing falls back to the original.
- New article cover uploads are resized and encoded as WebP in the browser only when this reduces file size; originals remain the fallback for unsupported formats so upload compatibility is preserved.
- Public page head tags (title, description, canonical, hreflang fa/en/x-default, Open Graph, Twitter, JSON-LD) come from `src/lib/seo.ts` with copy in `content[lang].seo`, so every page and language stays consistent.
- Every route declares `staticData.sitemap`; `/sitemap.xml` derives bilingual page URLs from the router plus published articles, and `/llms.txt` summarises the company for AI assistants from the shared copy.
- Bilingual article twins are paired by slug (`x` ↔ `x-en`, legacy `x-`) via `src/lib/article-slug.ts`; the article's own `lang` sets page language and mismatched `?lang` redirects, so no extra DB column is needed.
