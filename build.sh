#!/usr/bin/env bash
set -euo pipefail

# Build the static site and deploy it to Cloudflare Workers (assets only).
#
# The site is fully prerendered by React Router into build/client. On-device
# models are NOT bundled: the tools download them from their upstream CDNs
# (staticimgly, jsdelivr, Google Storage, Hugging Face) at runtime.
#
# cf must run on Node (it cannot load cloudflare.config.ts on Bun), so it is
# invoked from PATH rather than through `bun run`. Pass --dry-run to validate
# without uploading.

cd "$(dirname "${BASH_SOURCE[0]}")"

bun run build
cf deploy build/client "$@"
