<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.ts';
    import { Textarea } from '#lib/components/ui/textarea/index.ts';
    import { dataUrlToBlob, extensionForMime, isImageDataUrl, parseDataUrl } from '#lib/data-url.ts';
    import { downloadBlob, triggerDownload } from '#lib/download.ts';
    import { formatBytes } from '#lib/format.ts';
    import { DownloadSimpleIcon, FileImageIcon, PlugsConnectedIcon } from 'phosphor-svelte';

    const ACCEPTED = 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp,image/svg+xml';
    const MAX_BYTES = 10 * 1024 * 1024;

    let tab = $state('encode');

    let dataUrl = $state('');
    let sourceName = $state('image');
    let sourceSize = $state(0);
    let encodeError = $state<string | null>(null);

    let encoded = $state('');
    let decoded = $state<{ url: string; mime: string } | null>(null);
    let decodeError = $state<string | null>(null);
    let previousUrl: string | null = null;

    function encodeFile(file: File) {
        encodeError = null;

        if (!file.type.startsWith('image/')) {
            dataUrl = '';
            encodeError = 'That file is not an image.';

            return;
        }

        if (file.size > MAX_BYTES) {
            dataUrl = '';
            encodeError = `That image is larger than ${formatBytes(MAX_BYTES)}.`;

            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            dataUrl = typeof reader.result === 'string' ? reader.result : '';
            sourceName = file.name;
            sourceSize = file.size;
        };
        reader.onerror = () => (encodeError = 'Could not read that file.');
        reader.readAsDataURL(file);
    }

    function decodeInput(value: string) {
        encoded = value;
        decodeError = null;
        decoded = null;

        if (value.trim() === '') {
            return;
        }

        try {
            parseDataUrl(value);
        } catch (exception) {
            decodeError = exception instanceof Error ? exception.message : 'That data URL is not valid.';

            return;
        }

        try {
            const { mime } = parseDataUrl(value);
            const blob = dataUrlToBlob(value);

            if (previousUrl) {
                URL.revokeObjectURL(previousUrl);
            }

            previousUrl = URL.createObjectURL(blob);
            decoded = { url: previousUrl, mime };
        } catch (exception) {
            decodeError = exception instanceof Error ? exception.message : 'Could not decode that data URL.';
        }
    }

    function downloadEncodedText() {
        triggerDownload(
            `${sourceName.replace(/\.[^/.]+$/, '') || 'image'}-base64.txt`,
            `data:text/plain;charset=utf-8,${encodeURIComponent(dataUrl)}`,
        );
    }

    function downloadDecoded() {
        if (!decoded) {
            return;
        }

        downloadBlob(`decoded.${extensionForMime(decoded.mime)}`, dataUrlToBlob(encoded));
    }
</script>

<ToolPage slug="image-base64">
    <Tabs bind:value={tab}>
        <TabsList>
            <TabsTrigger value="encode">Image → Base64</TabsTrigger>
            <TabsTrigger value="decode">Base64 → Image</TabsTrigger>
        </TabsList>

        <TabsContent value="encode" class="pt-4">
            <div class="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardContent class="space-y-4">
                        <FileDrop
                            accept={ACCEPTED}
                            label="Drop an image here or click to browse"
                            hint={`PNG, JPEG, WebP, AVIF, GIF, BMP or SVG up to ${formatBytes(MAX_BYTES)}.`}
                            onFiles={(files) => encodeFile(files[0])}
                        >
                            {#snippet icon()}
                                <FileImageIcon class="size-6" />
                            {/snippet}
                        </FileDrop>
                        {#if encodeError}
                            <p class="text-sm text-destructive">{encodeError}</p>
                        {/if}
                        {#if dataUrl}
                            <p class="text-xs text-muted-foreground">
                                {sourceName} · {formatBytes(sourceSize)} · {formatBytes(dataUrl.length)} as text
                            </p>
                        {/if}
                    </CardContent>
                </Card>

                <Card>
                    <CardContent class="space-y-3">
                        <div class="flex items-center justify-between gap-2">
                            <Label for="ib64-output">Data URL</Label>
                            <CopyButton value={dataUrl} label="Copy" />
                        </div>
                        <Textarea
                            id="ib64-output"
                            readonly
                            value={dataUrl}
                            placeholder="The Base64 data URL appears here."
                            class="min-h-48 font-mono text-xs break-all"
                        />
                        <Button type="button" variant="outline" size="sm" onclick={downloadEncodedText} disabled={dataUrl === ''}>
                            <DownloadSimpleIcon />
                            Download as .txt
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </TabsContent>

        <TabsContent value="decode" class="pt-4">
            <div class="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardContent class="space-y-3">
                        <Label for="ib64-input">Paste a Base64 data URL</Label>
                        <Textarea
                            id="ib64-input"
                            value={encoded}
                            spellcheck={false}
                            oninput={(event) => decodeInput(event.currentTarget.value)}
                            placeholder="data:image/png;base64,..."
                            class="min-h-48 font-mono text-xs break-all"
                        />
                        {#if decodeError}
                            <p class="text-sm text-destructive">{decodeError}</p>
                        {/if}
                    </CardContent>
                </Card>

                <Card>
                    <CardContent class="flex flex-col items-center gap-4">
                        <div class="flex min-h-48 w-full items-center justify-center overflow-hidden border border-dashed border-border p-4">
                            {#if decoded}
                                <img src={decoded.url} alt="Decoded preview" class="max-h-56 max-w-full object-contain" />
                            {:else}
                                <span class="flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
                                    <PlugsConnectedIcon class="size-6" />
                                    {isImageDataUrl(encoded) ? 'Preview unavailable.' : 'Paste a data URL to preview it.'}
                                </span>
                            {/if}
                        </div>
                        <Button type="button" variant="outline" onclick={downloadDecoded} disabled={!decoded} class="w-full">
                            <DownloadSimpleIcon />
                            Download image
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </TabsContent>
    </Tabs>
</ToolPage>
