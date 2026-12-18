<script lang="ts">
    import DemoApp from '#lib/components/demo-app.svelte';
    import { payments } from '#lib/portfolio/payments-store.svelte.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { onMount } from 'svelte';

    let { children } = $props();

    persisted(
        'portfolio-payments-v2',
        () => payments.data,
        (value) => (payments.data = value),
    );

    onMount(() => payments.start());
</script>

<DemoApp slug="payments" onreset={() => payments.reset()}>
    {@render children()}
</DemoApp>
