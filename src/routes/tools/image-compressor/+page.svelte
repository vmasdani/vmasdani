<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { formatBytes, savedPercent } from '#lib/format.ts';
    import {
        IMAGE_ACCEPT,
        IMAGE_FORMATS,
        canvasToBlob,
        drawToCanvas,
        fitDimensions,
        imageFormat,
        loadImageFromFile,
        outputImageName,
        supportsMimeType,
        validateImageFile,
    } from '#lib/image.ts';
    import { DownloadSimpleIcon, ImageSquareIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    interface CompressedImage {
        name: string;
        originalSize: number;
        size: number;
        blob: Blob;
        url: string;
        width: number;
        height: number;
    }

    let files = $state<File[]>([]);
    let format = $state('image/jpeg');
    let quality = $state(80);
    let maxWidth = $state(1920);
    let maxHeight = $state(1920);
    let results = $state<CompressedImage[]>([]);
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

    async function compress() {
        if (files.length === 0) {
            return;
        }

        busy = true;
        error = null;
        clearResults();

        const next: CompressedImage[] = [];

        try {
            for (const file of files) {
                const image = await loadImageFromFile(file);
                const size = fitDimensions(image.naturalWidth, image.naturalHeight, maxWidth, maxHeight);
                const canvas = drawToCanvas(image, size.width, size.height, format);
                const blob = await canvasToBlob(canvas, format, lossy ? quality / 100 : undefined);
                const url = URL.createObjectURL(blob);

                createdUrls.push(url);
                next.push({
                    name: outputImageName(file.name, '-compressed', format),
                    originalSize: file.size,
                    size: blob.size,
                    blob,
                    url,
                    width: size.width,
                    height: size.height,
                });
            }

            results = next;
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not compress those images.';
        } finally {
            busy = false;
        }
    }

    function downloadAll() {
        results.forEach((result) => downloadBlob(result.name, result.blob));
    }

    const totalOriginal = $derived(results.reduce((sum, result) => sum + result.originalSize, 0));
    const totalResult = $derived(results.reduce((sum, result) => sum + result.size, 0));
</script>

<ToolPage slug="image-compressor">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept={IMAGE_ACCEPT}
                    multiple
                    label="Drop images here or click to browse"
                    hint="One or many. They are resized and re-encoded entirely in your browser."
                    onFiles={acceptFiles}
                >
                    {#snippet icon()}
                        <ImageSquareIcon class="size-6" />
                    {/snippet}
                </FileDrop>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div class="grid gap-2">
                        <Label for="ic-format">Output format</Label>
                        <Select
                            bind:value={
                                () => format,
                                (value) => {
                                    format = value;
                                    clearResults();
                                }
                            }
                            items={formatItems}
                            id="ic-format"
                            class="w-full"
                        />
                        {#if !formatSupported}
                            <p class="text-xs text-destructive">Your browser cannot encode {imageFormat(format).label}.</p>
                        {/if}
                    </div>

                    <div class="grid gap-2">
                        <Label for="ic-quality">Quality {lossy ? `${quality}%` : '(lossless)'}</Label>
                        <Input
                            id="ic-quality"
                            type="range"
                            min={10}
                            max={100}
                            step={5}
                            value={quality}
                            disabled={!lossy}
                            oninput={(event) => (quality = Number(event.currentTarget.value))}
                        />
                    </div>

                    <div class="grid gap-2">
                        <Label for="ic-width">Max width (px)</Label>
                        <Input
                            id="ic-width"
                            type="number"
                            min={0}
                            value={maxWidth}
                            oninput={(event) => (maxWidth = Number(event.currentTarget.value))}
                        />
                    </div>

                    <div class="grid gap-2">
                        <Label for="ic-height">Max height (px)</Label>
                        <Input
                            id="ic-height"
                            type="number"
                            min={0}
                            value={maxHeight}
                            oninput={(event) => (maxHeight = Number(event.currentTarget.value))}
                        />
                    </div>
                </div>

                <p class="text-xs text-muted-foreground">Leave a max dimension at 0 for no limit. Images are never enlarged.</p>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <div class="flex flex-wrap gap-2">
                    <Button type="button" onclick={compress} disabled={files.length === 0 || busy || !formatSupported}>
                        {busy ? 'Compressing…' : `Compress ${files.length > 1 ? `${files.length} images` : 'image'}`}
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
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-muted-foreground uppercase">
                            {results.length}
                            {results.length === 1 ? 'file' : 'files'}
                        </span>
                        <span class="font-medium">
                            {formatBytes(totalOriginal)} → {formatBytes(totalResult)} ({savedPercent(totalOriginal, totalResult)}% saved)
                        </span>
                    </div>

                    <div class="max-h-96 space-y-3 overflow-y-auto pr-1">
                        <!-- Keyed by object URL: names can repeat (a.png + a.jpg → a-compressed.jpg) and Svelte throws on duplicate keys. -->
                        {#each results as result (result.url)}
                            <div class="flex items-center gap-3 border border-border p-2">
                                <img src={result.url} alt={result.name} class="size-14 shrink-0 bg-muted object-contain" />
                                <div class="min-w-0 flex-1">
                                    <p class="truncate text-xs font-medium">{result.name}</p>
                                    <p class="text-xs text-muted-foreground">
                                        {result.width}×{result.height} · {formatBytes(result.originalSize)} → {formatBytes(result.size)} ({savedPercent(
                                            result.originalSize,
                                            result.size,
                                        )}%)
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
                {/if}

                {#if results.length === 0}
                    <div
                        class="flex h-56 flex-col items-center justify-center gap-2 border border-dashed border-border text-center text-xs text-muted-foreground"
                    >
                        <ImageSquareIcon class="size-6" />
                        Compressed images and their size savings appear here.
                    </div>
                {/if}
            </CardContent>
        </Card>
    </div>
</ToolPage>
