<script lang="ts">
    import DemoApp from '#lib/components/demo-app.svelte';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';

    let { children } = $props();

    persisted(
        'portfolio-erp',
        () => erp.data,
        (value) => (erp.data = value),
    );
</script>

<DemoApp slug="erp" onreset={() => erp.reset()}>
    {#if erp.error}
        <div role="alert" class="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{erp.error}</div>
    {/if}
    {@render children()}
</DemoApp>
