<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import {
        BACKGROUND_REMOVAL_MODELS,
        backgroundRemovalConfig,
        formatBytes,
        loadBackgroundRemoval,
        resultFileName,
        validateImageFile,
        type BackgroundRemovalModel,
    } from '#lib/background-removal.ts';
    import { DownloadSimpleIcon, ImageSquareIcon, UploadSimpleIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    type Phase = 'idle' | 'fetching' | 'computing' | 'done' | 'error';

    const CHECKERBOARD = 'repeating-conic-gradient(#d1d5db 0% 25%, transparent 0% 50%) 0 0 / 20px 20px';

    const modelItems = BACKGROUND_REMOVAL_MODELS.map((option) => ({ value: option.value, label: `${option.label} (${option.sizeLabel})` }));

    let model = $state<BackgroundRemovalModel>('isnet_fp16');
    let file = $state<File | null>(null);
    let sourceUrl = $state<string | null>(null);
    let resultUrl = $state<string | null>(null);
    let phase = $state<Phase>('idle');
    let progress = $state<string>('');
    let progressPercent = $state<number | null>(null);
    let error = $state<string | null>(null);
    let dragOver = $state(false);
    let input: HTMLInputElement | undefined = $state();
    let objectUrls: string[] = [];

    function rememberUrl(url: string) {
        objectUrls.push(url);

        return url;
    }

    onMount(() => {
        return () => {
            objectUrls.forEach((url) => URL.revokeObjectURL(url));
        };
    });

    function resetPreview() {
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
        objectUrls = [];
        sourceUrl = null;
        resultUrl = null;
        phase = 'idle';
        progress = '';
        progressPercent = null;
        error = null;
    }

    function acceptFile(candidate: File | undefined | null) {
        if (!candidate) {
            return;
        }

        const problem = validateImageFile(candidate);

        if (problem !== null) {
            file = null;
            resetPreview();
            phase = 'error';
            error = problem;

            return;
        }

        file = candidate;
        resetPreview();
        sourceUrl = rememberUrl(URL.createObjectURL(candidate));
    }

    async function runRemoval() {
        if (!file) {
            return;
        }

        phase = 'fetching';
        progress = `Downloading model (${BACKGROUND_REMOVAL_MODELS.find((option) => option.value === model)?.sizeLabel})…`;
        progressPercent = 0;
        error = null;

        try {
            const { removeBackground } = await loadBackgroundRemoval();
            const config = backgroundRemovalConfig(model);

            config.progress = (key, current, total) => {
                if (key.startsWith('fetch:')) {
                    phase = 'fetching';
                    progressPercent = Math.round((current / total) * 100);
                    progress = `Downloading model… ${formatBytes(current)} of ${formatBytes(total)}`;
                } else {
                    phase = 'computing';
                    progressPercent = null;
                    progress = 'Removing the background…';
                }
            };

            const blob = await removeBackground(file, config);
            const url = rememberUrl(URL.createObjectURL(blob));

            resultUrl = url;
            phase = 'done';
            progress = '';
            progressPercent = null;
        } catch (exception) {
            phase = 'error';
            error = exception instanceof Error ? exception.message : 'Could not process that image. Try a different one.';
        }
    }

    function download() {
        if (!resultUrl || !file) {
            return;
        }

        const anchor = document.createElement('a');

        anchor.href = resultUrl;
        anchor.download = resultFileName(file.name);

        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
    }

    const busy = $derived(phase === 'fetching' || phase === 'computing');
</script>

<ToolPage slug="background-remover">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <div class="grid gap-2">
                    <Label for="br-model">Model</Label>
                    <Select bind:value={model} items={modelItems} id="br-model" class="w-full sm:w-72" disabled={busy} />
                    <p class="text-xs text-muted-foreground">
                        {BACKGROUND_REMOVAL_MODELS.find((option) => option.value === model)?.description} The model is downloaded once, then cached by
                        your browser.
                    </p>
                </div>

                <div
                    role="button"
                    tabindex={0}
                    aria-label="Upload an image"
                    onkeydown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                            input?.click();
                        }
                    }}
                    onclick={() => input?.click()}
                    ondragover={(event) => {
                        event.preventDefault();
                        dragOver = true;
                    }}
                    ondragleave={() => (dragOver = false)}
                    ondrop={(event) => {
                        event.preventDefault();
                        dragOver = false;
                        acceptFile(event.dataTransfer?.files?.[0]);
                    }}
                    class="flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-input text-sm transition-colors {dragOver
                        ? 'border-primary text-primary'
                        : 'text-muted-foreground hover:border-primary/50'}"
                >
                    <UploadSimpleIcon class="size-6" />
                    {#if file}
                        <span class="max-w-full truncate px-4 font-medium">{file.name}</span>
                    {:else}
                        <span class="px-4">Drop an image here or click to browse</span>
                    {/if}
                    <input
                        bind:this={input}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp"
                        class="hidden"
                        onchange={(event) => {
                            acceptFile(event.currentTarget.files?.[0]);
                            event.currentTarget.value = '';
                        }}
                    />
                </div>

                {#if phase === 'fetching' || phase === 'computing'}
                    <div class="space-y-2">
                        <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                class="h-full rounded-full bg-primary transition-all duration-300 {phase === 'computing' ? 'animate-pulse' : ''}"
                                style:width={phase === 'fetching' ? `${progressPercent ?? 0}%` : '100%'}
                            ></div>
                        </div>
                        <p class="text-xs text-muted-foreground">{progress}</p>
                    </div>
                {/if}

                {#if phase === 'error'}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <div class="flex flex-wrap gap-2">
                    <Button type="button" onclick={runRemoval} disabled={!file || busy}>
                        {busy ? 'Working…' : 'Remove background'}
                    </Button>
                    {#if file}
                        <Button type="button" variant="outline" onclick={() => input?.click()} disabled={busy}>Change image</Button>
                    {/if}
                </div>

                <p class="text-xs text-muted-foreground">
                    Everything runs in your browser with an on-device AI model. Your photo never leaves your machine.
                </p>
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="flex flex-col gap-4">
                {#if sourceUrl}
                    <div class="space-y-2">
                        <p class="text-xs font-medium text-muted-foreground uppercase">Original</p>
                        <div class="flex h-56 items-center justify-center overflow-hidden border border-border">
                            <img src={sourceUrl} alt="Original upload" class="max-h-full max-w-full object-contain" />
                        </div>
                    </div>
                {/if}

                {#if resultUrl}
                    <div class="space-y-2">
                        <p class="text-xs font-medium text-muted-foreground uppercase">Cutout</p>
                        <div class="flex h-56 items-center justify-center overflow-hidden border border-border" style:background={CHECKERBOARD}>
                            <img src={resultUrl} alt="Background removed" class="max-h-full max-w-full object-contain" />
                        </div>
                    </div>
                {/if}

                {#if !sourceUrl}
                    <div
                        class="flex h-56 flex-col items-center justify-center gap-2 border border-dashed border-border text-center text-xs text-muted-foreground"
                    >
                        <ImageSquareIcon class="size-6" />
                        Upload an image to see the preview here.
                    </div>
                {/if}

                {#if phase === 'done' && resultUrl}
                    <Button type="button" variant="outline" onclick={download} class="w-full">
                        <DownloadSimpleIcon />
                        Download PNG
                    </Button>
                {/if}
            </CardContent>
        </Card>
    </div>
</ToolPage>
