# vmasdani.my.id

Static personal site: a Markdown blog plus browser-only utilities. React 19 + React Router v7 (framework mode, `ssr: false`, everything prerendered), Tailwind v4 + shadcn/ui, deployed as an assets-only Cloudflare Worker. There is no backend, database or PHP.

## Project rules

Area rules live in `.ai/rules` (settled decisions and non-obvious traps). Before editing, open `.ai/rules/index.md`, read every rule file whose globs cover the paths in scope, and `grep -rin 'keyword' .ai/rules` for anything a path match misses. Record new durable decisions there, in the matching file.

## Layout

- `app/` — React Router app (`root.tsx`, `routes.ts`, `pages/`, `components/`, `layouts/`, `lib/`, `routes/` resource routes).
- `blog/*.md` — posts (YAML front matter), parsed at build time.
- `public/` — static files copied as-is.
- `react-router.config.ts` — prerender list; `cloudflare.config.ts` — Worker name, assets handling, route.

## Commands

- `bun install`, `bun run dev`, `bun run build` (output: `build/client`), `bun run test` (Vitest), `bun run lint`, `bun run format`, `bun run typecheck`.
- Deploy: `./build.sh` (`--dry-run` to validate). Uses the global `cf` CLI on Node with the `vmasdani` auth profile.

## Conventions

- Bun only (no npm/npx, no package-lock.json). Ask before adding or removing dependencies.
- New tool: registry entry in `app/lib/tools.ts` + page `app/pages/tools/{slug}.tsx` (routes and sitemap pick it up) + pure logic in `app/lib/*.ts` with a colocated `*.test.ts`.
- Test every change with a Vitest test next to the code; run the narrowest test file, then `bun run test`.
- Tools never call our own server. Use browser APIs or public CORS-enabled services; ML models load from their upstream CDNs.
- Be concise in replies.
