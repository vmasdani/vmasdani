<script lang="ts">
    import DemoApp from '#lib/components/demo-app.svelte';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';

    let { children } = $props();

    persisted(
        'portfolio-construction-v2',
        () => construction.data,
        (value) => (construction.data = value),
    );
</script>

<DemoApp slug="construction" onreset={() => construction.reset()}>
    {@render children()}
</DemoApp>
