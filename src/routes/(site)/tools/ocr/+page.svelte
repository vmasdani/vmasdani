<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Textarea } from '#lib/components/ui/textarea/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { IMAGE_ACCEPT, validateImageFile } from '#lib/image.ts';
    import { DEFAULT_OCR_LANGUAGE, OCR_LANGUAGES, normalizeOcrText, ocrCoreUrl, ocrTessdataUrl, ocrTextFileName, ocrWorkerUrl } from '#lib/ocr.ts';
    import { DownloadSimpleIcon, FileTextIcon, SpinnerGapIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    const languageItems = OCR_LANGUAGES.map((option) => ({ value: option.code, label: option.label }));

    let file = $state<File | null>(null);
    let sourceUrl = $state<string | null>(null);
    let language = $state(DEFAULT_OCR_LANGUAGE);
    let text = $state('');
    let busy = $state(false);
    let progress = $state('');
    let error = $state<string | null>(null);
    let worker: { terminate: () => Promise<unknown> } | null = null;
    const objectUrls: string[] = [];

    onMount(() => {
        return () => {
            objectUrls.forEach((url) => URL.revokeObjectURL(url));
            void worker?.terminate();
        };
    });

    function acceptFile(candidate: File | undefined | null) {
        if (!candidate) {
            return;
        }

        const problem = validateImageFile(candidate);

        if (problem !== null) {
            error = problem;
            file = null;
            sourceUrl = null;

            return;
        }

        error = null;
        text = '';
        file = candidate;
        sourceUrl = null;

        const url = URL.createObjectURL(candidate);

        objectUrls.push(url);
        sourceUrl = url;
    }

    async function recognize() {
        if (!file) {
            return;
        }

        busy = true;
        text = '';
        error = null;
        progress = 'Preparing the OCR engine…';

        try {
            await worker?.terminate();

            const { createWorker } = await import('tesseract.js');
            const created = await createWorker(language, 1, {
                workerPath: ocrWorkerUrl(),
                corePath: ocrCoreUrl(),
                langPath: ocrTessdataUrl(language),
                logger: (message: { status: string; progress: number }) => {
                    progress = `${message.status} ${Math.round((message.progress || 0) * 100)}%`;
                },
            });

            worker = created;

            const { data } = await created.recognize(file);

            text = normalizeOcrText(data.text);
            progress = '';
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not read text from that image.';
        } finally {
            await worker?.terminate();
            worker = null;
            busy = false;
        }
    }

    function downloadText() {
        if (file) {
            downloadBlob(ocrTextFileName(file.name), new Blob([text], { type: 'text/plain;charset=utf-8' }));
        }
    }
</script>

<ToolPage slug="ocr">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept={IMAGE_ACCEPT}
                    label={file ? file.name : 'Drop an image or screenshot here'}
                    hint="Text is recognised on-device. The OCR engine downloads once from the jsDelivr CDN and is cached by your browser; your image is never uploaded."
                    onFiles={(files) => acceptFile(files[0])}
                >
                    {#snippet icon()}<FileTextIcon class="size-6" />{/snippet}
                </FileDrop>

                <div class="grid gap-2 sm:max-w-xs">
                    <Label for="ocr-language">Language</Label>
                    <Select bind:value={language} items={languageItems} id="ocr-language" class="w-full" disabled={busy} />
                </div>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <div class="flex flex-wrap items-center gap-2">
                    <Button type="button" onclick={recognize} disabled={!file || busy}>
                        {busy ? 'Reading…' : 'Extract text'}
                    </Button>
                    {#if text !== ''}
                        <Button type="button" variant="outline" onclick={downloadText}>
                            <DownloadSimpleIcon />
                            Download .txt
                        </Button>
                    {/if}
                </div>

                {#if busy && progress !== ''}
                    <p class="flex items-center gap-2 text-xs text-muted-foreground">
                        <SpinnerGapIcon class="size-3 animate-spin" />
                        {progress}
                    </p>
                {/if}

                <p class="text-xs text-muted-foreground">
                    The first run downloads the OCR engine and language data once; your browser caches it for later.
                </p>
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="space-y-3">
                {#if sourceUrl}
                    <img src={sourceUrl} alt="Original" class="max-h-40 w-full border object-contain" />
                {/if}

                <div class="flex items-center justify-between gap-2">
                    <Label for="ocr-output">Extracted text</Label>
                    <CopyButton value={text} label="Copy" />
                </div>

                <Textarea id="ocr-output" readonly value={text} placeholder="Recognised text appears here." class="min-h-64 text-xs" />
            </CardContent>
        </Card>
    </div>
</ToolPage>
