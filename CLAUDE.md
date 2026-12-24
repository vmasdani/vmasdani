# vmasdani.my.id

Static personal site: a Markdown blog plus browser-only utilities. SvelteKit 3 + Svelte 5 (runes), adapter-static with every page prerendered, Tailwind v4 + shadcn-style components on bits-ui, deployed as an assets-only Cloudflare Worker. There is no backend, database or PHP.

## Project rules

Area rules live in `.ai/rules` (settled decisions and non-obvious traps). Before editing, open `.ai/rules/index.md`, read every rule file whose globs cover the paths in scope, and `grep -rin 'keyword' .ai/rules` for anything a path match misses. Record new durable decisions there, in the matching file.

## Layout

- `src/routes/` — SvelteKit routes (`(site)/+layout.svelte` blog/utilities shell, `(demo)/portfolio/{slug}/` standalone portfolio demo apps, `+page.svelte` pages, `+page.server.ts` build-time loads, `+server.ts` crawler files, `tools/{slug}/` one folder per tool).
- `src/lib/` — pure logic (`*.ts` + colocated `*.test.ts`), runes state (`*.svelte.ts`), `components/` (site components) and `components/ui/` (shadcn-style primitives).
- `blog/*.md` — posts (YAML front matter), parsed at build time.
- `static/` — static files copied as-is.
- `games/touring-fun` — git submodule: the game served at /touring-fun, copied into `build/` by `build.sh` (see `.ai/rules/general.md`).
- `vite.config.ts` — SvelteKit config (adapter, prerender), Tailwind and Vitest; `cloudflare.config.ts` — Worker name, assets handling, route.

## Commands

- `bun install`, `bun run dev`, `bun run build` (output: `build/`), `bun run test` (Vitest), `bun run lint`, `bun run format`, `bun run typecheck` (svelte-check).
- Deploy: `./build.sh` (`--dry-run` to validate). Uses the global `cf` CLI on Node with the `vmasdani` auth profile.

## Conventions

- Bun only (no npm/npx, no package-lock.json). Ask before adding or removing dependencies.
- Svelte 5 runes only (`$state`, `$derived`, `$effect`, `$props`, `onclick`, snippets). Never `export let`, `$:`, `on:click`, `createEventDispatcher` or svelte/store.
- Imports use `#lib/...` with the file extension (`#lib/tools.ts`, `#lib/components/ui/button/index.ts`); `$lib` no longer exists in SvelteKit 3.
- New tool: registry entry in `src/lib/tools.ts` + page `src/routes/(site)/tools/{slug}/+page.svelte` (sitemap and sidebar pick it up) + pure logic in `src/lib/*.ts` with a colocated `*.test.ts`.
- Test every change with a Vitest test next to the code; run the narrowest test file, then `bun run test`.
- Tools never call our own server. Use browser APIs or public CORS-enabled services; ML models load from their upstream CDNs.
- Be concise in replies.
