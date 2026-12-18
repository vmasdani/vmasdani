<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { formatBytes } from '#lib/format.ts';
    import { mergePdfs, pdfPageCount } from '#lib/pdf.ts';
    import { ArrowDownIcon, ArrowUpIcon, FilePdfIcon, StackSimpleIcon, XIcon } from 'phosphor-svelte';

    interface PdfItem {
        id: string;
        file: File;
        pages: number | null;
    }

    let items = $state<PdfItem[]>([]);
    let busy = $state(false);
    let error = $state<string | null>(null);

    async function acceptFiles(files: File[]) {
        error = null;

        const added: PdfItem[] = files.map((file) => ({
            id: crypto.randomUUID(),
            file,
            pages: null,
        }));

        items = [...items, ...added];

        for (const item of added) {
            try {
                const pages = await pdfPageCount(await item.file.arrayBuffer());

                items = items.map((entry) => (entry.id === item.id ? { ...entry, pages } : entry));
            } catch {
                error = `Could not read ${item.file.name}. It may be encrypted or corrupt.`;
                items = items.filter((entry) => entry.id !== item.id);
            }
        }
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

    async function merge() {
        if (items.length < 2) {
            return;
        }

        busy = true;
        error = null;

        try {
            const sources = await Promise.all(items.map((item) => item.file.arrayBuffer()));
            const merged = await mergePdfs(sources);

            downloadBlob('merged.pdf', new Blob([merged as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }));
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not merge those PDFs.';
        } finally {
            busy = false;
        }
    }

    const totalPages = $derived(items.reduce((sum, item) => sum + (item.pages ?? 0), 0));
</script>

<ToolPage slug="pdf-merge">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept="application/pdf"
                    multiple
                    label="Drop PDFs here or click to browse"
                    hint="Add two or more files, then arrange them in the order you want."
                    onFiles={(files) => void acceptFiles(files)}
                >
                    {#snippet icon()}<StackSimpleIcon class="size-6" />{/snippet}
                </FileDrop>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <Button type="button" onclick={merge} disabled={items.length < 2 || busy}>
                    {busy ? 'Merging…' : `Merge ${items.length} PDFs`}
                </Button>

                <p class="text-xs text-muted-foreground">
                    Files are combined in your browser. They are never uploaded, so nothing leaves your device.
                </p>
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="space-y-3">
                {#if items.length === 0}
                    <div
                        class="flex h-56 flex-col items-center justify-center gap-2 border border-dashed border-border text-center text-xs text-muted-foreground"
                    >
                        <FilePdfIcon class="size-6" />
                        Added PDFs appear here, in merge order.
                    </div>
                {:else}
                    <div class="text-xs text-muted-foreground uppercase">
                        {items.length} files · {totalPages} pages
                    </div>
                    <ol class="max-h-96 space-y-2 overflow-y-auto pr-1">
                        {#each items as item, index (item.id)}
                            <li class="flex items-center gap-2 border border-border p-2">
                                <span class="w-5 text-center text-xs font-medium text-muted-foreground">{index + 1}</span>
                                <div class="min-w-0 flex-1">
                                    <p class="truncate text-xs font-medium">{item.file.name}</p>
                                    <p class="text-xs text-muted-foreground">
                                        {item.pages === null ? 'Reading…' : `${item.pages} page${item.pages === 1 ? '' : 's'}`} ·
                                        {formatBytes(item.file.size)}
                                    </p>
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
