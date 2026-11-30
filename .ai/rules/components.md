---
paths:
  - src/lib/components/seo.svelte
---

# Components

## All page meta goes through the Seo component
Pages render meta through lib/components/seo.svelte, which emits <title>/<meta>/<link>/JSON-LD inside <svelte:head>; prerender bakes them into the static HTML. The canonical URL is site.url + page.url.pathname (from $app/state). Site defaults (name, canonical origin https://vmasdani.my.id, OG image) live in app/lib/site.ts, not in a request. robots.txt, sitemap.xml and sitemap.txt are prerendered `+server.ts` endpoints (src/routes/{robots.txt,sitemap.xml,sitemap.txt}/+server.ts, each with `export const prerender = true`) built from the blog posts + the tool registry; do not add static copies to static/.
