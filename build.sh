#!/usr/bin/env bash
set -euo pipefail

# Build the static site and deploy it to Cloudflare Workers (assets only).
#
# SvelteKit (adapter-static) prerenders every page into build/. On-device
# models are NOT bundled: the tools download them from their upstream CDNs
# (staticimgly, jsdelivr, Google Storage, Hugging Face) at runtime.
#
# The game Touring Fun is added to build/ after the prerender (see below).
#
# The build runs on the Bun runtime (bunfig.toml). cf must run on Node (it
# cannot load cloudflare.config.ts on Bun), so it is invoked from PATH rather
# than through `bun run`. Pass --dry-run to validate without uploading.

cd "$(dirname "${BASH_SOURCE[0]}")"

bun run build

# Touring Fun (git submodule games/touring-fun) is a static game with no build
# step. Only what the game loads is copied, and its <base> moves under
# /touring-fun; the old games and the docs in that repository stay out.
game=games/touring-fun
[ -f "$game/index.html" ] || git submodule update --init "$game"
rm -rf build/touring-fun
mkdir -p build/touring-fun/jalan-desa
sed 's|<base href="/jalan-desa/">|<base href="/touring-fun/jalan-desa/">|' "$game/index.html" > build/touring-fun/index.html
grep -q '<base href="/touring-fun/jalan-desa/">' build/touring-fun/index.html
cp -r "$game/jalan-desa/src" "$game/jalan-desa/assets" build/touring-fun/jalan-desa/
mkdir -p build/touring-fun/assets
cp -r "$game/assets/textures" build/touring-fun/assets/ # ground textures shared with the older game
cp "$game/jalan-desa/CREDITS.md" build/touring-fun/jalan-desa/CREDITS.md
# The game installs as an app. Its service worker must lie beside index.html: it rules only its own folder and below.
cp "$game/sw.js" build/touring-fun/sw.js
# The page of the game is served as /touring-fun, without the last slash (htmlHandling in cloudflare.config.ts), which lies
# outside the folder /touring-fun/. The manifest must name that address as the app's start and area, or an installed window
# shows a bar with the address; and the service worker needs the header below to rule that page.
manifest=build/touring-fun/jalan-desa/assets/manifest.json
sed -i 's|"\.\./\.\./"|"/touring-fun"|g' "$manifest"
[ "$(grep -c '"/touring-fun"' "$manifest")" = 3 ]
printf '/touring-fun/sw.js\n  Service-Worker-Allowed: /touring-fun\n' >> build/_headers

cf deploy build "$@"
