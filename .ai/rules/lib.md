---
paths:
  - 'src/lib/**'
---

# Lib

## Tool registry is the source of truth
Add a tool by adding one entry to src/lib/tools.ts (slug/title/description/icon (phosphor-svelte component)/category/tags) and its page at src/routes/tools/{slug}/+page.svelte. SvelteKit routes the folder and the sitemap reads the registry; tools.test.ts fails if a registry slug and a tools/{slug}/+page.svelte folder disagree. The index search, sidebar and header title all read the registry; do not hardcode tool lists.

## Password strength is a local heuristic plus HIBP k-anonymity
analyzePassword() estimates entropy from length x log2(character pool), then deducts for common passwords, repeats, sequences, dates and low variety. checkBreaches() SHA-1s the password in the browser via Web Crypto and sends only the first 5 hex chars to the Have I Been Pwned range API. Keep the password client-side; never send it to our server.

## Every tool is client-only, with a Vitest test
Tools run entirely in the browser via src/lib/*.ts, each with a colocated *.test.ts (Vitest via the sveltekit() plugin in vite.config.ts, node environment, imports `#lib/x.ts`). Pages use lib/components/tool-page.svelte (renders Seo + heading from the registry), lib/components/file-drop.svelte and lib/components/ui/copy-button for output. There are no server endpoints to add.

## Network tools call public CORS services from the browser
The site never pings, scans or resolves on its own behalf; quotas count against the visitor's IP. Ping -> Globalping API (lib/globalping.ts: POST /v1/measurements then poll). Port scanner -> Shodan InternetDB only (lib/port-scan.ts; passive, last-seen open ports/CPEs/CVEs, hostnames resolved via DoH first). HackerTarget's nmap API now requires a key, so it is not used. DNS lookup -> Cloudflare DoH JSON (lib/dns-lookup.ts, shared host validation, PTR via in-addr.arpa/ip6.arpa). Check my IP -> same-origin /cdn-cgi/trace (falls back to www.cloudflare.com/cdn-cgi/trace off Cloudflare, e.g. local dev) enriched by ipwho.is (lib/ip-info.ts). Speed test stays on speed.cloudflare.com/__down and /__up (lib/speedtest.ts; __down caps at ~25 MiB per request); the page drives it through the SpeedtestRunner class in lib/speedtest.svelte.ts.

## bcrypt/Argon2 hashing runs in the browser via hash-wasm
lib/hash.ts generates and verifies bcrypt and Argon2 (i/d/id) with hash-wasm (dynamic import) and crypto.getRandomValues salts; defaults mirror PHP password_hash (bcrypt cost 10; Argon2 65536 KiB, 4 iterations, parallelism 1). The algorithm for verify is detected from the hash prefix; PHP $2y$ hashes verify fine. Nothing leaves the browser.

## QR uses qrcode-generator for a node-testable matrix
QR rendering uses qrcode-generator (pure JS, no canvas) so the module matrix builds in both the browser and the Vitest node environment. We render our own SVG from isDark() for custom colours, and rasterise to PNG via a <canvas> only in the browser (qrPngDataUrl, not unit-tested). Tests assert matrix size, error-level growth and SVG output. Do not swap to a canvas-only library like qrcode without providing a node-safe test path.

## DNS propagation is limited to CORS JSON (DoH) resolvers
The browser queries resolvers directly, so a resolver can only be added to DNS_RESOLVERS if its DoH endpoint returns application/dns-json AND sends Access-Control-Allow-Origin. Verified working: Google, Cloudflare, DNS.SB, tiar.app, Alibaba AliDNS. Wire-format / RFC8484-only endpoints (AdGuard, NextDNS, Quad9, applied-privacy, dnsforge) and non-CORS JSON endpoints (Tencent doh.pub, 360) fail from the browser even though they answer from curl — do not add them.

## Image/PDF tools: pure logic testable, canvas/pdf-lib split
The image tools (image-compressor, image-converter, images-to-pdf) share src/lib/image.ts: pure functions (validateImageFile, fitDimensions, outputImageName) are node-tested, while DOM functions (loadImageFromFile, drawToCanvas, canvasToBlob, supportsMimeType, fileToPdfImage) are browser-only and called from pages. PDF ops live in app/lib/pdf.ts on pdf-lib, which is pure JS, so merge/extract/split/rotate/imagesToPdf are unit-tested directly with fixtures built by pdf-lib in the test. JPEG has no alpha: drawToCanvas pre-fills white. page.setRotation is additive. Data-URL parsing is in lib/data-url.ts (dataUrlToBlob is browser-only). triggerDownload/downloadBlob live in lib/download.ts. Add a new tool = registry entry in tools.ts + tools/{slug}/+page.svelte + colocated *.test.ts.

## Smart Utilities: on-device models loaded from upstream CDNs
Browser-only AI tools (background-remover, background-blur, ocr, face-blur, barcode-scanner, license-plate) keep pure logic in src/lib/*.ts with node tests and isolate DOM/model calls in pages via dynamic import. Models and WASM are NOT self-hosted: app/lib/model-cdn.ts holds every upstream URL, pinned to the installed package versions (staticimgly.com for @imgly/background-removal-data, jsDelivr for tesseract.js/tesseract.js-core/@tesseract.js-data/{lang}, @mediapipe/tasks-vision wasm, onnxruntime-web and zxing-wasm, Google Storage for the BlazeFace .tflite, Hugging Face for the YOLOS plate ONNX). model-cdn.test.ts fails when a pinned version drifts from node_modules, so bump both together. @imgly/background-removal is not an npm dependency: lib/background-removal.ts imports it at runtime from jsDelivr (+esm) via loadBackgroundRemoval(), pinned by BACKGROUND_REMOVAL_VERSION in model-cdn.ts together with its staticimgly model data; it needs an ABSOLUTE publicPath. tesseract.js needs corePath as a directory and a per-language langPath with no trailing slash. zxing-wasm uses prepareZXingModule({ overrides: { locateFile } }). license-plate uses its own ort wasmPaths; onnxruntime-web is pinned to 1.21.0, the same version  1.7.0 pulls from jsDelivr.
