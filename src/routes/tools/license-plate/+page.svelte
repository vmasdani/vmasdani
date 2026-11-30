<script lang="ts">
    import FileDrop from '#lib/components/file-drop.svelte';
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { IMAGE_ACCEPT, canvasToBlob, loadImageFromFile, obfuscateRegion, validateImageFile } from '#lib/image.ts';
    import {
        PLATE_INPUT_HEIGHT,
        PLATE_INPUT_WIDTH,
        decodeDetections,
        nonMaxSuppression,
        plateModelUrl,
        plateOrtUrl,
        prepareModelInput,
        type PlateDetection,
    } from '#lib/license-plate.ts';
    import { CarIcon, DownloadSimpleIcon, WarningCircleIcon } from 'phosphor-svelte';
    import type { InferenceSession } from 'onnxruntime-web';
    import { onDestroy } from 'svelte';

    type ObfuscateMode = 'blur' | 'pixelate' | 'solid';
    type Phase = 'idle' | 'loading' | 'running' | 'done' | 'error';

    interface DetectedPlate extends PlateDetection {
        text?: string;
    }

    const MODEL_SIZE_LABEL = '~57 MB';

    const MODE_ITEMS: { value: ObfuscateMode; label: string }[] = [
        { value: 'blur', label: 'Blur' },
        { value: 'pixelate', label: 'Pixelate' },
        { value: 'solid', label: 'Black box' },
    ];

    let file = $state<File | null>(null);
    let sourceUrl = $state<string | null>(null);
    let detections = $state<DetectedPlate[]>([]);
    let resultUrl = $state<string | null>(null);
    let resultBlob = $state<Blob | null>(null);
    let mode = $state<ObfuscateMode>('blur');
    let phase = $state<Phase>('idle');
    let progress = $state('');
    let error = $state<string | null>(null);
    let objectUrls: string[] = [];
    let session: InferenceSession | null = null;

    onDestroy(() => {
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
    });

    function reset() {
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
        objectUrls = [];
        resultUrl = null;
        resultBlob = null;
        detections = [];
        phase = 'idle';
        progress = '';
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
            phase = 'error';
            error = problem;

            return;
        }

        file = candidate;
        reset();

        const url = URL.createObjectURL(candidate);

        objectUrls.push(url);
        sourceUrl = url;
    }

    async function loadSession() {
        if (session !== null) {
            return session;
        }

        // Import the wasm-only build so it requests ort-wasm-simd-threaded.{mjs,wasm}
        // instead of the WebGPU/jsep files we do not ship.
        const ort = await import('onnxruntime-web/wasm');

        ort.env.wasm.wasmPaths = plateOrtUrl();
        ort.env.wasm.numThreads = 1;

        const created = await ort.InferenceSession.create(plateModelUrl(), {
            executionProviders: ['wasm'],
            graphOptimizationLevel: 'all',
        });

        session = created;

        return created;
    }

    async function detect() {
        if (!file) {
            return;
        }

        error = null;
        detections = [];
        resultUrl = null;
        resultBlob = null;
        phase = 'loading';
        progress = `Loading detection model (${MODEL_SIZE_LABEL}, cached after the first run)…`;

        try {
            const ort = await import('onnxruntime-web/wasm');
            const activeSession = await loadSession();
            const image = await loadImageFromFile(file);
            const input = prepareModelInput(image);

            phase = 'running';
            progress = 'Looking for license plates…';

            const tensor = new ort.Tensor('float32', input.data, [1, 3, PLATE_INPUT_HEIGHT, PLATE_INPUT_WIDTH]);
            const outputs = await activeSession.run({ [activeSession.inputNames[0]]: tensor });
            const tensors = activeSession.outputNames.map((name) => outputs[name]);

            const boxesTensor = tensors.find((tensor) => tensor.dims[tensor.dims.length - 1] === 4);
            const logitsTensor = tensors.find((tensor) => tensor !== boxesTensor);

            if (!boxesTensor || !logitsTensor) {
                throw new Error('The model returned an unexpected output shape.');
            }

            const numClasses = logitsTensor.dims[logitsTensor.dims.length - 1];
            const raw = decodeDetections(logitsTensor.data as Float32Array, boxesTensor.data as Float32Array, {
                numClasses,
                imageWidth: image.naturalWidth,
                imageHeight: image.naturalHeight,
            });
            const found = nonMaxSuppression(raw);

            if (found.length === 0) {
                phase = 'error';
                error = 'No license plates were detected. Try a clearer, closer photo.';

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
            found.forEach((box) => obfuscateRegion(context, box, canvas.width, canvas.height, mode));

            const blob = await canvasToBlob(canvas, 'image/png');
            const url = URL.createObjectURL(blob);

            objectUrls.push(url);
            detections = found;
            resultBlob = blob;
            resultUrl = url;
            phase = 'done';
            progress = '';
        } catch (exception) {
            phase = 'error';
            error = exception instanceof Error ? exception.message : 'Could not run detection.';
        }
    }

    function download() {
        if (!resultBlob || !file) {
            return;
        }

        downloadBlob(`${file.name.replace(/\.[^/.]+$/, '') || 'image'}-plates-redacted.png`, resultBlob);
    }

    const busy = $derived(phase === 'loading' || phase === 'running');
</script>

<ToolPage slug="license-plate">
    <div class="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card>
            <CardContent class="space-y-4">
                <FileDrop
                    accept={IMAGE_ACCEPT}
                    label={file ? file.name : 'Drop a photo with a vehicle here'}
                    hint="Plates are detected on-device and redacted so you can share the photo safely."
                    onFiles={(files) => acceptFile(files[0])}
                >
                    {#snippet icon()}<CarIcon class="size-6" />{/snippet}
                </FileDrop>

                <div class="grid gap-4 sm:grid-cols-2">
                    <div class="grid gap-2">
                        <Label for="lp-mode">Redaction</Label>
                        <Select bind:value={mode} items={MODE_ITEMS} id="lp-mode" class="w-full" disabled={busy} />
                    </div>

                    <div class="flex items-end">
                        <p class="text-xs text-muted-foreground">
                            Detector: YOLOS (license-plate) via onnxruntime-web, {MODEL_SIZE_LABEL}. Experimental: accuracy varies with angle, blur
                            and region.
                        </p>
                    </div>
                </div>

                {#if busy}
                    <p class="text-xs text-muted-foreground">{progress}</p>
                {/if}
                {#if phase === 'error'}
                    <p class="text-sm text-destructive">{error}</p>
                {/if}

                <div class="flex flex-wrap gap-2">
                    <Button type="button" onclick={detect} disabled={!file || busy}>
                        {busy ? 'Working…' : 'Detect & redact plates'}
                    </Button>
                    {#if resultUrl && !busy}
                        <Button type="button" variant="outline" onclick={download}>
                            <DownloadSimpleIcon />
                            Download PNG
                        </Button>
                    {/if}
                </div>

                <p class="text-xs text-muted-foreground">
                    Everything runs in your browser. Your photo is never uploaded and no plate data leaves your device.
                </p>
            </CardContent>
        </Card>

        <Card class="lg:w-96">
            <CardContent class="space-y-3">
                <div class="flex h-64 items-center justify-center overflow-hidden border border-border">
                    {#if resultUrl}
                        <img src={resultUrl} alt="Redacted result" class="max-h-full max-w-full object-contain" />
                    {:else if sourceUrl}
                        <img src={sourceUrl} alt="Original" class="max-h-full max-w-full object-contain opacity-60" />
                    {:else}
                        <span class="flex flex-col items-center gap-2 text-center text-xs text-muted-foreground">
                            <CarIcon class="size-6" />
                            Upload a photo to detect plates.
                        </span>
                    {/if}
                </div>

                {#if detections.length > 0}
                    <div class="space-y-2">
                        <p class="text-xs text-muted-foreground uppercase">
                            {detections.length} plate{detections.length === 1 ? '' : 's'} detected
                        </p>
                        <ul class="max-h-40 space-y-1 overflow-y-auto text-xs">
                            {#each detections as detection, index (index)}
                                <li class="flex items-center justify-between gap-2">
                                    <span class="truncate">
                                        {Math.round(detection.width)}×{Math.round(detection.height)} px · {Math.round(detection.x)},{Math.round(
                                            detection.y,
                                        )}
                                    </span>
                                    <span class="text-muted-foreground">{Math.round(detection.score * 100)}%</span>
                                </li>
                            {/each}
                        </ul>
                    </div>
                {/if}

                <p class="flex items-start gap-2 text-xs text-muted-foreground">
                    <WarningCircleIcon class="mt-0.5 size-4 shrink-0" />
                    Plate reading (OCR) is not enabled here yet; this tool focuses on locating and redacting plates.
                </p>
            </CardContent>
        </Card>
    </div>
</ToolPage>
