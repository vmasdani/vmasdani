---
paths:
  - build.sh
  - cloudflare.config.ts
  - vite.config.ts
---

# General

## Static site on an assets-only Cloudflare Worker, no backend
There is no server runtime: SvelteKit 3 with adapter-static (config lives in the `sveltekit()` plugin call in vite.config.ts; svelte.config.js is not supported in Kit 3) prerenders every page, post and crawler file into build/ (root +layout.ts sets `prerender = true`; `prerender.entries: ['*', '/404']`), and `cf deploy build` uploads it as an assets-only Worker named `vmasdani` (account vmasdani@proton.me; `cf auth activate vmasdani .` binds the profile). Do not add server endpoints; anything dynamic must run in the browser or call a public CORS-enabled service. Routes are written as `name.html` (trailingSlash 'never'); `htmlHandling: 'drop-trailing-slash'` serves /x from x.html and keeps canonical URLs slash-free. 404s come from the prerendered src/routes/(site)/404 page (build/404.html) via `notFoundHandling: '404-page'`, so `paths.relative` is false: relative asset URLs would break when 404.html is served at a nested path. A link to a missing page fails the build (prerender crawl).

## Use a Worker route, never a custom domain, for vmasdani.my.id
The site is attached with a fetch trigger `vmasdani.my.id/*` on the existing proxied apex A record. A custom domain would require deleting that A record, which the `*.vmasdani.my.id` wildcard CNAME and the idcloudhost mailbox setup depend on (mail goes to MX 10 mx.idcloudhost.com; webmail/cpanel subdomains must keep resolving to the origin IP 103.76.121.148). Never touch the zone's A/MX/TXT records as part of a deploy.

## cf runs on Node; everything else on Bun
Use `bun install`, `bun run <script>` and `bunx`; never npm/npx, and do not commit a package-lock.json. bunfig.toml forces scripts/bins onto the Bun runtime, so `bun run build` (vite build + prerender) runs on Bun, but cf cannot load cloudflare.config.ts on Bun, so build.sh calls the global `cf` from PATH (Node) after `bun run build`. Use the cf CLI (not Wrangler) and do not add a wrangler config.
