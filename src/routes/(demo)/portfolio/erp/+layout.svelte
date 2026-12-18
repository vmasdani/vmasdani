<script lang="ts">
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import DemoApp from '#lib/components/demo-app.svelte';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { epc } from '#lib/portfolio/epc-store.svelte.ts';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { currentStage, ORG_DEPARTMENTS } from '#lib/portfolio/epc.ts';
    import { ClipboardTextIcon, PackageIcon, UserIcon } from 'phosphor-svelte';

    let { children } = $props();

    persisted(
        'portfolio-erp-v2',
        () => erp.data,
        (value) => (erp.data = value),
    );
    persisted(
        'portfolio-epc-v2',
        () => epc.data,
        (value) => (epc.data = value),
    );

    const crumb = $derived(/\/jobs\/?$/.test(page.url.pathname) && epc.job ? `${epc.job.code} · ${epc.job.name}` : undefined);

    const commands = () => [
        {
            heading: 'Jobs',
            items: epc.data.jobs.map((job) => ({
                id: String(job.id),
                label: `${job.code} · ${job.name}`,
                hint: currentStage(job),
                keywords: [job.customer, job.category, job.poNumber],
                icon: ClipboardTextIcon,
                onselect: () => {
                    epc.data.selectedJobId = job.id;
                    goto('/portfolio/erp/jobs');
                },
            })),
        },
        {
            heading: 'People (act as)',
            items: epc.data.users.map((user) => ({
                id: String(user.id),
                label: user.name,
                hint: user.jobTitle,
                keywords: [user.username, ORG_DEPARTMENTS.find((d) => d.id === user.departmentId)?.name ?? '', ...user.roles],
                icon: UserIcon,
                onselect: () => (epc.data.actingUserId = user.id),
            })),
        },
        {
            heading: 'Items',
            items: erp.data.items.map((item) => ({
                id: item.sku,
                label: item.name,
                hint: item.sku,
                icon: PackageIcon,
                onselect: () => goto('/portfolio/erp/inventory'),
            })),
        },
    ];

    const people = $derived(epc.data.users.map((user) => ({ value: String(user.id), label: `${user.name} · ${user.jobTitle}` })));
</script>

<DemoApp
    slug="erp"
    {crumb}
    {commands}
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
