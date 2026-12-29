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

## Touring Fun is a submodule copied into build/ by build.sh, not a route
The game (github.com/vmasdani/touring-fun, plain three.js, no build step, about 155 MB of models and textures) is the git submodule `games/touring-fun`. It is not in `static/` and not a SvelteKit route: build.sh copies `index.html`, `jalan-desa/src`, `jalan-desa/assets`, `assets/textures` and the credits into `build/touring-fun/` after `bun run build`, and rewrites the page's `<base href="/jalan-desa/">` to `/touring-fun/jalan-desa/` (the game's own page is written for the site root; with `drop-trailing-slash` it is served at /touring-fun, so a relative base would not work). CI runs only `bun run build` without submodules, so nothing in `src/` may import from `games/`. Links to the game need `rel="external"` (the prerender crawl would otherwise fail on a page that does not exist yet). No R2: the largest file is about 5 MB, far below the 25 MiB limit of Worker static assets. To publish a new version of the game: `git submodule update --remote games/touring-fun`, commit, `./build.sh`. The credits must stay next to the game (CC BY models, one CC BY-NC model: the game may not be sold). The game installs as an app: build.sh copies its service worker to /touring-fun/sw.js, beside index.html, because a service worker rules only its own folder and below. The page itself is /touring-fun without the last slash (drop-trailing-slash), outside that folder, so build.sh also writes `/touring-fun` into the manifest's id, start_url and scope and appends `Service-Worker-Allowed: /touring-fun` for that file to build/_headers; without both, an installed window shows an address bar and the game has no offline copy. That worker keeps files only in stores named `touring-fun-*` and never touches /touring-fun/stats or the rest of the site.
