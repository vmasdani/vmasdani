<script lang="ts">
    import DemoApp from '#lib/components/demo-app.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { iot } from '#lib/portfolio/iot-store.svelte.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { PauseIcon, PlayIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    let { children } = $props();

    persisted(
        'portfolio-iot',
        () => iot.config,
        (value) => (iot.config = value),
    );

    // The simulation lives in the layout so it keeps running across pages.
    onMount(() => iot.start());

    const speeds = [
        { value: '1', label: '1 min / s' },
        { value: '5', label: '5 min / s' },
        { value: '15', label: '15 min / s' },
        { value: '60', label: '1 h / s' },
    ];
</script>

<DemoApp slug="iot" onreset={() => iot.reset()}>
    {#snippet actions()}
        <span class="hidden rounded-full bg-primary/15 px-3 py-1 font-mono text-xs text-primary sm:inline">Day {iot.day} · {iot.clock}</span>
        <Select bind:value={iot.speed} items={speeds} size="sm" aria-label="Simulation speed" />
        <Button variant="outline" size="sm" onclick={() => (iot.playing = !iot.playing)} aria-label={iot.playing ? 'Pause' : 'Play'}>
            {#if iot.playing}<PauseIcon /> Pause{:else}<PlayIcon /> Play{/if}
        </Button>
    {/snippet}
    {@render children()}
</DemoApp>
