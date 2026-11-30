<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { FACE_BLUR_MODES, expandBox, faceBoxToRegion, faceModelUrl, faceResultFileName, faceWasmUrl, type FaceBlurMode } from '#lib/face-blur.ts';
    import { IMAGE_ACCEPT, canvasToBlob, loadImageFromFile, obfuscateRegion, validateImageFile } from '#lib/image.ts';
    import { DownloadSimpleIcon, SmileyIcon, WarningCircleIcon } from 'phosphor-svelte';
    import { onDestroy } from 'svelte';

    let file = $state<File | null>(null);
    let sourceUrl = $state<string | null>(null);
    let resultUrl = $state<string | null>(null);
    let resultBlob = $state<Blob | null>(null);
    let count = $state(0);
    let mode = $state<FaceBlurMode>('blur');
    let expand = $state(20);
    let busy = $state(false);
    let error = $state<string | null>(null);
    let objectUrls: string[] = [];

    onDestroy(() => {
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
    });

    function reset() {
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
        objectUrls = [];
        resultUrl = null;
        resultBlob = null;
        count = 0;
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
            reset();
            error = problem;

            return;
        }

        file = candidate;
        reset();
        sourceUrl = null;

        const url = URL.createObjectURL(candidate);

        objectUrls.push(url);
        sourceUrl = url;
    }

    async function run() {
        if (!file) {
            return;
        }

        busy = true;
        error = null;
        resultUrl = null;
        resultBlob = null;
        count = 0;

        try {
            const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision');
            const vision = await FilesetResolver.forVisionTasks(faceWasmUrl());
            const detector = await FaceDetector.createFromOptions(vision, {
                baseOptions: { modelAssetPath: faceModelUrl(), delegate: 'CPU' },
                runningMode: 'IMAGE',
            });

            const image = await loadImageFromFile(file);
            const result = detector.detect(image);
            const boxes = result.detections
                .map((detection) => detection.boundingBox)
                .filter((box): box is NonNullable<typeof box> => box !== undefined);

            detector.close();

            if (boxes.length === 0) {
                error = 'No faces were detected in that photo.';
                busy = false;

                return;
            }

            const canvas = document.createElement('canvas');

            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;

            const context = canvas.getContext('2d');

            if (context === null) {
                throw new Error('Canvas is unavailable in this browser.');
            }

            context.drawImage(image, 0, 0);

            boxes.forEach((box) => {
                const region = expandBox(
                    faceBoxToRegion({ originX: box.originX, originY: box.originY, width: box.width, height: box.height }),
                    expand,
                );

                obfuscateRegion(context, region, canvas.width, canvas.height, mode);
            });

            const blob = await canvasToBlob(canvas, 'image/png');
            const url = URL.createObjectURL(blob);

            objectUrls.push(url);
            count = boxes.length;
            resultBlob = blob;
            resultUrl = url;
        } catch (exception) {
            error = exception instanceof Error ? exception.message : 'Could not process that image.';
        } finally {
            busy = false;
        }
    }

    function download() {
        if (resultBlob && file) {
            downloadBlob(faceResultFileName(file.name), resultBlob);
        }
    }
</script>

<ToolPage slug="face-blur">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept={IMAGE_ACCEPT}
                    label={file ? file.name : 'Drop a photo here or click to browse'}
                    hint="Faces are detected on-device, then blurred or pixelated before you share the photo."
                    onFiles={(files) => acceptFile(files[0])}
                >
                    {#snippet icon()}<SmileyIcon class="size-6" />{/snippet}
                </FileDrop>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div class="grid gap-2">
                        <Label for="fb-mode">Redaction</Label>
                        <Select bind:value={mode} items={FACE_BLUR_MODES} id="fb-mode" class="w-full" disabled={busy} />
                    </div>

                    <div class="grid gap-2">
                        <Label for="fb-expand">Extra margin {expand}%</Label>
                        <Input
                            id="fb-expand"
                            type="range"
                            min={0}
                            max={60}
                            step={5}
                            value={expand}
                            disabled={busy}
                            oninput={(event) => (expand = Number(event.currentTarget.value))}
                        />
                    </div>
                </div>

                {#if error}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <div class="flex flex-wrap gap-2">
                    <Button type="button" onclick={run} disabled={!file || busy}>
                        {busy ? 'Detecting…' : 'Detect & blur faces'}
                    </Button>
                    {#if resultUrl && !busy}
                        <Button type="button" variant="outline" onclick={download}>
                            <DownloadSimpleIcon />
                            Download PNG
                        </Button>
                    {/if}
                </div>

                <p class="flex items-start gap-2 text-xs text-muted-foreground">
                    <WarningCircleIcon class="mt-0.5 size-4 shrink-0" />
                    Detection can miss faces at odd angles or in low light. Check the result before sharing.
                </p>
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="space-y-3">
                <div class="flex h-64 items-center justify-center overflow-hidden border border-border">
                    {#if resultUrl}
                        <img src={resultUrl} alt="Faces blurred" class="max-h-full max-w-full object-contain" />
                    {:else if sourceUrl}
                        <img src={sourceUrl} alt="Original" class="max-h-full max-w-full object-contain opacity-60" />
                    {:else}
                        <span class="flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
                            <SmileyIcon class="size-6" />
                            Upload a photo to blur its faces.
                        </span>
                    {/if}
                </div>

                {#if count > 0}
                    <p class="text-xs text-muted-foreground uppercase">
                        {count} face{count === 1 ? '' : 's'} redacted
                    </p>
                {/if}

                <p class="text-xs text-muted-foreground">Everything runs on-device with MediaPipe. Your photo is never uploaded.</p>
            </CardContent>
        </Card>
    </div>
</ToolPage>
