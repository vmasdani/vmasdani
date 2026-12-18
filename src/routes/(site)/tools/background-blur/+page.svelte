<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import {
        BACKGROUND_MODES,
        backgroundColorFileName,
        blurRadiusForStrength,
        compositeBackground,
        type BackgroundMode,
    } from '#lib/background-blur.ts';
    import { BACKGROUND_REMOVAL_MODELS, backgroundRemovalConfig, loadBackgroundRemoval, validateImageFile } from '#lib/background-removal.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { formatBytes } from '#lib/format.ts';
    import { IMAGE_ACCEPT, canvasToBlob, loadImageFromBlob, loadImageFromFile } from '#lib/image.ts';
    import { ApertureIcon, DownloadSimpleIcon, UploadSimpleIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    type Phase = 'idle' | 'fetching' | 'computing' | 'done' | 'error';

    let file = $state<File | null>(null);
    let sourceUrl = $state<string | null>(null);
    let resultUrl = $state<string | null>(null);
    let resultBlob = $state<Blob | null>(null);
    let mode = $state<BackgroundMode>('blur');
    let strength = $state(60);
    let color = $state('#f4f4f5');
    let phase = $state<Phase>('idle');
    let progress = $state('');
    let progressPercent = $state<number | null>(null);
    let error = $state<string | null>(null);
    let objectUrls: string[] = [];

    onMount(() => {
        return () => {
            objectUrls.forEach((url) => URL.revokeObjectURL(url));
        };
    });

    function resetPreview() {
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
        objectUrls = [];
        resultUrl = null;
        resultBlob = null;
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
            sourceUrl = null;
            resetPreview();
            phase = 'error';
            error = problem;

            return;
        }

        file = candidate;
        resetPreview();
        sourceUrl = null;

        const url = URL.createObjectURL(candidate);

        objectUrls.push(url);
        sourceUrl = url;
    }

    async function run() {
        if (!file) {
            return;
        }

        phase = 'fetching';
        progress = `Preparing model (${BACKGROUND_REMOVAL_MODELS[0].sizeLabel})…`;
        progressPercent = 0;
        error = null;

        try {
            const { removeBackground } = await loadBackgroundRemoval();
            const config = backgroundRemovalConfig('isnet_fp16');

            config.progress = (key, current, total) => {
                if (key.startsWith('fetch:')) {
                    phase = 'fetching';
                    progressPercent = Math.round((current / total) * 100);
                    progress = `Downloading model… ${formatBytes(current)} of ${formatBytes(total)}`;
                } else {
                    phase = 'computing';
                    progressPercent = null;
                    progress = 'Blurring the background…';
                }
            };

            const cutout = await removeBackground(file, config);
            const original = await loadImageFromFile(file);
            const cutoutImage = await loadImageFromBlob(cutout);
            const width = original.naturalWidth;
            const height = original.naturalHeight;
            const canvas = compositeBackground(original, cutoutImage, width, height, {
                mode,
                radius: blurRadiusForStrength(strength, Math.max(width, height)),
                color,
            });
            const blob = await canvasToBlob(canvas, 'image/png');
            const url = URL.createObjectURL(blob);

            objectUrls.push(url);
            resultBlob = blob;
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
        if (!resultBlob || !file) {
            return;
        }

        downloadBlob(mode === 'blur' ? backgroundColorFileName(file.name, 'blur') : backgroundColorFileName(file.name, 'color'), resultBlob);
    }

    const busy = $derived(phase === 'fetching' || phase === 'computing');
</script>

<ToolPage slug="background-blur">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept={IMAGE_ACCEPT}
                    label={file ? file.name : 'Drop a photo here or click to browse'}
                    hint="The subject is detected on-device, then the background is blurred or recoloured."
                    onFiles={(files) => acceptFile(files[0])}
                >
                    {#snippet icon()}<ApertureIcon class="size-6" />{/snippet}
                </FileDrop>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div class="grid gap-2">
                        <Label for="bb-mode">Background</Label>
                        <Select bind:value={mode} items={BACKGROUND_MODES} id="bb-mode" class="w-full" disabled={busy} />
                    </div>

                    {#if mode === 'blur'}
                        <div class="grid gap-2">
                            <Label for="bb-strength">Blur strength {strength}%</Label>
                            <Input
                                id="bb-strength"
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={strength}
                                disabled={busy}
                                oninput={(event) => (strength = Number(event.currentTarget.value))}
                            />
                        </div>
                    {:else}
                        <div class="grid gap-2">
                            <Label for="bb-color">Colour</Label>
                            <input
                                id="bb-color"
                                type="color"
                                bind:value={color}
                                disabled={busy}
                                class="h-8 w-full cursor-pointer rounded-none border border-input bg-transparent"
                            />
                        </div>
                    {/if}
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
                    <Button type="button" onclick={run} disabled={!file || busy}>
                        {busy ? 'Working…' : 'Blur background'}
                    </Button>
                    {#if resultUrl && !busy}
                        <Button type="button" variant="outline" onclick={download}>
                            <DownloadSimpleIcon />
                            Download PNG
                        </Button>
                    {/if}
                </div>

                <p class="text-xs text-muted-foreground">
                    Everything runs in your browser with an on-device AI model. Your photo never leaves your device.
                </p>
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="space-y-4">
                <div class="space-y-2">
                    <p class="text-xs font-medium text-muted-foreground uppercase">Result</p>
                    <div class="flex h-64 items-center justify-center overflow-hidden border border-border">
                        {#if resultUrl}
                            <img src={resultUrl} alt="Background blurred" class="max-h-full max-w-full object-contain" />
                        {:else if sourceUrl}
                            <img src={sourceUrl} alt="Original" class="max-h-full max-w-full object-contain opacity-60" />
                        {:else}
                            <span class="flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
                                <UploadSimpleIcon class="size-6" />
                                Upload a photo to preview the result.
                            </span>
                        {/if}
                    </div>
                </div>
            </CardContent>
        </Card>
    </div>
</ToolPage>
