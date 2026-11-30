<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { formatBytes } from '#lib/format.ts';
    import {
        IMAGE_ACCEPT,
        IMAGE_FORMATS,
        canvasToBlob,
        drawToCanvas,
        imageFormat,
        loadImageFromFile,
        outputImageName,
        supportsMimeType,
        validateImageFile,
    } from '#lib/image.ts';
    import { ArrowsClockwiseIcon, DownloadSimpleIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    interface ConvertedImage {
        name: string;
        originalSize: number;
        size: number;
        blob: Blob;
        url: string;
    }

    let files = $state<File[]>([]);
    let format = $state('image/webp');
    let quality = $state(85);
    let results = $state<ConvertedImage[]>([]);
    let busy = $state(false);
    let error = $state<string | null>(null);
    let createdUrls: string[] = [];
    // Encoder support is only known in the browser; assume supported while prerendering.
    let mounted = $state(false);

    const lossy = $derived(imageFormat(format).lossy);
    const formatSupported = $derived(mounted ? supportsMimeType(format) : true);
    const formatItems = IMAGE_FORMATS.map((option) => ({ value: option.value, label: option.label }));

    onMount(() => {
        mounted = true;

        return () => {
            createdUrls.forEach((url) => URL.revokeObjectURL(url));
        };
    });

    function clearResults() {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
        createdUrls = [];
        results = [];
    }

    function acceptFiles(picked: File[]) {
        const problems = picked.map(validateImageFile).filter((problem): problem is string => problem !== null);

        if (problems.length > 0) {
            error = problems[0];
            files = [];
            clearResults();

            return;
        }

        error = null;
        files = picked;
        clearResults();
    }

    async function convert() {
        if (files.length === 0) {
            return;
        }

        busy = true;
        error = null;
        clearResults();

        const next: ConvertedImage[] = [];

        try {
            for (const file of files) {
                const image = await loadImageFromFile(file);
                const canvas = drawToCanvas(image, image.naturalWidth, image.naturalHeight, format);
                const blob = await canvasToBlob(canvas, format, lossy ? quality / 100 : undefined);
                const url = URL.createObjectURL(blob);

                createdUrls.push(url);
                next.push({
                    name: outputImageName(file.name, '', format),
                    originalSize: file.size,
                    size: blob.size,
                    blob,
                    url,
                });
            }

            results = next;
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not convert those images.';
        } finally {
            busy = false;
        }
    }

    function downloadAll() {
        results.forEach((result) => downloadBlob(result.name, result.blob));
    }
</script>

<ToolPage slug="image-converter">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept={IMAGE_ACCEPT}
                    multiple
                    label="Drop images here or click to browse"
                    hint="Convert PNG, JPEG, WebP, AVIF, GIF or BMP. Nothing is uploaded."
                    onFiles={acceptFiles}
                >
                    {#snippet icon()}
                        <ArrowsClockwiseIcon class="size-6" />
                    {/snippet}
                </FileDrop>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div class="grid gap-2">
                        <Label for="cv-format">Convert to</Label>
                        <Select
                            bind:value={
                                () => format,
                                (value) => {
                                    format = value;
                                    clearResults();
                                }
                            }
                            items={formatItems}
                            id="cv-format"
                            class="w-full"
                        />
                        {#if !formatSupported}
                            <p class="text-xs text-destructive">Your browser cannot encode {imageFormat(format).label}.</p>
                        {/if}
                    </div>

                    <div class="grid gap-2">
                        <Label for="cv-quality">Quality {lossy ? `${quality}%` : '(lossless)'}</Label>
                        <Input
                            id="cv-quality"
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={quality}
                            disabled={!lossy}
                            oninput={(event) => (quality = Number(event.currentTarget.value))}
                        />
                    </div>
                </div>

                <p class="text-xs text-muted-foreground">
                    The image dimensions are kept. GIF animations and SVG vectors are flattened to the first frame / raster.
                </p>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <div class="flex flex-wrap gap-2">
                    <Button type="button" onclick={convert} disabled={files.length === 0 || busy || !formatSupported}>
                        {busy ? 'Converting…' : `Convert to ${imageFormat(format).label}`}
                    </Button>
                    {#if files.length > 0}
                        <Button
                            type="button"
                            variant="outline"
                            onclick={() => {
                                files = [];
                                clearResults();
                            }}
                            disabled={busy}
                        >
                            Clear
                        </Button>
                    {/if}
                </div>
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="space-y-4">
                {#if results.length > 0}
                    <div class="max-h-96 space-y-3 overflow-y-auto pr-1">
                        <!-- Keyed by object URL: names can repeat (a.png + a.jpg → a.webp) and Svelte throws on duplicate keys. -->
                        {#each results as result (result.url)}
                            <div class="flex items-center gap-3 border border-border p-2">
                                <img src={result.url} alt={result.name} class="size-14 shrink-0 bg-muted object-contain" />
                                <div class="min-w-0 flex-1">
                                    <p class="truncate text-xs font-medium">{result.name}</p>
                                    <p class="text-xs text-muted-foreground">
                                        {formatBytes(result.originalSize)} → {formatBytes(result.size)}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onclick={() => downloadBlob(result.name, result.blob)}
                                    aria-label={`Download ${result.name}`}
                                >
                                    <DownloadSimpleIcon />
                                </Button>
                            </div>
                        {/each}
                    </div>

                    <Button type="button" variant="outline" onclick={downloadAll} class="w-full">
                        <DownloadSimpleIcon />
                        Download all
                    </Button>
                {:else}
                    <div
                        class="flex h-56 flex-col items-center justify-center gap-2 border border-dashed border-border text-center text-xs text-muted-foreground"
                    >
                        <ArrowsClockwiseIcon class="size-6" />
                        Converted images appear here.
                    </div>
                {/if}
            </CardContent>
        </Card>
    </div>
</ToolPage>
