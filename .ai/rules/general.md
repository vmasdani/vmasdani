---
paths:
  - build.sh
  - cloudflare.config.ts
  - react-router.config.ts
---

# General

## Static site on an assets-only Cloudflare Worker, no backend
There is no server runtime: React Router v7 (framework mode, `ssr: false` + `prerender`) renders every page, post and crawler file into build/client, and `cf deploy build/client` uploads it as an assets-only Worker named `vmasdani` (account vmasdani@proton.me; `cf auth activate vmasdani .` binds the profile). Do not add server endpoints; anything dynamic must run in the browser or call a public CORS-enabled service. 404s are served from build/client/404.html (copied from the prerendered /404 by `bun run build`) via `notFoundHandling: '404-page'`; `htmlHandling: 'drop-trailing-slash'` keeps canonical URLs slash-free.

## Use a Worker route, never a custom domain, for vmasdani.my.id
The site is attached with a fetch trigger `vmasdani.my.id/*` on the existing proxied apex A record. A custom domain would require deleting that A record, which the `*.vmasdani.my.id` wildcard CNAME and the idcloudhost mailbox setup depend on (mail goes to MX 10 mx.idcloudhost.com; webmail/cpanel subdomains must keep resolving to the origin IP 103.76.121.148). Never touch the zone's A/MX/TXT records as part of a deploy.

## cf runs on Node; everything else on Bun
Use `bun install`, `bun run <script>` and `bunx`; never npm/npx, and do not commit a package-lock.json. bunfig.toml forces scripts/bins onto the Bun runtime, but cf cannot load cloudflare.config.ts on Bun, so build.sh calls the global `cf` from PATH (Node) after `bun run build`. Use the cf CLI (not Wrangler) and do not add a wrangler config.
