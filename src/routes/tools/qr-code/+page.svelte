<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Textarea } from '#lib/components/ui/textarea/index.ts';
    import { triggerDownload } from '#lib/download.ts';
    import { QR_ERROR_LEVELS, qrPngDataUrl, qrSvg, type QrErrorCorrection } from '#lib/qr-code.ts';
    import { DownloadSimpleIcon } from 'phosphor-svelte';

    let text = $state('https://vmasdani.my.id');
    let errorCorrection = $state<QrErrorCorrection>('M');
    let margin = $state(4);
    let dark = $state('#000000');
    let light = $state('#ffffff');

    // qrSvg is pure JavaScript (no canvas), so it is safe to run during prerender.
    const result = $derived.by(() => {
        if (text.trim() === '') {
            return { svg: '', error: null as string | null };
        }

        try {
            return { svg: qrSvg({ text, errorCorrection, margin, dark, light }), error: null as string | null };
        } catch (exception) {
            return { svg: '', error: exception instanceof Error ? exception.message : 'Could not generate a QR code.' };
        }
    });

    function downloadSvg() {
        const url = URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' }));

        triggerDownload('qr-code.svg', url);
        URL.revokeObjectURL(url);
    }

    function downloadPng() {
        triggerDownload('qr-code.png', qrPngDataUrl({ text, errorCorrection, margin, dark, light }, 1024));
    }
</script>

<ToolPage slug="qr-code">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <div class="grid gap-2">
                    <Label for="qr-text">Text or URL</Label>
                    <Textarea id="qr-text" bind:value={text} spellcheck={false} placeholder="https://example.com" class="min-h-32 font-mono" />
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div class="grid gap-2">
                        <Label for="qr-ecl">Error correction</Label>
                        <Select bind:value={errorCorrection} items={QR_ERROR_LEVELS} id="qr-ecl" class="w-full" />
                    </div>

                    <div class="grid gap-2">
                        <Label for="qr-margin">Quiet zone (modules)</Label>
                        <Input id="qr-margin" type="number" min={0} max={12} bind:value={() => margin, (value) => (margin = Number(value))} />
                    </div>

                    <div class="grid gap-2">
                        <Label for="qr-dark">Foreground</Label>
                        <input
                            id="qr-dark"
                            type="color"
                            bind:value={dark}
                            class="h-8 w-full cursor-pointer rounded-none border border-input bg-transparent"
                        />
                    </div>

                    <div class="grid gap-2">
                        <Label for="qr-light">Background</Label>
                        <input
                            id="qr-light"
                            type="color"
                            bind:value={light}
                            class="h-8 w-full cursor-pointer rounded-none border border-input bg-transparent"
                        />
                    </div>
                </div>

                <p class="text-xs text-muted-foreground">
                    Everything is generated in your browser. Keep a quiet zone of at least 4 modules, and keep contrast high, so scanners can read the
                    code.
                </p>
            </CardContent>
        </Card>

        <Card class="lg:w-80">
            <CardContent class="flex flex-col items-center gap-4">
                <div class="flex aspect-square w-full max-w-64 items-center justify-center border">
                    {#if result.svg !== ''}
                        <!-- Safe: qrSvg() only outputs an <svg> we build from the QR matrix. -->
                        <div class="size-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full">
                            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                            {@html result.svg}
                        </div>
                    {:else}
                        <span class="p-6 text-center text-xs text-muted-foreground">{result.error ?? 'Enter text to generate a QR code.'}</span>
                    {/if}
                </div>

                {#if result.error}
                    <p class="text-center text-sm text-destructive">{result.error}</p>
                {/if}

                <div class="flex w-full flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onclick={downloadSvg} disabled={result.svg === ''} class="flex-1">
                        <DownloadSimpleIcon />
                        SVG
                    </Button>
                    <Button type="button" variant="outline" size="sm" onclick={downloadPng} disabled={result.svg === ''} class="flex-1">
                        <DownloadSimpleIcon />
                        PNG
                    </Button>
                </div>

                <CopyButton value={text} label="Copy text" class="w-full" disabled={text === ''} />
            </CardContent>
        </Card>
    </div>
</ToolPage>
