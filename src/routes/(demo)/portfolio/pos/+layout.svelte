<script lang="ts">
    import DemoApp from '#lib/components/demo-app.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { pos } from '#lib/portfolio/pos-store.svelte.ts';
    import { WifiHighIcon, WifiSlashIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    let { children } = $props();
    let online = $state(true);

    persisted(
        'portfolio-pos-v2',
        () => pos.data,
        (value) => (pos.data = value),
    );

    onMount(() => {
        const update = () => (online = navigator.onLine);
        update();
        window.addEventListener('online', update);
        window.addEventListener('offline', update);

        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    });
</script>

<DemoApp slug="pos" onreset={() => pos.reset()}>
    {#snippet actions()}
        <Badge variant={pos.data.shift ? 'secondary' : 'outline'}>{pos.data.shift ? 'Shift open' : 'No shift'}</Badge>
        <Badge variant={online ? 'outline' : 'destructive'}>
            {#if online}<WifiHighIcon /> Online{:else}<WifiSlashIcon /> Offline: still selling{/if}
        </Badge>
    {/snippet}
    {@render children()}
</DemoApp>
