<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.ts';
    import { COMMON_SCAN_FORMATS, contentHref, scannerWasmUrl } from '#lib/barcode.ts';
    import { BarcodeIcon, CameraIcon, CircleNotchIcon, ImageSquareIcon, XIcon } from 'phosphor-svelte';
    import { onDestroy, untrack } from 'svelte';
    import type { ReaderOptions, ReadResult } from 'zxing-wasm/reader';

    interface ScanResult {
        text: string;
        format: string;
    }

    const READER_OPTIONS: ReaderOptions = {
        formats: [...COMMON_SCAN_FORMATS] as ReaderOptions['formats'],
        tryHarder: true,
        tryRotate: true,
        tryInvert: true,
    };

    let tab = $state('camera');
    let results = $state<ScanResult[]>([]);
    let scanning = $state(false);
    let busy = $state(false);
    let error = $state<string | null>(null);
    let video: HTMLVideoElement | undefined = $state();
    let capture: HTMLCanvasElement | undefined = $state();
    let stream: MediaStream | null = null;
    let timer: number | null = null;
    let scanningActive = false;
    let destroyed = false;
    let reader: typeof import('zxing-wasm/reader') | null = null;

    async function loadReader() {
        if (reader === null) {
            const zxing = await import('zxing-wasm/reader');

            zxing.prepareZXingModule({
                overrides: {
                    locateFile: (path: string) => (path.endsWith('.wasm') ? scannerWasmUrl() : path),
                },
            });
            reader = zxing;
        }

        return reader;
    }

    function stopCamera() {
        scanningActive = false;
        scanning = false;

        if (timer !== null) {
            window.clearTimeout(timer);
            timer = null;
        }

        stream?.getTracks().forEach((track) => track.stop());
        stream = null;

        if (video) {
            video.srcObject = null;
        }
    }

    onDestroy(() => {
        destroyed = true;
        stopCamera();
    });

    $effect(() => {
        if (tab !== 'camera') {
            untrack(stopCamera);
        }
    });

    async function scanFrame() {
        const currentVideo = video;
        const canvas = capture;

        if (!scanningActive || !currentVideo || !canvas || currentVideo.readyState < currentVideo.HAVE_ENOUGH_DATA) {
            scheduleNext();

            return;
        }

        canvas.width = currentVideo.videoWidth;
        canvas.height = currentVideo.videoHeight;

        const context = canvas.getContext('2d');

        if (context === null) {
            error = 'Canvas is unavailable in this browser.';
            stopCamera();

            return;
        }

        context.drawImage(currentVideo, 0, 0, canvas.width, canvas.height);

        try {
            const zxing = await loadReader();
            const found = await zxing.readBarcodes(context.getImageData(0, 0, canvas.width, canvas.height), READER_OPTIONS);

            if (found.length > 0) {
                results = toResults(found);
                stopCamera();

                return;
            }
        } catch {
            error = 'The scanner failed to initialise.';
            stopCamera();

            return;
        }

        scheduleNext();
    }

    function scheduleNext() {
        if (scanningActive) {
            timer = window.setTimeout(() => void scanFrame(), 300);
        }
    }

    async function startCamera() {
        error = null;
        results = [];
        busy = true;

        try {
            const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });

            // The page may have been left (or the tab switched) while the permission prompt was open.
            if (destroyed || tab !== 'camera') {
                media.getTracks().forEach((track) => track.stop());

                return;
            }

            stream = media;

            if (video) {
                video.srcObject = media;
                await video.play();
            }

            scanningActive = true;
            scanning = true;
            scheduleNext();
        } catch {
            error = 'Could not access the camera. Grant permission, or use the image tab instead.';
        } finally {
            busy = false;
        }
    }

    async function scanFile(files: File[]) {
        const file = files[0];

        if (!file) {
            return;
        }

        error = null;
        results = [];
        busy = true;

        try {
            const zxing = await loadReader();
            const found = await zxing.readBarcodes(file, READER_OPTIONS);

            if (found.length === 0) {
                error = 'No barcode was found in that image.';
            } else {
                results = toResults(found);
            }
        } catch {
            error = 'Could not scan that image.';
        } finally {
            busy = false;
        }
    }

    function toResults(found: ReadResult[]): ScanResult[] {
        return found.filter((result) => result.text.trim() !== '').map((result) => ({ text: result.text, format: String(result.format) }));
    }
