<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { extractPages, parsePageRanges, pdfPageCount, rotatePages, splitPages } from '#lib/pdf.ts';
    import { FilePdfIcon, ScissorsIcon } from 'phosphor-svelte';

    const ROTATIONS = [
        { value: 0, label: 'No rotation' },
        { value: 90, label: '90° clockwise' },
        { value: 180, label: '180°' },
        { value: 270, label: '90° counter-clockwise' },
    ];

    const rotationItems = ROTATIONS.map((option) => ({ value: String(option.value), label: option.label }));

    let name = $state('document.pdf');
    let buffer = $state<ArrayBuffer | null>(null);
    let pageCount = $state(0);
    let range = $state('');
    let rotation = $state(0);
    let busy = $state(false);
    let error = $state<string | null>(null);

    async function load(file: File) {
        error = null;
        buffer = null;
        pageCount = 0;
        range = '';

        try {
            const source = await file.arrayBuffer();

            pageCount = await pdfPageCount(source);
            buffer = source;
            name = file.name;
        } catch {
            error = 'Could not read that PDF. It may be encrypted or corrupt.';
        }
    }

    async function extract() {
        if (!buffer) {
            return;
        }

        busy = true;
        error = null;

        try {
            const indices = parsePageRanges(range, pageCount);
            let output = await extractPages(buffer, indices);

            if (rotation !== 0) {
                output = await rotatePages(
                    output,
                    indices.map(() => rotation),
                );
            }

            downloadBlob(
                `${name.replace(/\.[^/.]+$/, '') || 'document'}-extracted.pdf`,
                new Blob([output as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }),
            );
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not extract those pages.';
        } finally {
            busy = false;
        }
    }

    async function splitAll() {
        if (!buffer) {
            return;
        }

        busy = true;
        error = null;

        try {
            const parts = await splitPages(buffer);
            const base = name.replace(/\.[^/.]+$/, '') || 'document';

            for (let index = 0; index < parts.length; index++) {
                const part = rotation === 0 ? parts[index] : await rotatePages(parts[index], [rotation]);

                downloadBlob(
                    `${base}-page-${String(index + 1).padStart(2, '0')}.pdf`,
                    new Blob([part as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }),
                );
            }
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not split that PDF.';
        } finally {
            busy = false;
        }
    }
</script>

<ToolPage slug="pdf-split">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept="application/pdf"
                    label="Drop a PDF here or click to browse"
                    hint="Extract a page range into a new PDF, or split every page into its own file."
                    onFiles={(files) => void load(files[0])}
                >
                    {#snippet icon()}<ScissorsIcon class="size-6" />{/snippet}
                </FileDrop>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div class="grid gap-2">
                        <Label for="ps-range">Pages to extract</Label>
                        <Input
                            id="ps-range"
                            bind:value={range}
                            placeholder={pageCount > 0 ? `e.g. 1-3,5 (of ${pageCount})` : 'e.g. 1-3,5'}
                            disabled={!buffer}
                        />
                        <p class="text-xs text-muted-foreground">Leave blank to keep every page. Order is respected, e.g. 3-1 reverses.</p>
                    </div>

                    <div class="grid gap-2">
                        <Label for="ps-rotation">Rotate output</Label>
                        <Select
                            value={String(rotation)}
                            onValueChange={(value) => (rotation = Number(value))}
                            items={rotationItems}
                            id="ps-rotation"
                            class="w-full"
                            disabled={!buffer}
                        />
                    </div>
                </div>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <div class="flex flex-wrap gap-2">
                    <Button type="button" onclick={extract} disabled={!buffer || busy}>
                        {busy ? 'Working…' : 'Extract to one PDF'}
                    </Button>
                    <Button type="button" variant="outline" onclick={splitAll} disabled={!buffer || busy}>Split into single pages</Button>
                </div>

                <p class="text-xs text-muted-foreground">
                    Processing happens in your browser. If your browser blocks multiple downloads, allow them for this site and retry.
                </p>
            </CardContent>
        </Card>

        <Card class="lg:w-80">
            <CardContent class="flex h-full flex-col gap-3">
                {#if buffer}
                    <div class="flex flex-1 flex-col items-center justify-center gap-2 border border-border p-6 text-center">
                        <FilePdfIcon class="size-10 text-primary" />
                        <p class="max-w-full truncate text-sm font-medium">{name}</p>
                        <p class="text-xs text-muted-foreground">
                            {pageCount} page{pageCount === 1 ? '' : 's'}
                        </p>
                    </div>
                {:else}
                    <div
                        class="flex flex-1 flex-col items-center justify-center gap-2 border border-dashed border-border p-6 text-center text-xs text-muted-foreground"
                    >
                        <FilePdfIcon class="size-6" />
                        Load a PDF to see its page count.
                    </div>
                {/if}
            </CardContent>
        </Card>
    </div>
</ToolPage>
