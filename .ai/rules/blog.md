---
paths:
  - 'blog/**'
---

# Blog

## Posts are Markdown + YAML front matter, parsed at build time
Each blog/*.md file is a post; the slug is the filename minus its date/number prefix. Front matter is real YAML (parsed with `yaml` in src/lib/blog.ts) and the body is rendered by the escape-first renderer in src/lib/markdown.ts, all during SvelteKit prerender (+page.server.ts loads), so posts ship as static HTML. `draft: true` hides a post from listings, the sitemap and prerender.

## Blog infographics come from `infographic:` front matter
`infographic:` is a block list of `"EMOJI Short label"` items; normalizeInfographic splits each into emoji/label. Rendered by lib/components/post-infographic.svelte at the top of routes/(site)/blog/[slug]/+page.svelte and reused (first 3 points) as the home "map" card grid. The welcome post has none on purpose. Prefer HTML infographics over images (dark mode, responsive, tiny payload).

## Poster-style guides come from `guide:` front matter
A post may declare `guide:` (title, subtitle, columns[{tone: do|context|dont, title, subtitle, items[{icon, title, body, emphasis?, pointsLabel?, points?, note?{label,text}, tip?}]}], mentalModel[{icon,text}], motto). lib/components/post-guide.svelte renders it instead of the small infographic, with the Markdown essay below. Keep `infographic:` too: the home map cards still read it.

## Code blocks are highlighted at build time with Shiki
Fenced blocks with a language (```ts, ```sh, ```jsonc ...) are re-rendered by src/lib/highlight.server.ts (Shiki, github-light/github-dark as CSS variables; app.css picks by the .dark class). Only languages in its LANGUAGES list are highlighted; others (```text, no language) stay plain escaped code. Shiki runs only in prerender loads via lib/posts.server.ts getPosts() (`.server` files are server-only in SvelteKit), so never import it from client code. Keep each Markdown list item on one line: the renderer does not support wrapped/continuation list lines.