</script>

{#snippet resultsPanel(items: ScanResult[], empty: string)}
    <Card class="lg:w-96">
        <CardContent class="space-y-3">
            {#if items.length === 0}
                <div
                    class="flex h-56 flex-col items-center justify-center gap-2 border border-dashed border-border p-6 text-center text-xs text-muted-foreground"
                >
                    <BarcodeIcon class="size-6" />
                    {empty}
                </div>
            {:else}
                <ul class="max-h-96 space-y-3 overflow-y-auto pr-1">
                    {#each items as result, index (`${result.text}-${index}`)}
                        {@const href = contentHref(result.text)}
                        <li class="space-y-2 border border-border p-3">
                            <span class="inline-block bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{result.format}</span>
                            <p class="text-sm break-all">{result.text}</p>
                            <div class="flex flex-wrap gap-2">
                                <CopyButton value={result.text} label="Copy" />
                                {#if href}
                                    <a {href} target="_blank" rel="noreferrer noopener" class="text-sm text-primary underline">Open</a>
                                {/if}
                            </div>
                        </li>
                    {/each}
                </ul>
            {/if}
        </CardContent>
    </Card>
{/snippet}

<ToolPage slug="barcode-scanner">
    <Tabs
        bind:value={
            () => tab,
            (value) => {
                tab = value;
                results = [];
                error = null;
            }
        }
    >
        <TabsList>
            <TabsTrigger value="camera">
                <CameraIcon class="mr-1" /> Camera
            </TabsTrigger>
            <TabsTrigger value="image">
                <ImageSquareIcon class="mr-1" /> Image file
            </TabsTrigger>
        </TabsList>

        <TabsContent value="camera" class="pt-4">
            <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
                <Card>
                    <CardContent class="space-y-4">
                        <div class="relative flex aspect-video items-center justify-center overflow-hidden border border-border bg-muted">
                            <video bind:this={video} playsinline muted class="h-full w-full object-cover {scanning ? '' : 'hidden'}"></video>
                            {#if !scanning}
                                <span class="flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
                                    <CameraIcon class="size-8" />
                                    Start the camera and point it at a barcode or QR code.
                                </span>
                            {/if}
                            {#if scanning}
                                <span
                                    class="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-background/80 px-3 py-1 text-xs"
                                >
                                    <CircleNotchIcon class="size-3 animate-spin" />
                                    Scanning…
                                </span>
                            {/if}
                            <canvas bind:this={capture} class="hidden"></canvas>
                        </div>

                        {#if error}
                            <p class="text-sm text-destructive">{error}</p>
                        {/if}

                        <div class="flex flex-wrap gap-2">
                            {#if scanning}
                                <Button type="button" variant="outline" onclick={stopCamera}>
                                    <XIcon />
                                    Stop
                                </Button>
                            {:else}
                                <Button type="button" onclick={startCamera} disabled={busy}>
                                    {busy ? 'Starting…' : 'Start camera'}
                                </Button>
                            {/if}
                        </div>

                        <p class="text-xs text-muted-foreground">
                            The camera feed is decoded on your device with zxing-wasm. Frames are never uploaded.
                        </p>
                    </CardContent>
                </Card>

                {@render resultsPanel(results, 'Scanned codes appear here.')}
            </div>
        </TabsContent>

        <TabsContent value="image" class="pt-4">
            <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
                <Card>
                    <CardContent class="space-y-4">
                        <FileDrop
                            accept="image/*"
                            label="Drop an image or screenshot here"
                            hint="QR codes, EAN, Code 128, DataMatrix, PDF417 and more."
                            onFiles={(files) => void scanFile(files)}
                        >
                            {#snippet icon()}<BarcodeIcon class="size-6" />{/snippet}
                        </FileDrop>
                        {#if error}
                            <p class="text-sm text-destructive">{error}</p>
                        {/if}
                        <p class="text-xs text-muted-foreground">Decoding happens entirely in your browser.</p>
                    </CardContent>
                </Card>

                {@render resultsPanel(results, 'Decoded codes appear here.')}
            </div>
        </TabsContent>
    </Tabs>
</ToolPage>
