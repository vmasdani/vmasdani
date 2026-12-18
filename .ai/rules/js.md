---
paths:
  - 'src/**'
---

# Js

## Svelte 5 runes + SvelteKit 3 idioms only
Use `$state`/`$derived`/`$effect`/`$props`, event attributes (`onclick`) and snippets; never `export let`, `$:`, `on:` directives, `createEventDispatcher` or svelte/store (`$app/stores` is removed in Kit 3: use `page` from `$app/state`). `$lib` is gone in Kit 3: import with `#lib/...` (package.json `imports`) and include the extension (`#lib/tools.ts`, `#lib/components/ui/button/index.ts`, `#lib/components/seo.svelte`). tsconfig must extend `$app/tsconfig` and keep `$app/types` in `types`, or `svelte-kit sync` fails. Reactive shared state lives in `*.svelte.ts` classes (lib/appearance.svelte.ts, lib/clipboard.svelte.ts, lib/speedtest.svelte.ts, ui/sidebar/context.svelte.ts).

## Public site = shadcn inset sidebar in the root layout; / is the featured post, not a list
src/routes/+layout.svelte = SidebarProvider + SiteSidebar (inset, collapsible=icon) + SidebarInset + header, so the shell stays mounted across navigations. Pages opt into the wide column by returning `wide: true` from their load (tools index, posts with a `guide:`). Mobile works via the ui/sidebar Sheet + the SidebarTrigger in the header; do NOT remove the trigger. SiteSidebar lists the Blog group (Home /, Blog /blog), the Utilities group (from the tool registry) and the social footer (lib/site.ts `social`). Routes: / (featured 'welcome' post + map cards), /blog (searchable list, client-side ?q= filter read only when `browser`), /blog/[slug] (`entries()` lists every post), /tools and /tools/{slug}, /404, plus the crawler `+server.ts` endpoints.

## Data comes from build-time loads, never fetch-to-own-server
`+page.server.ts` loads run only during prerender, so they may read the blog through lib/posts.server.ts (import.meta.glob of /blog/*.md); components read `data` from `$props()`. Component `<script>` top level runs in Node during prerender: keep `window`/`document`/`navigator`/`localStorage`/canvas/camera and heavy dynamic imports inside onMount, $effect or event handlers. Do not read `page.url.searchParams` during prerender (guard with `browser` from `$app/env`). The theme is applied pre-paint by the inline script in src/app.html.

## UI components are shadcn (radix-lyra look) ported onto bits-ui
src/lib/components/ui/* keep the exact class strings of the former shadcn/ui radix-lyra components; state variants (data-open, data-checked, data-active, data-horizontal...) come from src/shadcn.css, vendored from shadcn@4.23.0, and match bits-ui's data-state/data-orientation attributes. Floating content uses bits-ui CSS vars (--bits-select-content-available-height, --bits-select-anchor-width, ...). Select is one component: `<Select bind:value items={[{ value, label }]} />`. Button renders <a> when given `href` (replaces radix `asChild` + Link). Icons: phosphor-svelte only (same `*Icon` names as @phosphor-icons/react); `sveltePhosphorOptimize()` must stay after `sveltekit()` in vite.config.ts or the build fails parsing .svelte files.

## Portfolio demos: dark by default, own light/dark switch, per-demo accent
/portfolio/{demo} pages ignore the site appearance: they use `portfolio-appearance` in localStorage (default dark), applied pre-paint by the inline script in src/app.html (keep its regex in sync with isDemoPath in lib/portfolio/demo-theme.ts) and toggled by demoAppearance (lib/portfolio/demo-appearance.svelte.ts), which restores the site choice via appearance.reapply() on leave. The header hides AppearanceDropdown on demo routes. Accents are `[data-accent=blue|orange|green|red|violet]` blocks in app.css overriding --primary/--accent/--ring/--chart-*/--sidebar-primary; DemoShell puts data-accent on its wrapper (SSR) and on <html> while mounted so the sidebar and portalled popovers follow.
