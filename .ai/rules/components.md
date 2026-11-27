---
paths:
  - app/components/seo.tsx
---

# Components

## All page meta goes through the Seo component
Pages render meta through components/seo.tsx, which emits <title>/<meta>/<link> that React 19 hoists into <head>; prerender bakes them into the static HTML. Site defaults (name, canonical origin https://vmasdani.my.id, OG image) live in app/lib/site.ts, not in a request. robots.txt, sitemap.xml and sitemap.txt are prerendered resource routes (app/routes/*.ts) built from the blog posts + the tool registry; do not add static copies to public/.
