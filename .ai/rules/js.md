---
paths:
  - 'app/**'
---

# Js

## Public site = shadcn inset sidebar; / is the featured post, not a list
Pages use layouts/site-layout.tsx = SidebarProvider + SiteSidebar (inset, collapsible=icon) + SidebarInset. Mobile works via the ui/sidebar Sheet + the SidebarTrigger in the header; do NOT remove the trigger. SiteSidebar lists the Blog group (Home /, Blog /blog), the Utilities group (from the tool registry) and the social footer. Route map lives in app/routes.ts: / -> pages/home.tsx (featured 'welcome' post + map cards), /blog -> searchable list (client-side ?q= filter), /blog/:slug -> article, /tools and /tools/{slug} (one route per file in pages/tools), plus the crawler resource routes and a `*` not-found page.

## Data comes from build-time loaders, never fetch-to-own-server
Route `loader`s run only during prerender (ssr: false), so they may read the blog through lib/posts.server.ts (import.meta.glob of /blog/*.md). Components read them with useLoaderData. Keep `window`/`localStorage` access out of module scope (pages are rendered in Node first); the theme is applied pre-paint by the inline script in root.tsx.
