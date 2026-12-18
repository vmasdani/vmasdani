<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { Alert, AlertDescription, AlertTitle } from '#lib/components/ui/alert/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { SpeedtestRunner } from '#lib/speedtest.svelte.ts';
    import type { SpeedtestPhase } from '#lib/speedtest.ts';
    import { WarningOctagonIcon } from 'phosphor-svelte';
    import { onDestroy } from 'svelte';

    const GAUGE_RADIUS = 92;
    const GAUGE_CIRCUMFERENCE = 2 * Math.PI * GAUGE_RADIUS;

    /** Map 0 -> 1000 Mbps onto a log scale so slow and fast links both animate well. */
    function speedFraction(mbps: number): number {
        if (!Number.isFinite(mbps) || mbps <= 0) {
            return 0;
        }

        return Math.min(1, Math.log10(mbps + 1) / 3);
    }

    function formatSpeed(mbps: number): string {
        if (!Number.isFinite(mbps) || mbps <= 0) {
            return '0';
        }

        if (mbps < 10) {
            return mbps.toFixed(2);
        }

        if (mbps < 100) {
            return mbps.toFixed(1);
        }

        return Math.round(mbps).toLocaleString();
    }

    function formatBytes(bytes: number): string {
        if (!Number.isFinite(bytes) || bytes <= 0) {
            return '0 kB';
        }

        if (bytes >= 1024 * 1024) {
            return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        }

        return `${Math.max(1, Math.round(bytes / 1024))} kB`;
    }

    function phaseLabel(phase: SpeedtestPhase): string {
        return (
            {
                idle: 'Ready',
                ping: 'Checking latency',
                download: 'Testing download',
                upload: 'Testing upload',
                done: 'Complete',
                error: 'Failed',
            }[phase] ?? ''
        );
    }

    function sparklinePoints(samples: number[]): string {
        const max = Math.max(...samples, 1);

        return samples
            .map((value, index) => {
                const x = (index / (samples.length - 1)) * 100;
                const y = 30 - (value / max) * 28;

                return `${x.toFixed(2)},${y.toFixed(2)}`;
            })
            .join(' ');
    }

    const runner = new SpeedtestRunner();
    const snapshot = $derived(runner.snapshot);
    const isRunning = $derived(runner.isRunning);

    onDestroy(() => runner.dispose());
</script>

{#snippet speedGauge(mbps: number, phase: SpeedtestPhase)}
    {@const fraction = speedFraction(mbps)}
    <div class="relative size-56 sm:size-64">
        <svg viewBox="0 0 220 220" class="size-full -rotate-90">
            <circle cx="110" cy="110" r={GAUGE_RADIUS} fill="none" stroke-width="10" class="stroke-muted" />
            <circle
                cx="110"
                cy="110"
                r={GAUGE_RADIUS}
                fill="none"
                stroke-width="10"
                stroke-linecap="round"
                stroke-dasharray={GAUGE_CIRCUMFERENCE}
                stroke-dashoffset={GAUGE_CIRCUMFERENCE * (1 - fraction)}
                class="stroke-primary transition-[stroke-dashoffset] duration-300 ease-out"
            />
        </svg>

        <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">{formatSpeed(mbps)}</span>
            <span class="text-sm text-muted-foreground">Mbps</span>
            <span class="mt-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{phaseLabel(phase)}</span>
        </div>
    </div>
{/snippet}

{#snippet sparkline(samples: number[])}
    {#if samples.length < 2}
        <div class="h-12 w-full max-w-md rounded-md border border-dashed" aria-hidden="true"></div>
    {:else}
        <svg viewBox="0 0 100 32" preserveAspectRatio="none" class="h-12 w-full max-w-md text-primary" role="img" aria-label="Live speed samples">
            <polyline
                points={sparklinePoints(samples)}
                fill="none"
                stroke="currentColor"
                stroke-width="1"
                vector-effect="non-scaling-stroke"
                stroke-linejoin="round"
            />
        </svg>
    {/if}
{/snippet}

{#snippet metric(label: string, value: string)}
    <div class="rounded-md border p-3">
        <div class="text-xs text-muted-foreground">{label}</div>
        <div class="mt-1 text-lg font-semibold tabular-nums">{value}</div>
    </div>
{/snippet}

<Seo
    title="Internet Speed Test"
    description="Measure your download, upload, latency and jitter in the browser against Cloudflare. No apps, no sign-up, nothing stored."
/>

<div class="space-y-6">
    <div class="space-y-1">
        <h1 class="text-2xl font-semibold tracking-tight">Internet Speed Test</h1>
        <p class="text-sm text-muted-foreground">
            Measure your connection straight from your browser against Cloudflare&apos;s speed endpoints, so it reflects your link, not our server.
        </p>
    </div>

    <Card>
        <CardContent class="flex flex-col items-center gap-6 py-8">
            {@render speedGauge(snapshot.mbps, snapshot.phase)}

            {#if isRunning}
                <div class="h-1 w-full max-w-sm overflow-hidden rounded-full bg-muted">
                    <div
                        class="h-full bg-primary transition-[width] duration-200 ease-out"
                        style:width="{Math.round(snapshot.progress * 100)}%"
                    ></div>
                </div>
            {/if}

            {@render sparkline(snapshot.samples)}

            <Button onclick={() => (isRunning ? runner.stop() : runner.start())} variant={isRunning ? 'outline' : 'default'} class="min-w-32">
                {isRunning ? 'Stop' : snapshot.phase === 'done' || snapshot.phase === 'error' ? 'Test again' : 'Start test'}
            </Button>
        </CardContent>
    </Card>

    {#if snapshot.phase === 'error' && snapshot.error}
        <Alert variant="destructive">
            <WarningOctagonIcon />
            <AlertTitle>Test failed</AlertTitle>
            <AlertDescription>{snapshot.error}</AlertDescription>
        </Alert>
    {/if}

    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {@render metric('Download', snapshot.download !== null ? `${formatSpeed(snapshot.download)} Mbps` : '—')}
        {@render metric('Upload', snapshot.upload !== null ? `${formatSpeed(snapshot.upload)} Mbps` : '—')}
        {@render metric('Latency', snapshot.latency !== null ? `${snapshot.latency.toFixed(0)} ms` : '—')}
        {@render metric('Jitter', snapshot.jitter !== null ? `${snapshot.jitter.toFixed(0)} ms` : '—')}
        {@render metric('Server', snapshot.server ?? 'Cloudflare')}
        {@render metric('Data used', `${formatBytes(snapshot.bytesDown)} ↓ / ${formatBytes(snapshot.bytesUp)} ↑`)}
    </div>

    <p class="text-xs text-muted-foreground">
        The test runs entirely in your browser. Only the transfer itself reaches Cloudflare; nothing is sent to or stored on this server.
    </p>
</div>
