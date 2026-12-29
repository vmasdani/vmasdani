---
paths:
  - src/lib/components/seo.svelte
---

# Components

## All page meta goes through the Seo component
Pages render meta through lib/components/seo.svelte, which emits <title>/<meta>/<link>/JSON-LD inside <svelte:head>; prerender bakes them into the static HTML. The canonical URL is site.url + page.url.pathname (from $app/state). Site defaults (name, canonical origin https://vmasdani.my.id, OG image) live in app/lib/site.ts, not in a request. robots.txt, sitemap.xml and sitemap.txt are prerendered `+server.ts` endpoints (src/routes/{robots.txt,sitemap.xml,sitemap.txt}/+server.ts, each with `export const prerender = true`) built from the blog posts + the tool registry; do not add static copies to static/.

## Site icon is the brick, the share picture is og-image.png
The site icon is the brick of Noto Emoji (Google, github.com/googlefonts/noto-emoji `2D/svg/emoji_u1f9f1.svg`, image resources under the Apache License 2.0): static/icon.svg (browser tab), static/favicon.ico (16/32/48 px, for browsers that ask for it) and static/icon.png (180 px on white, apple-touch-icon), linked in src/app.html. It stands for simple, solid parts that things are built from. The default share picture (`site.image`) is static/og-image.png: link previews do not take an SVG. The game under /touring-fun links its own icon.
