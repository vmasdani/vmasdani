<script lang="ts">
    import DemoApp from '#lib/components/demo-app.svelte';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { epc } from '#lib/portfolio/epc-store.svelte.ts';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';

    let { children } = $props();

    persisted(
        'portfolio-erp-v2',
        () => erp.data,
        (value) => (erp.data = value),
    );
    persisted(
        'portfolio-epc',
        () => epc.data,
        (value) => (epc.data = value),
    );

    const people = $derived(epc.data.users.map((user) => ({ value: String(user.id), label: `${user.name} · ${user.jobTitle}` })));
</script>

<DemoApp
    slug="erp"
    onreset={() => {
        erp.reset();
        epc.reset();
    }}
>
    {#snippet actions()}
        <span class="hidden text-xs text-muted-foreground lg:inline">Acting as</span>
        <Select
            bind:value={() => String(epc.data.actingUserId), (v) => (epc.data.actingUserId = Number(v))}
            items={people}
            size="sm"
            class="w-44 sm:w-64"
            aria-label="Acting as user"
        />
    {/snippet}
    {#if erp.error || epc.error}
        <div role="alert" class="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {erp.error ?? epc.error}
        </div>
    {/if}
    {@render children()}
</DemoApp>
