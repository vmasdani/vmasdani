<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { EXIF_IMAGE_ACCEPT, isJpeg, stripJpegMetadata, strippedFileName } from '#lib/exif.ts';
    import { canvasToBlob, drawToCanvas, loadImageFromFile, validateImageFile } from '#lib/image.ts';
    import { ShieldCheckIcon, WarningCircleIcon } from 'phosphor-svelte';

    interface Tag {
        key: string;
        value: string;
    }

    let file = $state<File | null>(null);
    let tags = $state<Tag[]>([]);
    let hasGps = $state(false);
    let note = $state<string | null>(null);
    let busy = $state(false);
    let error = $state<string | null>(null);

    async function inspect(candidate: File) {
        const problem = validateImageFile(candidate);

        if (problem !== null) {
            error = problem;
            file = null;
            tags = [];

            return;
        }

        error = null;
        note = null;
        file = candidate;
        tags = [];
        hasGps = false;
        busy = true;

        try {
            const exifr = await import('exifr');
            const parsed = await exifr.parse(candidate, true);

            if (!parsed || Object.keys(parsed).length === 0) {
                note = 'No readable metadata was found in this image.';
            } else {
                hasGps = typeof parsed.latitude === 'number' || typeof parsed.longitude === 'number';
                tags = Object.entries(parsed)
                    .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value) || value instanceof Date)
                    .map(([key, value]) => ({ key, value: value instanceof Date ? value.toLocaleString() : String(value) }))
                    .sort((a, b) => a.key.localeCompare(b.key));
            }
        } catch {
            note = 'Could not read metadata from this format in your browser.';
        } finally {
            busy = false;
        }
    }

    async function strip() {
        if (!file) {
            return;
        }

        busy = true;
        error = null;

        try {
            const buffer = await file.arrayBuffer();

            if (isJpeg(new Uint8Array(buffer))) {
                const stripped = stripJpegMetadata(new Uint8Array(buffer));

                downloadBlob(strippedFileName(file.name), new Blob([stripped as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }));
            } else {
                const image = await loadImageFromFile(file);
                const canvas = drawToCanvas(image, image.naturalWidth, image.naturalHeight, file.type);
                const blob = await canvasToBlob(canvas, file.type, 0.92);
                const extension = file.name.split('.').pop() ?? 'png';

                downloadBlob(strippedFileName(file.name, extension), blob);
            }
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not strip the metadata.';
        } finally {
            busy = false;
        }
    }

    const lossless = $derived(file !== null && file.type === 'image/jpeg');
</script>

<ToolPage slug="exif-metadata">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept={EXIF_IMAGE_ACCEPT}
                    label={file ? file.name : 'Drop a photo here or click to browse'}
                    hint="See what a photo reveals about you, then remove it before sharing."
                    onFiles={(files) => void inspect(files[0])}
                >
                    {#snippet icon()}
                        <ShieldCheckIcon class="size-6" />
                    {/snippet}
                </FileDrop>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                {#if hasGps}
                    <div class="flex items-start gap-2 border border-destructive/40 p-3 text-sm text-destructive">
                        <WarningCircleIcon class="mt-0.5 size-4 shrink-0" />
                        This photo contains GPS coordinates that reveal where it was taken.
                    </div>
                {/if}

                {#if file}
                    <div class="space-y-2">
                        <Button type="button" onclick={strip} disabled={busy}>
                            {busy ? 'Working…' : 'Strip metadata & download'}
                        </Button>
                        <p class="text-xs text-muted-foreground">
                            {lossless
                                ? 'JPEG is stripped losslessly: the image data is copied byte-for-byte, only metadata segments are removed.'
                                : 'This format is re-encoded in the browser, which also discards its metadata (quality may change slightly).'}
                        </p>
                    </div>
                {/if}
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="space-y-3">
                {#if tags.length > 0}
                    <p class="text-xs text-muted-foreground uppercase">{tags.length} tags</p>
                    <dl class="max-h-96 divide-y overflow-y-auto text-xs">
                        {#each tags as tag (tag.key)}
                            <div class="grid grid-cols-[45%_1fr] gap-2 py-1.5">
                                <dt class="truncate font-medium text-muted-foreground" title={tag.key}>
                                    {tag.key}
                                </dt>
                                <dd class="break-words">{tag.value}</dd>
                            </div>
                        {/each}
                    </dl>
                {:else}
                    <div
                        class="flex h-56 flex-col items-center justify-center gap-2 border border-dashed border-border p-6 text-center text-xs text-muted-foreground"
                    >
                        <ShieldCheckIcon class="size-6" />
                        {note ?? (file ? 'No metadata found.' : 'Upload a photo to inspect its metadata.')}
                    </div>
                {/if}
            </CardContent>
        </Card>
    </div>
</ToolPage>
