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
    import { IMAGE_ACCEPT, fileToPdfImage, validateImageFile } from '#lib/image.ts';
    import { imagesToPdf, type PdfPageSize } from '#lib/pdf.ts';
    import { ArrowDownIcon, ArrowUpIcon, FilePdfIcon, ImagesIcon, XIcon } from 'phosphor-svelte';
    import { onDestroy } from 'svelte';

    interface ImageItem {
        id: string;
        file: File;
        url: string;
    }

    type Orientation = 'portrait' | 'landscape';

    const PAGE_SIZES: { value: PdfPageSize; label: string }[] = [
        { value: 'fit', label: 'Fit to image' },
        { value: 'a4', label: 'A4' },
        { value: 'letter', label: 'Letter' },
    ];

    const ORIENTATIONS: { value: Orientation; label: string }[] = [
        { value: 'portrait', label: 'Portrait' },
        { value: 'landscape', label: 'Landscape' },
    ];

    let items = $state<ImageItem[]>([]);
    let pageSize = $state<PdfPageSize>('fit');
    let orientation = $state<Orientation>('portrait');
    let margin = $state(0);
    let busy = $state(false);
    let error = $state<string | null>(null);
    const createdUrls: string[] = [];

    onDestroy(() => {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
    });

    function acceptFiles(files: File[]) {
        error = null;

        const problems = files.map(validateImageFile).filter((problem): problem is string => problem !== null);

        if (problems.length > 0) {
            error = problems[0];

            return;
        }

        const added = files.map((file) => {
            const url = URL.createObjectURL(file);

            createdUrls.push(url);

            return { id: crypto.randomUUID(), file, url };
        });

        items = [...items, ...added];
    }

    function move(index: number, direction: -1 | 1) {
        const target = index + direction;

        if (target < 0 || target >= items.length) {
            return;
        }

        const next = [...items];
        [next[index], next[target]] = [next[target], next[index]];

        items = next;
    }

    async function build() {
        if (items.length === 0) {
            return;
        }

        busy = true;
        error = null;

        try {
            const images = await Promise.all(items.map((item) => fileToPdfImage(item.file)));
            const output = await imagesToPdf(images, { pageSize, orientation, margin: Math.max(0, margin) });

            downloadBlob('images.pdf', new Blob([output as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }));
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not build the PDF.';
        } finally {
            busy = false;
        }
    }

    const totalSize = $derived(items.reduce((sum, item) => sum + item.file.size, 0));
</script>

<ToolPage slug="images-to-pdf">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept={IMAGE_ACCEPT}
                    multiple
                    label="Drop images here or click to browse"
                    hint="PNG and JPEG are embedded directly; other formats are re-encoded to PNG first."
                    onFiles={acceptFiles}
                >
                    {#snippet icon()}
                        <ImagesIcon class="size-6" />
                    {/snippet}
                </FileDrop>

                <div class="grid gap-4 sm:grid-cols-3">
                    <div class="grid gap-2">
                        <Label for="ip-size">Page size</Label>
                        <Select bind:value={pageSize} items={PAGE_SIZES} id="ip-size" class="w-full" />
                    </div>

                    <div class="grid gap-2">
                        <Label for="ip-orientation">Orientation</Label>
                        <Select bind:value={orientation} items={ORIENTATIONS} id="ip-orientation" class="w-full" disabled={pageSize === 'fit'} />
                    </div>

                    <div class="grid gap-2">
                        <Label for="ip-margin">Margin (pt)</Label>
                        <Input
                            id="ip-margin"
                            type="number"
                            min={0}
                            value={margin}
                            oninput={(event) => (margin = Number(event.currentTarget.value))}
                        />
                    </div>
                </div>

                <p class="text-xs text-muted-foreground">One image per page, centred. Orientation is ignored when the page is sized to the image.</p>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <Button type="button" onclick={build} disabled={items.length === 0 || busy}>
                    {busy ? 'Building…' : `Create PDF (${items.length} page${items.length === 1 ? '' : 's'})`}
                </Button>
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="space-y-3">
                {#if items.length === 0}
                    <div
                        class="flex h-56 flex-col items-center justify-center gap-2 border border-dashed border-border text-center text-xs text-muted-foreground"
                    >
                        <FilePdfIcon class="size-6" />
                        Added images appear here, one per page.
                    </div>
                {:else}
                    <div class="text-xs text-muted-foreground uppercase">
                        {items.length} pages · {formatBytes(totalSize)}
                    </div>
                    <ol class="max-h-96 space-y-2 overflow-y-auto pr-1">
                        {#each items as item, index (item.id)}
                            <li class="flex items-center gap-2 border border-border p-2">
                                <img src={item.url} alt={item.file.name} class="size-12 shrink-0 bg-muted object-contain" />
                                <div class="min-w-0 flex-1">
                                    <p class="truncate text-xs font-medium">
                                        {index + 1}. {item.file.name}
                                    </p>
                                    <p class="text-xs text-muted-foreground">{formatBytes(item.file.size)}</p>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onclick={() => move(index, -1)}
                                    disabled={index === 0}
                                    aria-label="Move up"
                                >
                                    <ArrowUpIcon />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onclick={() => move(index, 1)}
                                    disabled={index === items.length - 1}
                                    aria-label="Move down"
                                >
                                    <ArrowDownIcon />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onclick={() => (items = items.filter((entry) => entry.id !== item.id))}
                                    aria-label={`Remove ${item.file.name}`}
                                >
                                    <XIcon />
                                </Button>
                            </li>
                        {/each}
                    </ol>
                {/if}
            </CardContent>
        </Card>
    </div>
</ToolPage>
